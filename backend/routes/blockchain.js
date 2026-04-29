const express = require('express');
const router = express.Router();
const { authMiddleware, adminOnly, roleOnly } = require('../middleware/auth');
const fabricService = require('../services/fabricService');
const { generateDocumentHash } = require('../services/hashService');
const db = require('../config/database');
const { enumAllows, isPastEndOfDate, tableHasColumn } = require('../utils/dbHelpers');

async function updateOptionalSuratColumns(id, values) {
  const fields = [];
  const params = [];

  for (const [column, value] of Object.entries(values)) {
    if (await tableHasColumn(db, 'surat_sakit', column)) {
      fields.push(`${column} = ?`);
      params.push(value);
    }
  }

  if (!fields.length) return;
  params.push(id);
  await db.query(`UPDATE surat_sakit SET ${fields.join(', ')} WHERE id = ?`, params);
}

// POST /api/blockchain/submit/:suratId
// Admin klinik submit hash surat sakit ke blockchain
router.post('/submit/:suratId', authMiddleware, adminOnly, async (req, res) => {
  const { suratId } = req.params;

  try {
    const [[surat]] = await db.query(
      `SELECT
          ss.*,
          rm.diagnosa,
          rm.keluhan,
          rm.tindakan,
          rm.catatan,
          rm.dokter_id,
          u.name AS nama,
          mp.nim
       FROM surat_sakit ss
       LEFT JOIN rekam_medis rm ON ss.rekam_medis_id = rm.id
       JOIN users u ON ss.user_id = u.id
       LEFT JOIN mahasiswa_profiles mp ON mp.user_id = u.id
       WHERE ss.id = ?`,
      [suratId]
    );

    if (!surat) {
      return res.status(404).json({ error: 'Surat sakit tidak ditemukan' });
    }

    const documentHash = surat.hash_blockchain || generateDocumentHash({
      ...surat,
      mahasiswa_id: surat.user_id,
    });

    if (surat.hash_blockchain && req.query.force !== '1') {
      try {
        const verifyResult = await fabricService.verifySuratFromBlockchain(suratId, documentHash);
        return res.json({
          success: true,
          message: 'Hash sudah ada di database dan ledger',
          data: {
            suratId,
            documentHash,
            blockchain: verifyResult,
          },
        });
      } catch (error) {
        if (!String(error.message).includes('tidak ditemukan')) {
          return res.status(409).json({
            error: 'Surat sudah memiliki hash lokal, tetapi verifikasi ledger gagal',
            hash: documentHash,
            detail: error.message,
          });
        }
      }
    }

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
      suratId,
      documentHash,
      metadata
    );

    await db.query(
      `UPDATE surat_sakit SET hash_blockchain = ?, updated_at = NOW() WHERE id = ?`,
      [documentHash, suratId]
    );
    await updateOptionalSuratColumns(suratId, {
      blockchain_status: 'issued',
      blockchain_error: null,
    });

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
    await updateOptionalSuratColumns(req.params.suratId, {
      blockchain_status: 'failed',
      blockchain_error: error.message,
    }).catch(() => {});
    res.status(500).json({ error: 'Gagal submit ke blockchain', detail: error.message });
  }
});

