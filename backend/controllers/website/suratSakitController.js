const db = require('../../config/database');
const fabricService = require('../../services/fabricService');
const QRCode = require('qrcode');
const { generateDocumentHash } = require('../../services/hashService');
const { enumAllows, makeId, tableHasColumn, toDateOnly } = require('../../utils/dbHelpers');

const STATUS_WAITING_DOCTOR = 'menunggu_approval_dokter';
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

async function getSuratDetail(id) {
  const [[surat]] = await db.query(
    `SELECT ss.*,
            u.name AS nama_pasien,
            u.email AS email_pasien,
            mp.nim,
            mp.fakultas,
            mp.jurusan,
            mp.alamat,
            rm.tanggal AS tanggal_periksa,
            rm.diagnosa,
            rm.keluhan,
            rm.tindakan,
            rm.catatan,
            rm.dokter_id,
            d.nama AS nama_dokter,
            v.name AS nama_verifikator,
            v.signature AS signature_verifikator
     FROM surat_sakit ss
     JOIN users u ON u.id = ss.user_id
     LEFT JOIN mahasiswa_profiles mp ON mp.user_id = ss.user_id
     LEFT JOIN rekam_medis rm ON rm.id = ss.rekam_medis_id
     LEFT JOIN dokter d ON d.id = rm.dokter_id
     LEFT JOIN users v ON v.id = ss.verified_by
     WHERE ss.id = ?
     LIMIT 1`,
    [id]
  );

  return surat || null;
}

async function setOptionalBlockchainColumns(connection, id, updates) {
  const fields = [];
  const values = [];

  for (const [column, value] of Object.entries(updates)) {
    if (await tableHasColumn(db, 'surat_sakit', column)) {
      fields.push(`${column} = ?`);
      values.push(value);
    }
  }

  if (!fields.length) return;

  values.push(id);
  await connection.query(`UPDATE surat_sakit SET ${fields.join(', ')} WHERE id = ?`, values);
}

async function submitSuratToFabric(surat, org = 'klinik') {
  const documentHash = surat.hash_blockchain || generateDocumentHash(surat);
  const metadata = {
    dokterID: surat.dokter_id ? String(surat.dokter_id) : 'DOK-001',
    klinikID: process.env.FABRIC_KLINIK_ID || 'KLINIK-001',
    pasienID: String(surat.user_id),
    tanggalTerbit: toDateOnly(surat.tanggal_mulai) || new Date().toISOString().slice(0, 10),
  };

  let result;
  try {
    result = await fabricService.submitSuratToBlockchain(surat.id, documentHash, metadata, org);
  } catch (error) {
    const recovered = await recoverFabricSubmitError(surat.id, documentHash, org, error);
    if (!recovered) throw error;
    result = { success: true, data: recovered, hash: documentHash, recovered: true };
  }

  return { documentHash, result };
}

function isRecoverableFabricSubmitError(error) {
  const message = String(error?.message || '');
  const details = String(error?.details || '');
  const causeMessage = String(error?.cause?.message || '');
  const combinedMessage = `${message} ${details} ${causeMessage}`;

  return (
    error?.code === 11 ||
    error?.code === 4 ||
    combinedMessage.includes('MVCC_READ_CONFLICT') ||
    combinedMessage.includes('status code 11') ||
    combinedMessage.includes('DEADLINE_EXCEEDED') ||
    combinedMessage.includes('Deadline exceeded') ||
    combinedMessage.includes('deadline exceeded') ||
    combinedMessage.includes('submit timeout expired')
  );
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function recoverFabricSubmitError(suratId, documentHash, org, error) {
  if (!isRecoverableFabricSubmitError(error)) return null;

  let lastError = null;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    if (attempt > 0) await sleep(400 * attempt);

    try {
      const ledgerSurat = await fabricService.getSuratFromBlockchain(suratId, org);
      const ledgerHash = ledgerSurat?.hash || ledgerSurat?.documentHash;
      if (ledgerHash === documentHash) {
        console.warn(
          `[web/surat-sakit] Fabric submit recovered for ${suratId}; ledger already contains the same hash after: ${error.message}`
        );
        return ledgerSurat;
      }

      throw new Error('Data surat di blockchain memiliki hash yang berbeda');
    } catch (ledgerError) {
      lastError = ledgerError;
    }
  }

  console.warn(
    `[web/surat-sakit] Fabric submit error for ${suratId} could not be recovered: ${lastError?.message || error.message}`
  );
  return null;
}

