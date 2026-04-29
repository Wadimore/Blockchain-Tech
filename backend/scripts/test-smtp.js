require('dotenv').config();

const { getEmailConfigStatus, sendMail, verifySmtpConnection } = require('../services/emailService');

async function main() {
  const config = getEmailConfigStatus();
  const to = process.env.EMAIL_TEST_TO || process.env.EMAIL_USER;

  console.log('[smtp] host:', config.host);
  console.log('[smtp] port:', config.port);
  console.log('[smtp] secure:', config.secure);
  console.log('[smtp] user:', config.user || '(not set)');

  if (!config.configured) {
    console.error('[smtp] SMTP belum dikonfigurasi. Isi EMAIL_USER dan EMAIL_PASS di backend/.env.');
    process.exit(1);
  }

  await verifySmtpConnection();
  console.log('[smtp] koneksi SMTP valid');

  await sendMail({
    to,
    subject: 'Tes SMTP DipoVerify',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 24px;">
        <h2>DipoVerify</h2>
        <p>SMTP backend berhasil mengirim email.</p>
      </div>
    `,
  });

  console.log(`[smtp] email test terkirim ke ${to}`);
}

main().catch((error) => {
  console.error('[smtp] gagal:', error.message);
  process.exit(1);
});
