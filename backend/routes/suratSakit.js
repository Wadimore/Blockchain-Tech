const express = require('express');
const router = express.Router();
const { authMiddleware, adminOnly, akademikOnly } = require('../middleware/auth');
const { mobileDB } = require('../config/database');
const { QueryTypes } = require('sequelize');
const QRCode = require('qrcode');

/**
 * GET /api/surat-sakit
 * Daftar semua surat sakit (untuk admin klinik / akademik)
 */
router.get('/', authMiddleware, async (req, res) => {
  try {
    const suratList = await mobileDB.query(
      `SELECT ss.*, rm.diagnosa, rm.dokter, m.nama, m.nim
       FROM surat_sakit ss
       JOIN rekam_medis rm ON ss.rekam_medis_id = rm.id
       JOIN mahasiswa m ON ss.mahasiswa_id = m.id
       ORDER BY ss.created_at DESC`,
      { type: QueryTypes.SELECT }
    );

    res.json({ data: suratList });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/surat-sakit/:id
 * Detail surat sakit tertentu
 */
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const [surat] = await mobileDB.query(
      `SELECT ss.*, rm.diagnosa, rm.dokter, rm.keluhan, rm.tindakan, rm.catatan,
              m.nama, m.nim, m.fakultas, m.jurusan, m.email
       FROM surat_sakit ss
       JOIN rekam_medis rm ON ss.rekam_medis_id = rm.id
       JOIN mahasiswa m ON ss.mahasiswa_id = m.id
       WHERE ss.id = :id`,
      { replacements: { id: req.params.id }, type: QueryTypes.SELECT }
    );

    if (!surat) {
      return res.status(404).json({ error: 'Surat tidak ditemukan' });
    }

    res.json({ data: surat });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/surat-sakit/:id/qrcode
 * Generate QR Code untuk surat sakit (berisi suratId + hash)
 * QR Code ini yang akan di-embed ke PDF surat
 */
router.get('/:id/qrcode', authMiddleware, async (req, res) => {
  try {
    const [surat] = await mobileDB.query(
      `SELECT id, hash_blockchain FROM surat_sakit WHERE id = :id`,
      { replacements: { id: req.params.id }, type: QueryTypes.SELECT }
    );

    if (!surat || !surat.hash_blockchain) {
      return res.status(400).json({
        error: 'Surat belum terdaftar di blockchain. Submit hash terlebih dahulu.',
      });
    }

    // Data yang di-encode dalam QR
    const qrData = JSON.stringify({
      suratId: surat.id,
      hash: surat.hash_blockchain,
      verifyUrl: `https://dipoverify.undip.ac.id/verify/${surat.id}`,
    });

    // Generate QR sebagai base64 data URL
    const qrImage = await QRCode.toDataURL(qrData, {
      errorCorrectionLevel: 'H',
      width: 300,
      margin: 2,
    });

    res.json({
      suratId: surat.id,
      hash: surat.hash_blockchain,
      qrCode: qrImage,  // base64 PNG — bisa langsung di-embed ke <img> atau PDF
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * PUT /api/surat-sakit/:id/approve
 * Akademik approve/verifikasi surat sakit
 */
router.put('/:id/approve', authMiddleware, akademikOnly, async (req, res) => {
  try {
    await mobileDB.query(
      `UPDATE surat_sakit
       SET status = 'terverifikasi', verified_at = NOW(), updated_at = NOW()
       WHERE id = :id`,
      { replacements: { id: req.params.id } }
    );

    res.json({ success: true, message: 'Surat sakit berhasil diverifikasi' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * PUT /api/surat-sakit/:id/reject
 * Akademik reject surat sakit
 */
router.put('/:id/reject', authMiddleware, akademikOnly, async (req, res) => {
  try {
    await mobileDB.query(
      `UPDATE surat_sakit
       SET status = 'ditolak', updated_at = NOW()
       WHERE id = :id`,
      { replacements: { id: req.params.id } }
    );

    res.json({ success: true, message: 'Surat sakit ditolak' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
