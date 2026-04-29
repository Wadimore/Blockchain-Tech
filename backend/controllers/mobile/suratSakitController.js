const QRCode = require('qrcode');
const db = require('../../config/database');
const fabricService = require('../../services/fabricService');
const { verifyHash } = require('../../services/hashService');
const { isPastEndOfDate } = require('../../utils/dbHelpers');

function getPublicWebBaseUrl() {
  const explicitUrl = process.env.PUBLIC_WEB_URL || process.env.FRONTEND_URL || process.env.WEB_BASE_URL;
  if (explicitUrl) return explicitUrl.replace(/\/$/, '');

  const apiBaseUrl = process.env.BASE_URL || process.env.API_BASE_URL || '';
  return apiBaseUrl
    .replace(/\/$/, '')
    .replace(/:3001$/, ':3002')
    .replace(/:8000$/, ':3002');
}

async function getSuratForUser(id, userId = null) {
  const params = [id];
  let whereUser = '';

  if (userId) {
    whereUser = 'AND ss.user_id = ?';
    params.push(userId);
  }

  const [[surat]] = await db.query(
    `SELECT ss.*,
            rm.tanggal AS tanggal_periksa,
            rm.diagnosa,
            rm.keluhan,
            rm.tindakan,
            rm.catatan,
            d.nama AS nama_dokter,
            d.spesialis,
            u.name AS nama_pasien,
            mp.nim,
            mp.fakultas,
            mp.jurusan
     FROM surat_sakit ss
     LEFT JOIN rekam_medis rm ON rm.id = ss.rekam_medis_id
     LEFT JOIN dokter d ON d.id = rm.dokter_id
     JOIN users u ON u.id = ss.user_id
     LEFT JOIN mahasiswa_profiles mp ON mp.user_id = ss.user_id
     WHERE ss.id = ? ${whereUser}
     LIMIT 1`,
    params
  );

  return surat || null;
}

function scopedUserId(req) {
  const role = req.user?.role;
  if (['admin', 'akademik', 'dokter'].includes(role)) {
    return null;
  }
  return req.user?.id || null;
}

async function getAll(req, res) {
  try {
    const [rows] = await db.query(
      `SELECT ss.*,
              rm.diagnosa,
              rm.keluhan,
              d.nama AS nama_dokter
       FROM surat_sakit ss
       LEFT JOIN rekam_medis rm ON rm.id = ss.rekam_medis_id
       LEFT JOIN dokter d ON d.id = rm.dokter_id
       WHERE ss.user_id = ?
       ORDER BY ss.created_at DESC`,
      [req.user.id]
    );

    return res.json({ success: true, data: rows });
  } catch (error) {
    console.error('[mobile/surat-sakit] getAll error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server' });
  }
}

async function getById(req, res) {
  try {
    const surat = await getSuratForUser(req.params.id, scopedUserId(req));
    if (!surat) {
      return res.status(404).json({ success: false, message: 'Surat sakit tidak ditemukan' });
    }

    let blockchain = null;
    if (surat.hash_blockchain) {
      try {
        const fabricOrg = fabricService.getReadOrgForUser(req.user);
        blockchain = await fabricService.verifySuratFromBlockchain(
          surat.id,
          surat.hash_blockchain,
          fabricOrg
        );
      } catch (error) {
        blockchain = { available: false, error: error.message };
      }
    }

    return res.json({ success: true, data: { ...surat, blockchain } });
  } catch (error) {
    console.error('[mobile/surat-sakit] getById error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server' });
  }
}

async function verify(req, res) {
  try {
    const surat = await getSuratForUser(req.params.id, req.user?.id || null);
    if (!surat) {
      return res.status(404).json({ success: false, verified: false, message: 'Surat sakit tidak ditemukan' });
    }

    if (!surat.hash_blockchain) {
      return res.json({
        success: true,
        verified: false,
        status: 'NOT_REGISTERED',
        message: 'Surat belum terdaftar di blockchain',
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
    console.error('[mobile/surat-sakit] verify error:', error);
    return res.status(502).json({
      success: false,
      verified: false,
      message: 'Gagal verifikasi blockchain',
      detail: error.message,
    });
  }
}

async function getQRCode(req, res) {
  try {
    const surat = await getSuratForUser(req.params.id, scopedUserId(req));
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
    console.error('[mobile/surat-sakit] getQRCode error:', error);
    return res.status(500).json({ success: false, message: 'Gagal membuat QR Code' });
  }
}

async function getBlockchainHistory(req, res) {
  try {
    const surat = await getSuratForUser(req.params.id, scopedUserId(req));
    if (!surat) {
      return res.status(404).json({ success: false, message: 'Surat sakit tidak ditemukan' });
    }

    if (!surat.hash_blockchain) {
      return res.json({ success: true, message: 'Surat belum terdaftar di blockchain', data: [] });
    }

    const fabricOrg = fabricService.getReadOrgForUser(req.user);
    const history = await fabricService.getSuratHistory(surat.id, fabricOrg);
    return res.json({ success: true, data: history });
  } catch (error) {
    console.error('[mobile/surat-sakit] getBlockchainHistory error:', error);
    return res.status(502).json({
      success: false,
      message: 'Gagal mengambil history blockchain',
      detail: error.message,
    });
  }
}

module.exports = {
  getAll,
  getBlockchainHistory,
  getById,
  getQRCode,
  verify,
  verifySuratSakit: verify,
};
