const db = require('../../config/database');
const { sendMail } = require('../../services/emailService');

function makeOtp() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

async function sendOtpEmail(email, name, otp) {
  return sendMail({
    fromName: 'DipoVerify',
    to: email,
    subject: 'Kode OTP Reservasi - DipoVerify',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 24px;">
        <h2>DipoVerify</h2>
        <p>Halo <b>${name || email}</b>, kode OTP reservasi Anda:</p>
        <h1 style="letter-spacing: 6px;">${otp}</h1>
        <p>Kode ini berlaku selama 10 menit.</p>
      </div>
    `,
  });
}

async function sendOtp(req, res) {
  try {
    const { email, user_id } = req.body;
    const cleanEmail = email ? String(email).trim().toLowerCase() : null;

    if (!cleanEmail && !user_id) {
      return res.status(400).json({ success: false, message: 'email atau user_id wajib diisi' });
    }

    const [[user]] = await db.query(
      `SELECT id, email, name FROM users WHERE ${user_id ? 'id = ?' : 'email = ?'} LIMIT 1`,
      [user_id || cleanEmail]
    );

    const targetEmail = user?.email || cleanEmail;
    if (!targetEmail) {
      return res.status(400).json({ success: false, message: 'Email tujuan tidak valid' });
    }

    const otp = makeOtp();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await db.query(
      `INSERT INTO otp_tokens (user_id, email, otp, expires_at, used)
       VALUES (?, ?, ?, ?, 0)`,
      [user?.id || null, targetEmail, otp, expiresAt]
    );

    const emailSent = await sendOtpEmail(targetEmail, user?.name, otp).catch((error) => {
      console.warn('[web/otp] email not sent:', error.message);
      return false;
    });

    return res.json({
      success: true,
      message: emailSent ? 'OTP berhasil dikirim ke email' : 'OTP berhasil dibuat',
      data: {
        user_id: user?.id || null,
        email: targetEmail,
        expires_at: expiresAt,
        email_sent: emailSent,
        otp: process.env.NODE_ENV === 'production' ? undefined : otp,
      },
    });
  } catch (error) {
    console.error('[web/otp] sendOtp error:', error);
    return res.status(500).json({ success: false, message: 'Gagal membuat OTP' });
  }
}

async function verifyOtp(req, res) {
  try {
    const { email, user_id, otp } = req.body;
    const cleanEmail = email ? String(email).trim().toLowerCase() : null;

    if ((!cleanEmail && !user_id) || !otp) {
      return res.status(400).json({ success: false, message: 'email/user_id dan otp wajib diisi' });
    }

    const [rows] = await db.query(
      `SELECT ot.id, ot.user_id, COALESCE(ot.email, u.email) AS email
       FROM otp_tokens ot
       LEFT JOIN users u ON u.id = ot.user_id
       WHERE ${user_id ? 'ot.user_id = ?' : 'COALESCE(ot.email, u.email) = ?'}
         AND ot.otp = ?
         AND ot.used = 0
         AND ot.expires_at > NOW()
       ORDER BY ot.created_at DESC
       LIMIT 1`,
      [user_id || cleanEmail, otp]
    );

    if (rows.length === 0) {
      return res.status(400).json({ success: false, message: 'OTP tidak valid atau sudah kadaluarsa' });
    }

    await db.query('UPDATE otp_tokens SET used = 1 WHERE id = ?', [rows[0].id]);
    return res.json({
      success: true,
      message: 'OTP valid',
      data: { user_id: rows[0].user_id, email: rows[0].email },
    });
  } catch (error) {
    console.error('[web/otp] verifyOtp error:', error);
    return res.status(500).json({ success: false, message: 'Gagal verifikasi OTP' });
  }
}

module.exports = { sendOtp, verifyOtp };