async function markBlockchainFailedIfStillPending(connection, id, error) {
  const [[current]] = await db.query(
    'SELECT status, hash_blockchain FROM surat_sakit WHERE id = ? LIMIT 1',
    [id]
  );

  if (current?.status === STATUS_VERIFIED && current?.hash_blockchain) {
    return;
  }

  await setOptionalBlockchainColumns(connection, id, {
    blockchain_status: 'failed',
    blockchain_error: error.message,
  });
}

async function getAll(req, res) {
  try {
    const { status, user_id, dokter_id } = req.query;
    const params = [];
    let where = '';

    if (status) {
      where += ' WHERE ss.status = ?';
      params.push(status);
    }

    if (user_id) {
      where += where ? ' AND ss.user_id = ?' : ' WHERE ss.user_id = ?';
      params.push(user_id);
    }

    if (dokter_id) {
      where += where ? ' AND rm.dokter_id = ?' : ' WHERE rm.dokter_id = ?';
      params.push(dokter_id);
    }

    const [rows] = await db.query(
      `SELECT ss.*,
              u.name AS nama_pasien,
              mp.nim,
              mp.fakultas,
              mp.jurusan,
              rm.diagnosa,
              rm.keluhan,
              rm.tindakan,
              rm.dokter_id,
              d.nama AS nama_dokter,
              v.name AS nama_verifikator,
              v.signature AS signature_verifikator
       FROM surat_sakit ss
       JOIN users u ON u.id = ss.user_id
       LEFT JOIN mahasiswa_profiles mp ON mp.user_id = ss.user_id
       LEFT JOIN rekam_medis rm ON rm.id = ss.rekam_medis_id
       LEFT JOIN dokter d ON d.id = rm.dokter_id
       LEFT JOIN users v ON v.id = ss.verified_by
       ${where}
       ORDER BY ss.created_at DESC`,
      params
    );

    return res.json({ success: true, data: rows });
  } catch (error) {
    console.error('[web/surat-sakit] getAll error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil surat sakit' });
  }
}

async function getById(req, res) {
  try {
    const surat = await getSuratDetail(req.params.id);
    if (!surat) {
      return res.status(404).json({ success: false, message: 'Surat sakit tidak ditemukan' });
    }

    return res.json({ success: true, data: surat });
  } catch (error) {
    console.error('[web/surat-sakit] getById error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil surat sakit' });
  }
}

