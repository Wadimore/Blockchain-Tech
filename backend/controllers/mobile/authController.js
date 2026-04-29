const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const db = require('../../config/database');
const { sendMail } = require('../../services/emailService');
const { publicUser } = require('../../utils/dbHelpers');

function getVerificationUrl(token) {
  const baseUrl =
    process.env.API_BASE_URL ||
    process.env.BASE_URL ||
    `http://${process.env.SERVER_IP || 'localhost'}:${process.env.PORT || 3001}`;

  return `${baseUrl}/api/auth/verify-email?token=${token}`;
}

async function loadMobileUser(whereSql, params) {
  const [rows] = await db.query(
    `SELECT u.*, mp.nim, mp.fakultas, mp.jurusan, mp.angkatan, mp.semester,
            mp.tanggal_lahir, mp.jenis_kelamin, mp.alamat, mp.riwayat, mp.status_aktif
     FROM users u
     LEFT JOIN mahasiswa_profiles mp ON mp.user_id = u.id
     WHERE ${whereSql}
     LIMIT 1`,
    params
  );
  return rows[0] || null;
}

function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      nim: user.nim,
      name: user.name,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

async function sendVerificationEmail(user, token) {
  const verifyUrl = getVerificationUrl(token);

  return sendMail({
    fromName: 'MedChain UNDIP',
    to: user.email,
    subject: 'Verifikasi Email - MedChain UNDIP',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 24px;">
        <h2>MedChain UNDIP</h2>
        <p>Halo <b>${user.name}</b>, klik link berikut untuk verifikasi email:</p>
        <p><a href="${verifyUrl}">${verifyUrl}</a></p>
      </div>
    `,
  });
}

async function login(req, res) {
  try {
    const { nim, username, email, password } = req.body;
    const identifier = nim || username || email;

    if (!identifier || !password) {
      return res.status(400).json({ success: false, message: 'NIM/email dan password wajib diisi' });
    }

    const user = await loadMobileUser(
      `(mp.nim = ? OR u.username = ? OR u.email = ?) AND u.role = 'mahasiswa'`,
      [identifier, identifier, identifier]
    );

    if (!user) {
      return res.status(401).json({ success: false, message: 'Akun tidak ditemukan' });
    }

    if (!user.is_verified) {
      return res.status(401).json({
        success: false,
        message: 'Email belum diverifikasi. Cek inbox email Anda.',
      });
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(401).json({ success: false, message: 'Password salah' });
    }

    const token = signToken(user);
    return res.json({
      success: true,
      message: 'Login berhasil',
      data: {
        token,
        mahasiswa: publicUser(user, user),
        user: publicUser(user, user),
      },
    });
  } catch (error) {
    console.error('[mobile/auth] login error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server' });
  }
}

async function register(req, res) {
  const connection = await db.getConnection();

  try {
    const {
      nama,
      name,
      nim,
      email,
      telepon,
      phone,
      fakultas,
      jurusan,
      angkatan,
      semester,
      tanggal_lahir,
      jenis_kelamin,
      alamat,
      password,
    } = req.body;

    const displayName = name || nama;
    if (!displayName || !nim || !email || !password) {
      return res.status(400).json({ success: false, message: 'Nama, NIM, email, dan password wajib diisi' });
    }

    if (password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password minimal 8 karakter' });
    }

    await connection.beginTransaction();

    const [existing] = await connection.query(
      `SELECT u.id
       FROM users u
       LEFT JOIN mahasiswa_profiles mp ON mp.user_id = u.id
       WHERE u.email = ? OR u.username = ? OR mp.nim = ?
       LIMIT 1`,
      [email, nim, nim]
    );

    if (existing.length > 0) {
      await connection.rollback();
      return res.status(409).json({ success: false, message: 'NIM atau email sudah terdaftar' });
    }

    const hashed = await bcrypt.hash(password, 10);
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const [userResult] = await connection.query(
      `INSERT INTO users
       (name, username, email, phone, password, role, is_verified, verification_token)
       VALUES (?, ?, ?, ?, ?, 'mahasiswa', 0, ?)`,
      [displayName, nim, email, phone || telepon || null, hashed, verificationToken]
    );

    await connection.query(
      `INSERT INTO mahasiswa_profiles
       (user_id, nim, fakultas, jurusan, angkatan, semester, tanggal_lahir, jenis_kelamin, alamat)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userResult.insertId,
        nim,
        fakultas || null,
        jurusan || null,
        angkatan || null,
        semester || 1,
        tanggal_lahir || null,
        jenis_kelamin || null,
        alamat || null,
      ]
    );

    await connection.commit();

    const emailSent = await sendVerificationEmail({ name: displayName, email }, verificationToken).catch((err) => {
      console.error('[mobile/auth] email verification error:', err.message);
      return false;
    });

    return res.status(201).json({
      success: true,
      message: emailSent
        ? 'Pendaftaran berhasil. Cek email Anda untuk verifikasi.'
        : 'Pendaftaran berhasil. Email belum dikirim karena konfigurasi SMTP belum tersedia.',
      data: {
        id: userResult.insertId,
        email_sent: emailSent,
        verification_token: process.env.NODE_ENV === 'production' ? undefined : verificationToken,
        verification_url: process.env.NODE_ENV === 'production' ? undefined : getVerificationUrl(verificationToken),
      },
    });
  } catch (error) {
    await connection.rollback();
    console.error('[mobile/auth] register error:', error);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      detail: error.message,
    });
  } finally {
    connection.release();
  }
}