// GET /api/blockchain/verify/:suratId
// Verifikasi keaslian surat sakit — hash dicocokkan di blockchain
router.get('/verify/:suratId', async (req, res) => {
  const { suratId } = req.params;

  try {
    const [[surat]] = await db.query(
      `SELECT * FROM surat_sakit WHERE id = ?`,
      [suratId]
    );

    let hashToVerify = surat?.hash_blockchain;
    let source = 'database';

    if (!hashToVerify) {
      try {
        const ledgerData = await fabricService.getSuratFromBlockchain(suratId);
        hashToVerify = ledgerData?.hash;
        source = surat ? 'ledger' : 'ledger-only';
      } catch (ledgerError) {
        if (!surat) {
          return res.status(404).json({
            verified: false,
            status: 'NOT_FOUND',
            message: 'Surat sakit tidak ditemukan di database maupun blockchain',
          });
        }

        return res.status(400).json({
          verified: false,
          status: 'NOT_REGISTERED',
          message: 'Surat ini belum terdaftar di blockchain',
          detail: ledgerError.message,
        });
      }
    }

    if (!hashToVerify) {
      return res.status(400).json({
        verified: false,
        status: 'NOT_REGISTERED',
        message: 'Surat ini belum memiliki hash blockchain',
      });
    }

    const verifyResult = await fabricService.verifySuratFromBlockchain(
      suratId,
      hashToVerify
    );

    const isExpired = isPastEndOfDate(surat?.tanggal_selesai);

    let status = verifyResult.reason;
    if (verifyResult.valid && isExpired) status = 'EXPIRED';

    res.json({
      verified: verifyResult.valid && !isExpired,
      status,
      message:
        status === 'VALID'
          ? 'Surat keterangan sakit ASLI dan terverifikasi di blockchain'
          : status === 'EXPIRED'
            ? 'Surat asli tapi sudah melewati masa berlaku'
            : status === 'REVOKED'
              ? `Surat telah dicabut: ${verifyResult.revokeReason || '-'}`
              : 'Hash tidak cocok — dokumen kemungkinan telah diubah',
      data: verifyResult.data,
      source,
    });
  } catch (error) {
    console.error('[API] Error verify:', error);
    res.status(500).json({ error: 'Gagal verifikasi', detail: error.message });
  }
});

// POST /api/blockchain/verify-qr
// Verifikasi via QR Code scan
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
router.get('/history/:suratId', authMiddleware, async (req, res) => {
  const { suratId } = req.params;

  try {
    const fabricOrg = fabricService.getReadOrgForUser(req.user);
    const history = await fabricService.getSuratHistory(suratId, fabricOrg);
    res.json({ suratId, fabricOrg, history });
  } catch (error) {
    console.error('[API] Error get history:', error);
    res.status(500).json({ error: 'Gagal mengambil riwayat', detail: error.message });
  }
});

// GET /api/blockchain/data/:suratId
router.get('/data/:suratId', authMiddleware, async (req, res) => {
  const { suratId } = req.params;

  try {
    const fabricOrg = fabricService.getReadOrgForUser(req.user);
    const data = await fabricService.getSuratFromBlockchain(suratId, fabricOrg);
    res.json({ suratId, fabricOrg, data });
  } catch (error) {
    console.error('[API] Error get blockchain data:', error);
    res.status(500).json({ error: 'Gagal mengambil data', detail: error.message });
  }
});

// GET /api/blockchain/dokter/:dokterId/surat
// Query ledger surat sakit berdasarkan dokter, dibaca melalui org Fabric sesuai role.
router.get(
  '/dokter/:dokterId/surat',
  authMiddleware,
  roleOnly('dokter', 'akademik', 'admin'),
  async (req, res) => {
    const { dokterId } = req.params;

    try {
      const fabricOrg = fabricService.getReadOrgForUser(req.user);
      const data = await fabricService.queryByDokter(dokterId, fabricOrg);
      res.json({ dokterId, fabricOrg, data });
    } catch (error) {
      console.error('[API] Error query by dokter:', error);
      res.status(500).json({ error: 'Gagal query surat per dokter', detail: error.message });
    }
  }
);

// POST /api/blockchain/revoke/:suratId
router.post('/revoke/:suratId', authMiddleware, adminOnly, async (req, res) => {
  const { suratId } = req.params;
  const { reason } = req.body;

  if (!reason) {
    return res.status(400).json({ error: 'Alasan pencabutan (reason) diperlukan' });
  }

  try {
    const result = await fabricService.revokeSurat(suratId, reason);

    const statusAllowsDicabut = await enumAllows(db, 'surat_sakit', 'status', 'dicabut');
    if (statusAllowsDicabut) {
      await db.query(
        `UPDATE surat_sakit SET status = 'dicabut', updated_at = NOW() WHERE id = ?`,
        [suratId]
      );
    } else {
      await db.query(`UPDATE surat_sakit SET updated_at = NOW() WHERE id = ?`, [suratId]);
    }

    await updateOptionalSuratColumns(suratId, {
      blockchain_status: 'revoked',
      revoked_reason: reason,
      revoked_at: new Date(),
    });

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
