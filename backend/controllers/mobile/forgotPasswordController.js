const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../../config/database');
const { sendMail } = require('../../services/emailService');

function makeOtp() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

async function sendOtpEmail(user, otp) {
  return sendMail({
    fromName: 'MedChain UNDIP',
    to: user.email,
    subject: 'Kode OTP Reset Password - MedChain UNDIP',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 24px;">
        <h2>MedChain UNDIP</h2>
        <p>Halo <b>${user.name}</b>, kode OTP reset password Anda:</p>
        <h1>${otp}</h1>
        <p>Kode berlaku 10 menit.</p>
      </div>
    `,
  });
}

async function requestOtp(req, res) {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email wajib diisi' });
    }

    const [[user]] = await db.query(
      `SELECT id, name, email FROM users WHERE email = ? AND role = 'mahasiswa' LIMIT 1`,
      [email]
    );

    if (!user) {
      return res.status(404).json({ success: false, message: 'Email tidak terdaftar' });
    }

    const otp = makeOtp();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await db.query(
      `INSERT INTO otp_tokens (user_id, otp, expires_at, used) VALUES (?, ?, ?, 0)`,
      [user.id, otp, expiresAt]
    );

    const emailSent = await sendOtpEmail(user, otp).catch((err) => {
      console.error('[forgot-password] email error:', err.message);
      return false;
    });

    return res.json({
      success: true,
      message: emailSent ? 'Kode OTP telah dikirim ke email Anda' : 'Kode OTP berhasil dibuat',
      data: {
        otp: process.env.NODE_ENV === 'production' ? undefined : otp,
        expires_at: expiresAt,
      },
    });
  } catch (error) {
    console.error('[forgot-password] requestOtp error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengirim OTP' });
  }
}

async function verifyOtp(req, res) {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ success: false, message: 'Email dan OTP wajib diisi' });
    }

    const [[tokenRow]] = await db.query(
      `SELECT ot.id, ot.user_id
       FROM otp_tokens ot
       JOIN users u ON u.id = ot.user_id
       WHERE u.email = ?
         AND ot.otp = ?
         AND ot.used = 0
         AND ot.expires_at > NOW()
       ORDER BY ot.created_at DESC
       LIMIT 1`,
      [email, otp]
    );

    if (!tokenRow) {
      return res.status(400).json({ success: false, message: 'OTP tidak valid atau sudah kadaluarsa' });
    }

    const resetToken = jwt.sign(
      { purpose: 'reset-password', user_id: tokenRow.user_id, otp_id: tokenRow.id },
      process.env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    return res.json({
      success: true,
      message: 'OTP valid',
      data: { reset_token: resetToken },
    });
  } catch (error) {
    console.error('[forgot-password] verifyOtp error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server' });
  }
}

async function resetPassword(req, res) {
  try {
    const { reset_token, password } = req.body;
    if (!reset_token || !password) {
      return res.status(400).json({ success: false, message: 'reset_token dan password wajib diisi' });
    }

    if (password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password minimal 8 karakter' });
    }

    let payload;
    try {
      payload = jwt.verify(reset_token, process.env.JWT_SECRET);
    } catch (_err) {
      return res.status(400).json({ success: false, message: 'Token reset tidak valid atau kadaluarsa' });
    }

    if (payload.purpose !== 'reset-password') {
      return res.status(400).json({ success: false, message: 'Token reset tidak valid' });
    }

    const [[otpRow]] = await db.query(
      `SELECT id FROM otp_tokens
       WHERE id = ? AND user_id = ? AND used = 0 AND expires_at > NOW()
       LIMIT 1`,
      [payload.otp_id, payload.user_id]
    );

    if (!otpRow) {
      return res.status(400).json({ success: false, message: 'Token reset sudah digunakan atau kadaluarsa' });
    }

    const hashed = await bcrypt.hash(password, 10);
    await db.query('UPDATE users SET password = ? WHERE id = ?', [hashed, payload.user_id]);
    await db.query('UPDATE otp_tokens SET used = 1 WHERE id = ?', [payload.otp_id]);

    return res.json({ success: true, message: 'Password berhasil direset' });
  } catch (error) {
    console.error('[forgot-password] resetPassword error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server' });
  }
}

module.exports = {
  requestOtp,
  requestOTP: requestOtp,
  resetPassword,
  verifyOtp,
  verifyOTP: verifyOtp,
};
