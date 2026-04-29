const db = require('../../config/database');

async function getAll(req, res) {
  try {
    const [rows] = await db.query(
      `SELECT rm.id,
              rm.tanggal,
              rm.diagnosa,
              rm.keluhan,
              rm.tindakan,
              rm.catatan,
              rm.created_at,
              d.nama AS nama_dokter,
              d.spesialis
       FROM rekam_medis rm
       LEFT JOIN dokter d ON d.id = rm.dokter_id
       WHERE rm.user_id = ?
       ORDER BY rm.tanggal DESC, rm.created_at DESC`,
      [req.user.id]
    );

    return res.json({ success: true, data: rows });
  } catch (error) {
    console.error('[mobile/rekam-medis] getAll error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server' });
  }
}

async function getById(req, res) {
  try {
    const [[row]] = await db.query(
      `SELECT rm.*,
              d.nama AS nama_dokter,
              d.spesialis
       FROM rekam_medis rm
       LEFT JOIN dokter d ON d.id = rm.dokter_id
       WHERE rm.id = ? AND rm.user_id = ?
       LIMIT 1`,
      [req.params.id, req.user.id]
    );

    if (!row) {
      return res.status(404).json({ success: false, message: 'Rekam medis tidak ditemukan' });
    }

    return res.json({ success: true, data: row });
  } catch (error) {
    console.error('[mobile/rekam-medis] getById error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server' });
  }
}

module.exports = { getAll, getById };
