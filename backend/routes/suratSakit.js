// [DEPRECATED] File ini tidak di-mount dan tidak aktif. Route aktif ada di routes/index.js.
const express = require('express');
const router = express.Router();
const { authMiddleware, akademikOnly, roleOnly } = require('../middleware/auth');
const db = require('../config/database');
const QRCode = require('qrcode');
const fabricService = require('../services/fabricService');
const { generateDocumentHash } = require('../services/hashService');

/**
 * GET /api/surat-sakit
 * Daftar semua surat sakit (untuk admin klinik / akademik)
 */
router.get('/', authMiddleware, async (req, res) => {
  try {
    const [suratList] = await db.query(
      `SELECT
          ss.id,
          ss.user_id,
          ss.rekam_medis_id,
          ss.tanggal_mulai,
          ss.tanggal_selesai,
          ss.keterangan,
          ss.status,
          ss.hash_blockchain,
          ss.verified_at,
          ss.verified_by,
          ss.created_at,
          ss.updated_at,
          u.name AS nama,
          mp.nim,
          mp.fakultas,
          mp.jurusan,
          rm.diagnosa,
          rm.keluhan,
          rm.tindakan,
          rm.dokter_id,
          d.name AS nama_dokter
       FROM surat_sakit ss
       JOIN users u ON ss.user_id = u.id
       LEFT JOIN mahasiswa_profiles mp ON mp.user_id = u.id
       LEFT JOIN rekam_medis rm ON ss.rekam_medis_id = rm.id
       LEFT JOIN users d ON rm.dokter_id = d.id
       ORDER BY ss.created_at DESC`
    );

    res.json({ data: suratList });
  } catch (error) {
    console.error('[surat-sakit] getAll error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/surat-sakit/:id
 * Detail surat sakit tertentu
 */
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT
          ss.*,
          u.name AS nama,
          u.email,
          mp.nim,
          mp.fakultas,
          mp.jurusan,
          mp.alamat,
          rm.diagnosa,
          rm.keluhan,
          rm.tindakan,
          rm.catatan,
          rm.tanggal AS tanggal_periksa,
          rm.dokter_id,
          d.name AS nama_dokter
       FROM surat_sakit ss
       JOIN users u ON ss.user_id = u.id
       LEFT JOIN mahasiswa_profiles mp ON mp.user_id = u.id
       LEFT JOIN rekam_medis rm ON ss.rekam_medis_id = rm.id
       LEFT JOIN users d ON rm.dokter_id = d.id
       WHERE ss.id = ?`,
      [req.params.id]
    );

    const surat = rows[0];

    if (!surat) {
      return res.status(404).json({ error: 'Surat tidak ditemukan' });
    }

    res.json({ data: surat });
  } catch (error) {
    console.error('[surat-sakit] getById error:', error);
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
    const [rows] = await db.query(
      `SELECT id, hash_blockchain FROM surat_sakit WHERE id = ?`,
      [req.params.id]
    );

    const surat = rows[0];

    if (!surat || !surat.hash_blockchain) {
      return res.status(400).json({
        error: 'Surat belum terdaftar di blockchain. Submit hash terlebih dahulu.',
      });
    }

    const qrData = JSON.stringify({
      suratId: surat.id,
      hash: surat.hash_blockchain,
      verifyUrl: `https://dipoverify.undip.ac.id/verify/${surat.id}`,
    });

    const qrImage = await QRCode.toDataURL(qrData, {
      errorCorrectionLevel: 'H',
      width: 300,
      margin: 2,
    });

    res.json({
      suratId: surat.id,
      hash: surat.hash_blockchain,
      qrCode: qrImage,
    });
  } catch (error) {
    console.error('[surat-sakit] qrcode error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * PUT /api/surat-sakit/:id/approve
 * Dokter approve/verifikasi surat sakit
 * Sekaligus submit hash ke blockchain jika belum ada
 */
router.put('/:id/approve', authMiddleware, roleOnly('dokter'), async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT
          ss.*,
          u.name AS nama,
          u.email,
          mp.nim,
          mp.fakultas,
          mp.jurusan,
          mp.alamat,
          rm.diagnosa,
          rm.keluhan,
          rm.tindakan,
          rm.catatan,
          rm.tanggal AS tanggal_periksa,
          rm.dokter_id,
          d.name AS nama_dokter
       FROM surat_sakit ss
       JOIN users u ON ss.user_id = u.id
       LEFT JOIN mahasiswa_profiles mp ON mp.user_id = u.id
       LEFT JOIN rekam_medis rm ON ss.rekam_medis_id = rm.id
       LEFT JOIN users d ON rm.dokter_id = d.id
       WHERE ss.id = ?`,
      [req.params.id]
    );

    const surat = rows[0];

    if (!surat) {
      await connection.rollback();
      return res.status(404).json({ error: 'Surat sakit tidak ditemukan' });
    }

    let documentHash = surat.hash_blockchain || null;
    let blockchainData = null;

    // Submit ke blockchain hanya jika belum pernah disubmit
    if (!documentHash) {
      documentHash = generateDocumentHash({
        ...surat,
        mahasiswa_id: surat.user_id,
      });

      const metadata = {
        mahasiswaId: surat.user_id,
        dokterID: surat.dokter_id ? String(surat.dokter_id) : 'DOK-001',
        klinikID: 'KLINIK-MEDIKA-PRATAMA',
        pasienID: String(surat.user_id),
        tanggalTerbit: surat.tanggal_mulai
          ? new Date(surat.tanggal_mulai).toISOString().split('T')[0]
          : new Date().toISOString().split('T')[0],
      };

      const blockchainResult = await fabricService.submitSuratToBlockchain(
        surat.id,
        documentHash,
        metadata,
        'klinik'
      );

      blockchainData = blockchainResult.data;
    }

    await connection.query(
      `UPDATE surat_sakit
       SET status = 'terverifikasi',
           verified_at = NOW(),
           verified_by = ?,
           hash_blockchain = ?,
           updated_at = NOW()
       WHERE id = ?`,
      [req.user.id, documentHash, req.params.id]
    );

    await connection.commit();

    res.json({
      success: true,
      message: 'Surat sakit berhasil diverifikasi dan disimpan ke blockchain',
      data: {
        id: surat.id,
        hash_blockchain: documentHash,
        blockchain: blockchainData,
      },
    });
  } catch (error) {
    await connection.rollback();
    console.error('[surat-sakit] approve error:', error);
    res.status(500).json({ error: error.message });
  } finally {
    connection.release();
  }
});

/**
 * PUT /api/surat-sakit/:id/reject
 * Akademik reject surat sakit
 */
router.put('/:id/reject', authMiddleware, akademikOnly, async (req, res) => {
  try {
    const [result] = await db.query(
      `UPDATE surat_sakit
       SET status = 'ditolak',
           verified_by = ?,
           verified_at = NOW(),
           updated_at = NOW()
       WHERE id = ?`,
      [req.user.id, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Surat sakit tidak ditemukan' });
    }

    res.json({ success: true, message: 'Surat sakit ditolak' });
  } catch (error) {
    console.error('[surat-sakit] reject error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
