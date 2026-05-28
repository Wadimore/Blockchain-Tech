const QRCode = require('qrcode');
const db = require('../../config/database');
const fabricService = require('../../services/fabricService');
const { generateDocumentHash, verifyHash } = require('../../services/hashService');
const { isPastEndOfDate, makeId, toDateOnly } = require('../../utils/dbHelpers');

const STATUS_PENDING = 'pending';
const STATUS_VERIFIED = 'terverifikasi';
const STATUS_REJECTED = 'ditolak';

function getPublicWebBaseUrl() {
  const explicitUrl = process.env.PUBLIC_WEB_URL || process.env.FRONTEND_URL || process.env.WEB_BASE_URL;
  if (explicitUrl) return explicitUrl.replace(/\/$/, '');

  const apiBaseUrl = process.env.BASE_URL || process.env.API_BASE_URL || '';
  return apiBaseUrl
    .replace(/\/$/, '')
    .replace(/:3001$/, ':3002')
    .replace(/:8000$/, ':3002');
}

function isFabricCommitConflict(error) {
  const message = String(error?.message || '');
  return (
    error?.code === 11 ||
    message.includes('MVCC_READ_CONFLICT') ||
    message.includes('status code 11')
  );
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function recoverFabricSubmitConflict(suratId, documentHash, org, error) {
  if (!isFabricCommitConflict(error)) return null;

  let lastError = null;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    if (attempt > 0) await sleep(200 * attempt);

    try {
      const ledgerSurat = await fabricService.getSuratFromBlockchain(suratId, org);
      const ledgerHash = ledgerSurat?.hash || ledgerSurat?.documentHash;
      if (ledgerHash === documentHash) {
        console.warn(
          `[web/surat-sakit-umum] Fabric commit conflict recovered for ${suratId}; ledger already contains the same hash`
        );
        return ledgerSurat;
      }

      throw new Error('Data surat umum di blockchain memiliki hash yang berbeda');
    } catch (ledgerError) {
      lastError = ledgerError;
    }
  }

  console.warn(
    `[web/surat-sakit-umum] Fabric commit conflict for ${suratId} could not be recovered: ${lastError?.message || error.message}`
  );
  return null;
}

async function submitSuratUmumToFabric(surat, org = 'klinik') {
  const documentHash = surat.hash_blockchain || generateDocumentHash(surat);
  const metadata = {
    dokterID: surat.dokter_id ? String(surat.dokter_id) : 'DOK-001',
    klinikID: process.env.FABRIC_KLINIK_ID || 'KLINIK-001',
    pasienID: `UMUM-${surat.pasien_umum_id}`,
    tanggalTerbit: toDateOnly(surat.tanggal_mulai) || new Date().toISOString().slice(0, 10),
  };

  let result;
  try {
    result = await fabricService.submitSuratToBlockchain(surat.id, documentHash, metadata, org);
  } catch (error) {
    const recovered = await recoverFabricSubmitConflict(surat.id, documentHash, org, error);
    if (!recovered) throw error;
    result = { success: true, data: recovered, hash: documentHash, recovered: true };
  }

  return { documentHash, result };
}

async function getSuratUmumDetail(id) {
  const [[surat]] = await db.query(
    `SELECT ssu.*,
            p.nama AS nama_pasien,
            p.alamat,
            p.telp,
            p.email,
            rmu.tanggal AS tanggal_periksa,
            rmu.diagnosa,
            rmu.keluhan,
            rmu.tindakan,
            rmu.catatan,
            rmu.dokter_id,
            d.nama AS nama_dokter,
            v.name AS nama_verifikator,
            v.signature AS signature_verifikator
     FROM surat_sakit_umum ssu
     JOIN pasien p ON p.id = ssu.pasien_umum_id
     LEFT JOIN rekam_medis_umum rmu ON rmu.id = ssu.rekam_medis_id
     LEFT JOIN dokter d ON d.id = rmu.dokter_id
     LEFT JOIN users v ON v.id = ssu.verified_by
     WHERE ssu.id = ?
     LIMIT 1`,
    [id]
  );

  return surat || null;
}

