const express = require('express');
const router = express.Router();
const { authMiddleware, adminOnly } = require('../middleware/auth');
const fabricService = require('../services/fabricService');
const { generateDocumentHash } = require('../services/hashService');
const { mobileDB } = require('../config/database');
const { QueryTypes } = require('sequelize');

// POST /api/blockchain/submit/:suratId
// Admin klinik submit hash surat sakit ke blockchain
router.post('/submit/:suratId', authMiddleware, adminOnly, async (req, res) => {
  const { suratId } = req.params;

  try {
    const [surat] = await mobileDB.query(
      `SELECT ss.*, rm.diagnosa, rm.dokter, rm.keluhan, rm.tindakan,
              m.nama, m.nim
       FROM surat_sakit ss
       JOIN rekam_medis rm ON ss.rekam_medis_id = rm.id
       JOIN mahasiswa m ON ss.mahasiswa_id = m.id
       WHERE ss.id = :suratId`,
      { replacements: { suratId }, type: QueryTypes.SELECT }
    );

    if (!surat) {
      return res.status(404).json({ error: 'Surat sakit tidak ditemukan' });
    }

    if (surat.hash_blockchain) {
      return res.status(400).json({
        error: 'Surat ini sudah memiliki hash blockchain',
        hash: surat.hash_blockchain,
      });
    }

    // Generate hash dari data surat
    const documentHash = generateDocumentHash(surat);

    // Metadata untuk chaincode IssueSuratSakit
    const metadata = {
      mahasiswaId: surat.mahasiswa_id,
      dokterID: surat.dokter || 'DOK-001',
      klinikID: 'KLINIK-MEDIKA-PRATAMA',
      pasienID: String(surat.mahasiswa_id),
      tanggalTerbit: surat.tanggal_mulai
        ? new Date(surat.tanggal_mulai).toISOString().split('T')[0]
        : new Date().toISOString().split('T')[0],
    };

    // Submit ke blockchain
    const blockchainResult = await fabricService.submitSuratToBlockchain(
      suratId,
      documentHash,
      metadata
    );

    // Update hash_blockchain di MySQL
    await mobileDB.query(
      `UPDATE surat_sakit
       SET hash_blockchain = :hash, updated_at = NOW()
       WHERE id = :suratId`,
      { replacements: { hash: documentHash, suratId } }
    );

    res.json({
      success: true,
      message: 'Hash berhasil disimpan ke blockchain',
      data: {
        suratId,
        documentHash,
        blockchain: blockchainResult.data,
      },
    });
  } catch (error) {
    console.error('[API] Error submit to blockchain:', error);
    res.status(500).json({ error: 'Gagal submit ke blockchain', detail: error.message });
  }
});

// GET /api/blockchain/verify/:suratId
// Verifikasi keaslian surat sakit — hash dicocokkan di blockchain
router.get('/verify/:suratId', async (req, res) => {
  const { suratId } = req.params;

  try {
    // Ambil hash dari MySQL
    const [surat] = await mobileDB.query(
      `SELECT * FROM surat_sakit WHERE id = :suratId`,
      { replacements: { suratId }, type: QueryTypes.SELECT }
    );

    if (!surat) {
      return res.status(404).json({ error: 'Surat sakit tidak ditemukan' });
    }

    if (!surat.hash_blockchain) {
      return res.status(400).json({
        verified: false,
        status: 'NOT_REGISTERED',
        message: 'Surat ini belum terdaftar di blockchain',
      });
    }

    // Verifikasi langsung di blockchain (chaincode VerifySuratSakit)
    const verifyResult = await fabricService.verifySuratFromBlockchain(
      suratId,
      surat.hash_blockchain
    );

    // Cek expired
    const now = new Date();
    const endDate = new Date(surat.tanggal_selesai);
    const isExpired = now > endDate;

    let status = verifyResult.reason; // VALID, HASH_MISMATCH, atau REVOKED
    if (verifyResult.valid && isExpired) status = 'EXPIRED';

    res.json({
      verified: verifyResult.valid && !isExpired,
      status,
      message: status === 'VALID'
        ? 'Surat keterangan sakit ASLI dan terverifikasi di blockchain'
        : status === 'EXPIRED'
          ? 'Surat asli tapi sudah melewati masa berlaku'
          : status === 'REVOKED'
            ? `Surat telah dicabut: ${verifyResult.revokeReason || '-'}`
            : 'Hash tidak cocok — dokumen kemungkinan telah diubah',
      data: verifyResult.data,
    });
  } catch (error) {
    console.error('[API] Error verify:', error);
    res.status(500).json({ error: 'Gagal verifikasi', detail: error.message });
  }
});

// POST /api/blockchain/verify-qr
// Verifikasi via QR Code scan (dari mobile app)
router.post('/verify-qr', async (req, res) => {
  const { suratId, hash } = req.body;

  if (!suratId || !hash) {
    return res.status(400).json({ error: 'suratId dan hash diperlukan' });
  }

  try {
    const verifyResult = await fabricService.verifySuratFromBlockchain(suratId, hash);

    res.json({
      verified: verifyResult.valid,
      status: verifyResult.reason,
      message: verifyResult.valid
        ? 'Dokumen Valid — Surat keterangan sakit terverifikasi di blockchain'
        : verifyResult.reason === 'REVOKED'
          ? `Dokumen Dicabut: ${verifyResult.revokeReason || '-'}`
          : 'Dokumen Tidak Valid — Hash tidak cocok',
      data: verifyResult.data,
    });
  } catch (error) {
    res.json({
      verified: false,
      status: 'NOT_FOUND',
      message: 'Surat tidak ditemukan di blockchain',
    });
  }
});

// GET /api/blockchain/history/:suratId
// Audit trail — riwayat transaksi surat di blockchain
router.get('/history/:suratId', authMiddleware, async (req, res) => {
  const { suratId } = req.params;

  try {
    const history = await fabricService.getSuratHistory(suratId);
    res.json({ suratId, history });
  } catch (error) {
    console.error('[API] Error get history:', error);
    res.status(500).json({ error: 'Gagal mengambil riwayat', detail: error.message });
  }
});

// GET /api/blockchain/data/:suratId
// Ambil data surat langsung dari blockchain
router.get('/data/:suratId', authMiddleware, async (req, res) => {
  const { suratId } = req.params;

  try {
    const data = await fabricService.getSuratFromBlockchain(suratId);
    res.json({ suratId, data });
  } catch (error) {
    console.error('[API] Error get blockchain data:', error);
    res.status(500).json({ error: 'Gagal mengambil data', detail: error.message });
  }
});

// POST /api/blockchain/revoke/:suratId
// Cabut surat sakit (hanya admin klinik)
router.post('/revoke/:suratId', authMiddleware, adminOnly, async (req, res) => {
  const { suratId } = req.params;
  const { reason } = req.body;

  if (!reason) {
    return res.status(400).json({ error: 'Alasan pencabutan (reason) diperlukan' });
  }

  try {
    const result = await fabricService.revokeSurat(suratId, reason);

    // Update status di MySQL juga
    await mobileDB.query(
      `UPDATE surat_sakit SET status = 'dicabut', updated_at = NOW() WHERE id = :suratId`,
      { replacements: { suratId } }
    );

    res.json({
      success: true,
      message: `Surat ${suratId} berhasil dicabut`,
      data: result.data,
    });
  } catch (error) {
    console.error('[API] Error revoke:', error);
    res.status(500).json({ error: 'Gagal mencabut surat', detail: error.message });
  }
});

module.exports = router;