function verifyEmailHtml({ success, title, message, showAppButton = false }) {
  const iconSvg = success
    ? `<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#16a34a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#dc2626" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`;

  const appButton = showAppButton
    ? `<a href="medicalblockchainmobile://" style="display:inline-block;margin-top:12px;padding:10px 28px;background:#16a34a;color:#fff;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px;">Buka Aplikasi</a>`
    : '';

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>${title} — MedChain UNDIP</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:system-ui,-apple-system,sans-serif;background:#f0fdf4;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px}
    .card{background:#fff;border-radius:16px;box-shadow:0 4px 24px rgba(0,0,0,0.08);padding:48px 40px;max-width:440px;width:100%;text-align:center}
    .icon{margin-bottom:24px}
    .brand{font-size:13px;font-weight:600;color:#16a34a;letter-spacing:0.05em;text-transform:uppercase;margin-bottom:8px}
    h1{font-size:22px;font-weight:700;color:#111827;margin-bottom:12px}
    p{font-size:15px;color:#6b7280;line-height:1.6}
    .divider{width:40px;height:3px;background:#16a34a;border-radius:2px;margin:20px auto}
    .footer{margin-top:40px;font-size:12px;color:#9ca3af}
  </style>
</head>
<body>
  <div class="card">
    <div class="icon">${iconSvg}</div>
    <div class="brand">MedChain UNDIP</div>
    <div class="divider"></div>
    <h1>${title}</h1>
    <p>${message}</p>
    ${appButton}
  </div>
  <div class="footer">DipoVerify &mdash; Sistem Rekam Medis Blockchain</div>
</body>
</html>`;
}

async function verifyEmail(req, res) {
  const isGet = req.method === 'GET';

  try {
    const token = (req.body?.token) || req.query.token;

    if (!token) {
      if (isGet) {
        return res.status(400).send(verifyEmailHtml({
          success: false,
          title: 'Link Tidak Valid',
          message: 'Token verifikasi tidak ditemukan. Pastikan Anda membuka link dari email dengan benar.',
        }));
      }
      return res.status(400).json({ success: false, message: 'Token verifikasi wajib diisi' });
    }

    const [result] = await db.query(
      `UPDATE users SET is_verified = 1, verification_token = NULL
       WHERE verification_token = ? AND is_verified = 0`,
      [token]
    );

    if (result.affectedRows === 0) {
      if (isGet) {
        return res.status(400).send(verifyEmailHtml({
          success: false,
          title: 'Link Sudah Digunakan',
          message: 'Token ini tidak valid atau email Anda sudah pernah diverifikasi sebelumnya. Silakan login langsung di aplikasi.',
        }));
      }
      return res.status(400).json({ success: false, message: 'Token tidak valid atau email sudah diverifikasi' });
    }

    if (isGet) {
      return res.send(verifyEmailHtml({
        success: true,
        title: 'Email Berhasil Diverifikasi',
        message: 'Akun Anda telah aktif. Sekarang Anda bisa login ke aplikasi MedChain UNDIP.',
      }));
    }

    return res.json({ success: true, message: 'Email berhasil diverifikasi' });
  } catch (error) {
    console.error('[mobile/auth] verifyEmail error:', error);
    if (isGet) {
      return res.status(500).send(verifyEmailHtml({
        success: false,
        title: 'Terjadi Kesalahan',
        message: 'Gagal memproses verifikasi. Coba klik link dari email Anda lagi atau hubungi admin.',
      }));
    }
    return res.status(500).json({ success: false, message: 'Gagal verifikasi email' });
  }
}

async function resendVerification(req, res) {
  try {
    const { email, nim, username, identifier } = req.body;
    const lookup = email || nim || username || identifier;
    if (!lookup) {
      return res.status(400).json({ success: false, message: 'Email atau NIM wajib diisi' });
    }

    const user = await loadMobileUser(
      `(u.email = ? OR mp.nim = ? OR u.username = ?) AND u.role = 'mahasiswa'`,
      [lookup, lookup, lookup]
    );
    if (!user) {
      return res.status(404).json({ success: false, message: 'Akun tidak terdaftar' });
    }

    if (user.is_verified) {
      return res.status(400).json({ success: false, message: 'Email sudah diverifikasi' });
    }

    const verificationToken = crypto.randomBytes(32).toString('hex');
    await db.query('UPDATE users SET verification_token = ? WHERE id = ?', [verificationToken, user.id]);

    const emailSent = await sendVerificationEmail(user, verificationToken).catch((err) => {
      console.error('[mobile/auth] resend email error:', err.message);
      return false;
    });

    return res.json({
      success: true,
      message: emailSent
        ? 'Email verifikasi telah dikirim ulang'
        : 'Token verifikasi baru berhasil dibuat. SMTP belum tersedia, gunakan link verifikasi demo.',
      data: {
        email_sent: emailSent,
        verification_token: process.env.NODE_ENV === 'production' ? undefined : verificationToken,
        verification_url: process.env.NODE_ENV === 'production' ? undefined : getVerificationUrl(verificationToken),
      },
    });
  } catch (error) {
    console.error('[mobile/auth] resendVerification error:', error);
    return res.status(500).json({ success: false, message: 'Gagal kirim ulang verifikasi' });
  }
}

async function logout(req, res) {
  try {
    await db.query('UPDATE users SET push_token = NULL WHERE id = ?', [req.user.id]);
    return res.json({ success: true, message: 'Logout berhasil' });
  } catch (error) {
    console.error('[mobile/auth] logout error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server' });
  }
}

module.exports = {
  login,
  logout,
  register,
  resendVerification,
  verifyEmail,
};