async function create(req, res) {
  try {
    const { user_id, rekam_medis_id, tanggal_mulai, tanggal_selesai, keterangan } = req.body;

    if (!user_id || !tanggal_mulai || !tanggal_selesai) {
      return res.status(400).json({
        success: false,
        message: 'user_id, tanggal_mulai, dan tanggal_selesai wajib diisi',
      });
    }

    const [[user]] = await db.query(
      `SELECT id FROM users WHERE id = ? AND role = 'mahasiswa' LIMIT 1`,
      [user_id]
    );
    if (!user) {
      return res.status(404).json({ success: false, message: 'Pasien mahasiswa tidak ditemukan' });
    }

    if (rekam_medis_id) {
      const [[rekamMedis]] = await db.query(
        'SELECT id FROM rekam_medis WHERE id = ? AND user_id = ? LIMIT 1',
        [rekam_medis_id, user_id]
      );
      if (!rekamMedis) {
        return res.status(404).json({ success: false, message: 'Rekam medis pasien tidak ditemukan' });
      }
    }

    const id = makeId();
    await db.query(
      `INSERT INTO surat_sakit
       (id, user_id, rekam_medis_id, tanggal_mulai, tanggal_selesai, keterangan, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        user_id,
        rekam_medis_id || null,
        tanggal_mulai,
        tanggal_selesai,
        keterangan || null,
        STATUS_WAITING_DOCTOR,
      ]
    );

    const surat = await getSuratDetail(id);
    return res.status(201).json({
      success: true,
      message: 'Surat sakit berhasil dibuat dan menunggu approval dokter',
      data: surat,
    });
  } catch (error) {
    console.error('[web/surat-sakit] create error:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal membuat surat sakit',
      detail: error.message,
    });
  }
}

async function verifikasi(req, res) {
  const allowedRoles = ['admin', 'akademik', 'dokter'];
  if (!allowedRoles.includes(req.user?.role)) {
    return res.status(403).json({
      success: false,
      message: 'Akses ditolak — hanya admin, akademik, atau dokter yang dapat melakukan verifikasi',
    });
  }

  const { status } = req.body;
  if (status === STATUS_REJECTED) {
    return tolak(req, res);
  }

  if (req.user?.role === 'dokter') {
    return approvalDokter(req, res);
  }

  return res.status(400).json({
    success: false,
    message: 'Surat sakit harus menunggu approval dokter sebelum disubmit ke blockchain',
  });
}

async function approvalDokter(req, res) {
  const { status } = req.body;
  if (status === STATUS_REJECTED) {
    return tolak(req, res);
  }

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const surat = await getSuratDetail(req.params.id);
    if (!surat) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Surat sakit tidak ditemukan' });
    }

    if (surat.status === STATUS_REJECTED) {
      await connection.rollback();
      return res.status(400).json({ success: false, message: 'Surat sudah ditolak' });
    }

    if (
      ![STATUS_WAITING_DOCTOR, 'pending', STATUS_VERIFIED].includes(surat.status)
    ) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: `Status surat tidak bisa di-approve dokter: ${surat.status}`,
      });
    }

    let documentHash = surat.hash_blockchain;
    let blockchainData = null;

    if (!documentHash) {
      const fabricResult = await submitSuratToFabric(surat, 'klinik');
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
        const fabricResult = await submitSuratToFabric(surat, 'klinik');
        documentHash = fabricResult.documentHash;
        blockchainData = fabricResult.result.data;
      }
    }

    await connection.query(
      `UPDATE surat_sakit
       SET status = ?,
           hash_blockchain = ?,
           verified_at = NOW(),
           verified_by = ?,
           updated_at = NOW()
       WHERE id = ?`,
      [STATUS_VERIFIED, documentHash, req.user.id, req.params.id]
    );

    await setOptionalBlockchainColumns(connection, req.params.id, {
      blockchain_status: 'issued',
      blockchain_error: null,
    });

    await connection.commit();

    return res.json({
      success: true,
      message: 'Surat sakit berhasil di-approve dokter dan disimpan ke blockchain',
      data: {
        id: req.params.id,
        hash_blockchain: documentHash,
        blockchain: blockchainData,
      },
    });
  } catch (error) {
    await connection.rollback();
    await markBlockchainFailedIfStillPending(connection, req.params.id, error).catch(() => {});
    console.error('[web/surat-sakit] approvalDokter error:', error);
    return res.status(502).json({
      success: false,
      message: 'Gagal approval dokter atau submit ke blockchain',
      detail: error.message,
    });
  } finally {
    connection.release();
  }
}

async function tolak(req, res) {
  try {
    const [result] = await db.query(
      `UPDATE surat_sakit
       SET status = ?,
           verified_at = NOW(),
           verified_by = ?,
           updated_at = NOW()
       WHERE id = ?`,
      [STATUS_REJECTED, req.user.id, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Surat sakit tidak ditemukan' });
    }

    return res.json({ success: true, message: 'Surat sakit berhasil ditolak' });
  } catch (error) {
    console.error('[web/surat-sakit] tolak error:', error);
    return res.status(500).json({ success: false, message: 'Gagal menolak surat sakit' });
  }
}

async function cabut(req, res) {
  const connection = await db.getConnection();

  try {
    const { reason } = req.body;
    if (!reason) {
      return res.status(400).json({ success: false, message: 'reason/alasan pencabutan wajib diisi' });
    }

    const surat = await getSuratDetail(req.params.id);
    if (!surat) {
      return res.status(404).json({ success: false, message: 'Surat sakit tidak ditemukan' });
    }

    if (!surat.hash_blockchain) {
      return res.status(400).json({
        success: false,
        message: 'Surat belum memiliki hash blockchain',
      });
    }

    const fabricResult = await fabricService.revokeSurat(surat.id, reason);
    const statusAllowsDicabut = await enumAllows(db, 'surat_sakit', 'status', 'dicabut');

    await connection.beginTransaction();
    if (statusAllowsDicabut) {
      await connection.query(
        `UPDATE surat_sakit SET status = 'dicabut', updated_at = NOW() WHERE id = ?`,
        [req.params.id]
      );
    } else {
      await connection.query(
        `UPDATE surat_sakit SET updated_at = NOW() WHERE id = ?`,
        [req.params.id]
      );
    }

    await setOptionalBlockchainColumns(connection, req.params.id, {
      blockchain_status: 'revoked',
      revoked_reason: reason,
      revoked_at: new Date(),
    });

    await connection.commit();

    return res.json({
      success: true,
      message: statusAllowsDicabut
        ? 'Surat sakit berhasil dicabut'
        : 'Surat dicabut di blockchain. Schema lokal tidak memiliki status dicabut, jadi status lokal tidak diubah.',
      data: fabricResult.data,
    });
  } catch (error) {
    await connection.rollback();
    console.error('[web/surat-sakit] cabut error:', error);
    return res.status(502).json({
      success: false,
      message: 'Gagal mencabut surat di blockchain',
      detail: error.message,
    });
  } finally {
    connection.release();
  }
}

async function getBlockchainStatus(req, res) {
  try {
    const surat = await getSuratDetail(req.params.id);
    if (!surat) {
      return res.status(404).json({ success: false, message: 'Surat sakit tidak ditemukan' });
    }

    if (!surat.hash_blockchain) {
      return res.json({
        success: true,
        data: {
          registered: false,
          message: 'Surat belum terdaftar di blockchain',
        },
      });
    }

    const fabricOrg = fabricService.getReadOrgForUser(req.user);
    const verifyResult = await fabricService.verifySuratFromBlockchain(
      surat.id,
      surat.hash_blockchain,
      fabricOrg
    );
    const history = await fabricService.getSuratHistory(surat.id, fabricOrg).catch(() => null);

    return res.json({
      success: true,
      data: {
        registered: true,
        fabric_org: fabricOrg,
        hash_blockchain: surat.hash_blockchain,
        verify: verifyResult,
        history,
      },
    });
  } catch (error) {
    console.error('[web/surat-sakit] getBlockchainStatus error:', error);
    return res.status(502).json({
      success: false,
      message: 'Gagal mengambil status blockchain',
      detail: error.message,
    });
  }
}

async function getQRCode(req, res) {
  try {
    const surat = await getSuratDetail(req.params.id);
    if (!surat) {
      return res.status(404).json({ success: false, message: 'Surat sakit tidak ditemukan' });
    }

    if (!surat.hash_blockchain) {
      return res.status(400).json({ success: false, message: 'Surat belum terdaftar di blockchain' });
    }

    const verifyUrl = `${getPublicWebBaseUrl()}/verify/${surat.id}?tipe=mahasiswa`;
    const payload = {
      suratId: surat.id,
      hash: surat.hash_blockchain,
      tipe: 'mahasiswa',
      verifyUrl,
    };
    const qrcode = await QRCode.toDataURL(verifyUrl, { width: 300, margin: 2 });

    return res.json({ success: true, data: { qrcode, payload } });
  } catch (error) {
    console.error('[web/surat-sakit] getQRCode error:', error);
    return res.status(500).json({ success: false, message: 'Gagal membuat QR Code' });
  }
}

async function remove(req, res) {
  try {
    const [result] = await db.query('DELETE FROM surat_sakit WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Surat sakit tidak ditemukan' });
    }
    return res.json({ success: true, message: 'Surat sakit berhasil dihapus' });
  } catch (error) {
    console.error('[web/surat-sakit] remove error:', error);
    return res.status(500).json({ success: false, message: 'Gagal menghapus surat sakit' });
  }
}

module.exports = {
  cabut,
  create,
  createSuratSakit: create,
  deleteSuratSakit: remove,
  getAll,
  getAllSuratSakit: getAll,
  getBlockchainStatus,
  getById,
  getQRCode,
  getSuratSakitById: getById,
  approvalDokter,
  remove,
  tolak,
  verifikasi,
  verifikasiSuratSakit: verifikasi,
};