async function getAll(req, res) {
  try {
    const { status, pasien_umum_id, dokter_id } = req.query;
    const params = [];
    let where = '';

    if (status) {
      where += ' WHERE ssu.status = ?';
      params.push(status);
    }

    if (pasien_umum_id) {
      where += where ? ' AND ssu.pasien_umum_id = ?' : ' WHERE ssu.pasien_umum_id = ?';
      params.push(pasien_umum_id);
    }

    if (dokter_id) {
      where += where ? ' AND rmu.dokter_id = ?' : ' WHERE rmu.dokter_id = ?';
      params.push(dokter_id);
    }

    const [rows] = await db.query(
      `SELECT ssu.*,
              p.nama AS nama_pasien,
              p.alamat,
              p.telp,
              p.email,
              rmu.tanggal AS tanggal_periksa,
              rmu.diagnosa,
              rmu.keluhan,
              rmu.tindakan,
              rmu.catatan,
              rmu.dokter_id,
              d.nama AS nama_dokter,
              v.name AS nama_verifikator,
              v.signature AS signature_verifikator
       FROM surat_sakit_umum ssu
       JOIN pasien p ON p.id = ssu.pasien_umum_id
       LEFT JOIN rekam_medis_umum rmu ON rmu.id = ssu.rekam_medis_id
       LEFT JOIN dokter d ON d.id = rmu.dokter_id
       LEFT JOIN users v ON v.id = ssu.verified_by
       ${where}
       ORDER BY ssu.created_at DESC`,
      params
    );

    return res.json({ success: true, data: rows });
  } catch (error) {
    console.error('[web/surat-sakit-umum] getAll error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil surat sakit umum' });
  }
}

async function getById(req, res) {
  try {
    const surat = await getSuratUmumDetail(req.params.id);
    if (!surat) {
      return res.status(404).json({ success: false, message: 'Surat sakit umum tidak ditemukan' });
    }

    return res.json({ success: true, data: surat });
  } catch (error) {
    console.error('[web/surat-sakit-umum] getById error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil surat sakit umum' });
  }
}

