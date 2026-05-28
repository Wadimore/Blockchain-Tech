const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const upload = require('../middleware/uploadMiddleware');

// Website controllers
const webAuth = require('../controllers/website/authController');
const webPasien = require('../controllers/website/pasienController');
const webPasienUmum = require('../controllers/website/pasienUmumController');
const webRekamMedis = require('../controllers/website/rekamMedisController');
const webRekamMedisUmum = require('../controllers/website/rekamMedisUmumController');
const webSuratSakit = require('../controllers/website/suratSakitController');
const webSuratSakitUmum = require('../controllers/website/suratSakitUmumController');
const webReservasi = require('../controllers/website/reservasiController');
const webUser = require('../controllers/website/userController');
const webOtp = require('../controllers/website/otpController');
const webMahasiswa = require('../controllers/website/mahasiswaController');

// Mobile controllers
const mobileAuth = require('../controllers/mobile/authController');
const mobileProfil = require('../controllers/mobile/profilController');
const mobileRekamMedis = require('../controllers/mobile/rekamMedisController');
const mobileSuratSakit = require('../controllers/mobile/suratSakitController');
const mobileReservasi = require('../controllers/mobile/reservasiController');
const mobileNotifikasi = require('../controllers/mobile/notifikasiController');
const mobileForgotPassword = require('../controllers/mobile/forgotPasswordController');

// ================================================================
// WEBSITE ROUTES — /api/web/...
// ================================================================

// Auth (website)
router.post('/web/auth/login', webAuth.login);
router.get('/web/auth/me', auth, webAuth.getMe);
router.post('/web/auth/register', auth, webAuth.register);

// OTP
router.post('/web/otp/send', webOtp.sendOtp);
router.post('/web/otp/verify', webOtp.verifyOtp);

// Mahasiswa (daftar user role mahasiswa)
router.get('/web/mahasiswa', auth, webMahasiswa.getAllMahasiswa);
router.get('/web/mahasiswa/:id', auth, webMahasiswa.getMahasiswaById);

// Pasien (mahasiswa terdaftar di klinik)
router.get('/web/pasien', auth, webPasien.getAll);
router.get('/web/pasien/:id', auth, webPasien.getById);
router.post('/web/pasien', auth, webPasien.create);
router.put('/web/pasien/:id', auth, webPasien.update);
router.delete('/web/pasien/:id', auth, webPasien.remove);

// Pasien umum (pasien tabel — non-mahasiswa)
router.get('/web/pasien-umum', auth, webPasienUmum.getAll);
router.get('/web/pasien-umum/:id', auth, webPasienUmum.getById);
router.post('/web/pasien-umum', auth, webPasienUmum.create);
router.put('/web/pasien-umum/:id', auth, webPasienUmum.update);
router.delete('/web/pasien-umum/:id', auth, webPasienUmum.remove);

// Rekam Medis (mahasiswa)
router.get('/web/rekam-medis', auth, webRekamMedis.getAll);
router.get('/web/dokter-list', auth, webRekamMedis.getDokterList);
router.get('/web/rekam-medis/:id', auth, webRekamMedis.getById);
router.post('/web/rekam-medis', auth, webRekamMedis.create);
router.put('/web/rekam-medis/:id', auth, webRekamMedis.update);
router.delete('/web/rekam-medis/:id', auth, webRekamMedis.remove);

// Rekam Medis Umum (pasien umum)
router.get('/web/rekam-medis-umum', auth, webRekamMedisUmum.getAll);
router.get('/web/rekam-medis-umum/:id', auth, webRekamMedisUmum.getById);
router.post('/web/rekam-medis-umum', auth, webRekamMedisUmum.create);
router.put('/web/rekam-medis-umum/:id', auth, webRekamMedisUmum.update);
router.delete('/web/rekam-medis-umum/:id', auth, webRekamMedisUmum.remove);

// Surat Sakit (mahasiswa — dengan blockchain)
router.get('/web/surat-sakit', auth, webSuratSakit.getAll);
router.get('/web/surat-sakit/:id/qrcode', auth, webSuratSakit.getQRCode);
router.get('/web/surat-sakit/:id', auth, webSuratSakit.getById);
router.post('/web/surat-sakit', auth, webSuratSakit.create);
router.patch('/web/surat-sakit/:id/verifikasi', auth, webSuratSakit.verifikasi);
router.patch(
  '/web/surat-sakit/:id/approval-dokter',
  auth,
  auth.roleOnly('dokter'),
  webSuratSakit.approvalDokter
);
router.patch('/web/surat-sakit/:id/tolak', auth, webSuratSakit.tolak);
router.patch('/web/surat-sakit/:id/cabut', auth, webSuratSakit.cabut);
router.get('/web/surat-sakit/:id/blockchain', auth, webSuratSakit.getBlockchainStatus);