async function create(req, res) {
  try {
    const { pasien_umum_id, rekam_medis_id, tanggal_mulai, tanggal_selesai, keterangan } = req.body;

    if (!pasien_umum_id || !tanggal_mulai || !tanggal_selesai) {
      return res.status(400).json({
        success: false,
        message: 'pasien_umum_id, tanggal_mulai, dan tanggal_selesai wajib diisi',
      });
    }

    const [[pasien]] = await db.query(
      `SELECT id FROM pasien
       WHERE id = ? AND (nim IS NULL OR nim = '')
       LIMIT 1`,
      [pasien_umum_id]
    );
    if (!pasien) {
      return res.status(404).json({ success: false, message: 'Pasien umum tidak ditemukan' });
    }

    if (rekam_medis_id) {
      const [[rekamMedis]] = await db.query(
        'SELECT id FROM rekam_medis_umum WHERE id = ? AND pasien_umum_id = ? LIMIT 1',
        [rekam_medis_id, pasien_umum_id]
      );
      if (!rekamMedis) {
        return res.status(404).json({ success: false, message: 'Rekam medis pasien umum tidak ditemukan' });
      }
    }

    const id = makeId();
    await db.query(
      `INSERT INTO surat_sakit_umum
       (id, pasien_umum_id, rekam_medis_id, tanggal_mulai, tanggal_selesai, keterangan, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        pasien_umum_id,
        rekam_medis_id || null,
        tanggal_mulai,
        tanggal_selesai,
        keterangan || null,
        STATUS_PENDING,
      ]
    );

    const surat = await getSuratUmumDetail(id);
    return res.status(201).json({
      success: true,
      message: 'Surat sakit umum berhasil dibuat dan menunggu verifikasi dokter',
      data: surat,
    });
  } catch (error) {
    console.error('[web/surat-sakit-umum] create error:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal membuat surat sakit umum',
      detail: error.message,
    });
  }
}

async function verifikasi(req, res) {
  const { status } = req.body;
  if (status === STATUS_REJECTED) {
    return tolak(req, res);
  }

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const surat = await getSuratUmumDetail(req.params.id);
    if (!surat) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Surat sakit umum tidak ditemukan' });
    }

    if (surat.status === STATUS_REJECTED) {
      await connection.rollback();
      return res.status(400).json({ success: false, message: 'Surat sakit umum sudah ditolak' });
    }

    if (![STATUS_PENDING, STATUS_VERIFIED].includes(surat.status)) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: `Status surat sakit umum tidak bisa diverifikasi: ${surat.status}`,
      });
    }

    let documentHash = surat.hash_blockchain;
    let blockchainData = null;

    if (!documentHash) {
      const fabricResult = await submitSuratUmumToFabric(surat, 'klinik');
      documentHash = fabricResult.documentHash;
      blockchainData = fabricResult.result.data;
    } else {
      try {
        const verifyResult = await fabricService.verifySuratFromBlockchain(
          surat.id,
          documentHash,
          'klinik'
        );
        blockchainData = verifyResult.data || verifyResult;
      } catch (error) {
        if (!String(error.message).includes('tidak ditemukan')) throw error;
        const fabricResult = await submitSuratUmumToFabric(surat, 'klinik');
        documentHash = fabricResult.documentHash;
        blockchainData = fabricResult.result.data;
      }
    }

    await connection.query(
      `UPDATE surat_sakit_umum
       SET status = ?,
           hash_blockchain = ?,
           verified_at = NOW(),
           verified_by = ?,
           updated_at = NOW()
       WHERE id = ?`,
      [STATUS_VERIFIED, documentHash, req.user.id, req.params.id]
    );

    await connection.commit();

    return res.json({
      success: true,
      message: 'Surat sakit umum berhasil diverifikasi dan disimpan ke blockchain',
      data: {
        id: req.params.id,
        hash_blockchain: documentHash,
        blockchain: blockchainData,
      },
    });
  } catch (error) {
    await connection.rollback();
    console.error('[web/surat-sakit-umum] verifikasi error:', error);
    return res.status(502).json({
      success: false,
      message: 'Gagal verifikasi surat sakit umum atau submit ke blockchain',
      detail: error.message,
    });
  } finally {
    connection.release();
  }
}

async function verify(req, res) {
  try {
    const surat = await getSuratUmumDetail(req.params.id);
    if (!surat) {
      return res.status(404).json({ success: false, verified: false, message: 'Surat sakit umum tidak ditemukan' });
    }

    if (!surat.hash_blockchain) {
      return res.json({
        success: true,
        verified: false,
        status: 'NOT_REGISTERED',
        message: 'Surat sakit umum belum terdaftar di blockchain',
        data: surat,
      });
    }

    const localHashValid = verifyHash(surat, surat.hash_blockchain);
    const verifyResult = await fabricService.verifySuratFromBlockchain(surat.id, surat.hash_blockchain);
    const expired = isPastEndOfDate(surat.tanggal_selesai);

    return res.json({
      success: true,
      verified: Boolean(localHashValid && verifyResult.valid && !expired),
      status: expired && verifyResult.valid ? 'EXPIRED' : verifyResult.reason,
      hash_valid: localHashValid,
      blockchain: verifyResult,
      data: surat,
    });
  } catch (error) {
    console.error('[web/surat-sakit-umum] verify error:', error);
    return res.status(502).json({
      success: false,
      verified: false,
      message: 'Gagal verifikasi blockchain surat sakit umum',
      detail: error.message,
    });
  }
}

async function getQRCode(req, res) {
  try {
    const surat = await getSuratUmumDetail(req.params.id);
    if (!surat) {
      return res.status(404).json({ success: false, message: 'Surat sakit umum tidak ditemukan' });
    }

    if (!surat.hash_blockchain) {
      return res.status(400).json({ success: false, message: 'Surat sakit umum belum terdaftar di blockchain' });
    }

    const verifyUrl = `${getPublicWebBaseUrl()}/verify/${surat.id}?tipe=umum`;
    const payload = {
      suratId: surat.id,
      hash: surat.hash_blockchain,
      tipe: 'umum',
      verifyUrl,
    };
    const qrcode = await QRCode.toDataURL(verifyUrl, { width: 300, margin: 2 });

    return res.json({ success: true, data: { qrcode, payload } });
  } catch (error) {
    console.error('[web/surat-sakit-umum] getQRCode error:', error);
    return res.status(500).json({ success: false, message: 'Gagal membuat QR Code surat sakit umum' });
  }
}

async function tolak(req, res) {
  try {
    const [result] = await db.query(
      `UPDATE surat_sakit_umum
       SET status = ?,
           verified_at = NOW(),
           verified_by = ?,
           updated_at = NOW()
       WHERE id = ?`,
      [STATUS_REJECTED, req.user.id, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Surat sakit umum tidak ditemukan' });
    }

    return res.json({ success: true, message: 'Surat sakit umum berhasil ditolak' });
  } catch (error) {
    console.error('[web/surat-sakit-umum] tolak error:', error);
    return res.status(500).json({ success: false, message: 'Gagal menolak surat sakit umum' });
  }
}

async function remove(req, res) {
  try {
    const [result] = await db.query('DELETE FROM surat_sakit_umum WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Surat sakit umum tidak ditemukan' });
    }

    return res.json({ success: true, message: 'Surat sakit umum berhasil dihapus' });
  } catch (error) {
    console.error('[web/surat-sakit-umum] remove error:', error);
    return res.status(500).json({ success: false, message: 'Gagal menghapus surat sakit umum' });
  }
}

module.exports = {
  create,
  createSuratSakitUmum: create,
  deleteSuratSakitUmum: remove,
  getAll,
  getAllSuratSakitUmum: getAll,
  getById,
  getQRCode,
  getSuratSakitUmumById: getById,
  remove,
  tolak,
  verify,
  verifikasi,
  verifikasiSuratSakitUmum: verifikasi,
};