// Surat Sakit Umum (pasien umum — dengan blockchain)
router.get('/web/surat-sakit-umum', auth, webSuratSakitUmum.getAll);
router.get('/web/surat-sakit-umum/:id/qrcode', auth, webSuratSakitUmum.getQRCode);
router.get('/web/surat-sakit-umum/:id', auth, webSuratSakitUmum.getById);
router.post('/web/surat-sakit-umum', auth, webSuratSakitUmum.create);
router.patch('/web/surat-sakit-umum/:id/verifikasi', auth, webSuratSakitUmum.verifikasi);
router.patch('/web/surat-sakit-umum/:id/tolak', auth, webSuratSakitUmum.tolak);
router.delete('/web/surat-sakit-umum/:id', auth, webSuratSakitUmum.remove);

// Reservasi
router.get('/web/reservasi', auth, webReservasi.getAll);
router.get('/web/reservasi/:id', auth, webReservasi.getById);
router.post('/web/reservasi', webReservasi.create);
router.patch('/web/reservasi/:id/status', auth, webReservasi.updateStatus);
router.delete('/web/reservasi/:id', auth, webReservasi.remove);

// User management
router.get('/web/user', auth, webUser.getAll);
router.get('/web/user/profile', auth, webUser.getProfile);
router.put('/web/user/profile', auth, webUser.updateProfile);
router.put('/web/user/password', auth, webUser.updatePassword);
router.get('/web/user/profile/me', auth, webUser.getProfile);
router.put('/web/user/profile/me', auth, webUser.updateProfile);
router.put('/web/user/password/me', auth, webUser.updatePassword);
router.post('/web/user/photo', auth, upload.single('photo'), webUser.uploadPhoto);
router.delete('/web/user/photo', auth, webUser.deletePhoto);
router.post('/web/user/signature', auth, upload.single('signature'), webUser.uploadSignature);
router.delete('/web/user/signature', auth, webUser.deleteSignature);
router.get('/web/user/:id', auth, webUser.getById);
router.post('/web/user', auth, webUser.create);
router.put('/web/user/:id', auth, webUser.update);
router.delete('/web/user/:id', auth, webUser.remove);
router.patch('/web/user/:id/reset-password', auth, webUser.resetPassword);

// ================================================================
// MOBILE ROUTES — /api/...
// ================================================================

// Auth (mobile)
router.post('/auth/register', mobileAuth.register);
router.post('/auth/login', mobileAuth.login);
router.post('/auth/verify-email', mobileAuth.verifyEmail);
router.get('/auth/verify-email', mobileAuth.verifyEmail);
router.post('/auth/resend-verification', mobileAuth.resendVerification);
router.post('/auth/logout', auth, mobileAuth.logout);

// Forgot password
router.post('/forgot-password/request', mobileForgotPassword.requestOtp);
router.post('/forgot-password/verify', mobileForgotPassword.verifyOtp);
router.post('/forgot-password/reset', mobileForgotPassword.resetPassword);
router.post('/auth/forgot-password', mobileForgotPassword.requestOtp);
router.post('/auth/verify-otp', mobileForgotPassword.verifyOtp);
router.post('/auth/reset-password', mobileForgotPassword.resetPassword);

// Profil mahasiswa
router.get('/profil', auth, mobileProfil.getMe);
router.put('/profil', auth, mobileProfil.update);
router.get('/dashboard/stats', auth, mobileProfil.getDashboardStats);
router.post('/push-token', auth, mobileProfil.savePushToken);
router.patch('/profil/photo', auth, upload.single('photo'), mobileProfil.updatePhoto);

// Rekam Medis (mobile — read only)
router.get('/rekam-medis', auth, mobileRekamMedis.getAll);
router.get('/rekam-medis/:id', auth, mobileRekamMedis.getById);

// Surat Sakit (mobile)
router.get('/surat-sakit', auth, mobileSuratSakit.getAll);
router.get('/surat-sakit/:id', auth, mobileSuratSakit.getById);
router.get('/surat-sakit/:id/verify', mobileSuratSakit.verify);
router.get('/surat-sakit/:id/qrcode', auth, mobileSuratSakit.getQRCode);
router.get('/surat-sakit/:id/history', auth, mobileSuratSakit.getBlockchainHistory);
router.get('/surat-sakit-umum/:id/verify', webSuratSakitUmum.verify);

// Reservasi (mobile)
router.get('/reservasi/dokter-list', auth, mobileReservasi.getDokterList);
router.get('/reservasi', auth, mobileReservasi.getAll);
router.get('/reservasi/:id', auth, mobileReservasi.getById);
router.post('/reservasi', auth, mobileReservasi.create);
router.patch('/reservasi/:id/batalkan', auth, mobileReservasi.batalkan);

// Notifikasi
router.get('/notifikasi', auth, mobileNotifikasi.getAll);
router.patch('/notifikasi/:id/baca', auth, mobileNotifikasi.markRead);
router.put('/notifikasi/:id/baca', auth, mobileNotifikasi.markRead);
router.patch('/notifikasi/baca-semua', auth, mobileNotifikasi.markAllRead);

// Blockchain utility routes
router.use('/blockchain', require('./blockchain'));

module.exports = router;
