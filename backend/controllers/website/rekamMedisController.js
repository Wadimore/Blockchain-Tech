const db = require('../../config/database');
const { makeId } = require('../../utils/dbHelpers');

async function resolveDokterFromReservasi(userId, tanggal, fallbackDokterId) {
  const [[reservasi]] = await db.query(
    `SELECT dokter_id
     FROM reservasi
     WHERE user_id = ?
       AND dokter_id IS NOT NULL
       AND status IN ('aktif', 'disetujui', 'selesai')
     ORDER BY
       CASE WHEN tanggal = ? THEN 0 ELSE 1 END,
       ABS(DATEDIFF(tanggal, ?)) ASC,
       created_at DESC
     LIMIT 1`,
    [userId, tanggal, tanggal]
  );

  return reservasi?.dokter_id || fallbackDokterId || null;
}

async function getAll(req, res) {
  try {
    const { user_id, dokter_id } = req.query;
    const params = [];
    let where = '';

    if (user_id) {
      where += ' WHERE rm.user_id = ?';
      params.push(user_id);
    }

    if (dokter_id) {
      where += where ? ' AND rm.dokter_id = ?' : ' WHERE rm.dokter_id = ?';
      params.push(dokter_id);
    }

    const [rows] = await db.query(
      `SELECT rm.*,
              u.name AS nama_pasien,
              u.email AS email_pasien,
              mp.nim,
              mp.fakultas,
              mp.jurusan,
              mp.alamat,
              d.nama AS nama_dokter
       FROM rekam_medis rm
       JOIN users u ON u.id = rm.user_id
       LEFT JOIN mahasiswa_profiles mp ON mp.user_id = rm.user_id
       LEFT JOIN dokter d ON d.id = rm.dokter_id
       ${where}
       ORDER BY rm.tanggal DESC, rm.created_at DESC`,
      params
    );

    return res.json({ success: true, data: rows });
  } catch (error) {
    console.error('[web/rekam-medis] getAll error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil rekam medis' });
  }
}

async function getById(req, res) {
  try {
    const [[row]] = await db.query(
      `SELECT rm.*,
              u.name AS nama_pasien,
              u.email AS email_pasien,
              mp.nim,
              mp.fakultas,
              mp.jurusan,
              mp.alamat,
              d.nama AS nama_dokter
       FROM rekam_medis rm
       JOIN users u ON u.id = rm.user_id
       LEFT JOIN mahasiswa_profiles mp ON mp.user_id = rm.user_id
       LEFT JOIN dokter d ON d.id = rm.dokter_id
       WHERE rm.id = ?`,
      [req.params.id]
    );

    if (!row) {
      return res.status(404).json({ success: false, message: 'Rekam medis tidak ditemukan' });
    }

    return res.json({ success: true, data: row });
  } catch (error) {
    console.error('[web/rekam-medis] getById error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil rekam medis' });
  }
}

async function create(req, res) {
  try {
    const { user_id, dokter_id, tanggal, diagnosa, keluhan, tindakan, catatan } = req.body;

    if (!user_id || !tanggal || !diagnosa) {
      return res.status(400).json({
        success: false,
        message: 'user_id, tanggal, dan diagnosa wajib diisi',
      });
    }

    const [[patient]] = await db.query(
      `SELECT id FROM users WHERE id = ? AND role = 'mahasiswa' LIMIT 1`,
      [user_id]
    );
    if (!patient) {
      return res.status(404).json({ success: false, message: 'Pasien mahasiswa tidak ditemukan' });
    }

    const resolvedDokterId = await resolveDokterFromReservasi(user_id, tanggal, dokter_id);

    if (resolvedDokterId) {
      const [[dokter]] = await db.query(
        `SELECT id FROM dokter WHERE id = ? LIMIT 1`,
        [resolvedDokterId]
      );
      if (!dokter) {
        const [[dokterUser]] = await db.query(
          `SELECT id FROM users WHERE id = ? AND role = 'dokter' LIMIT 1`,
          [resolvedDokterId]
        );
        if (!dokterUser) {
          return res.status(400).json({ success: false, message: 'dokter_id tidak valid' });
        }
      }
    }

    const id = makeId();
    await db.query(
      `INSERT INTO rekam_medis (id, user_id, dokter_id, tanggal, diagnosa, keluhan, tindakan, catatan)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        user_id,
        resolvedDokterId,
        tanggal,
        diagnosa,
        keluhan || null,
        tindakan || null,
        catatan || null,
      ]
    );

    req.params.id = id;
    return getById(req, res);
  } catch (error) {
    console.error('[web/rekam-medis] create error:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal membuat rekam medis',
      detail: error.message,
    });
  }
}

async function update(req, res) {
  try {
    const { user_id, dokter_id, tanggal, diagnosa, keluhan, tindakan, catatan } = req.body;
    const [[existing]] = await db.query('SELECT id FROM rekam_medis WHERE id = ?', [req.params.id]);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Rekam medis tidak ditemukan' });
    }

    await db.query(
      `UPDATE rekam_medis
       SET user_id = COALESCE(?, user_id),
           dokter_id = COALESCE(?, dokter_id),
           tanggal = COALESCE(?, tanggal),
           diagnosa = COALESCE(?, diagnosa),
           keluhan = COALESCE(?, keluhan),
           tindakan = COALESCE(?, tindakan),
           catatan = COALESCE(?, catatan)
       WHERE id = ?`,
      [user_id, dokter_id, tanggal, diagnosa, keluhan, tindakan, catatan, req.params.id]
    );

    return getById(req, res);
  } catch (error) {
    console.error('[web/rekam-medis] update error:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal memperbarui rekam medis',
      detail: error.message,
    });
  }
}

async function remove(req, res) {
  try {
    const [result] = await db.query('DELETE FROM rekam_medis WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Rekam medis tidak ditemukan' });
    }
    return res.json({ success: true, message: 'Rekam medis berhasil dihapus' });
  } catch (error) {
    console.error('[web/rekam-medis] remove error:', error);
    return res.status(500).json({ success: false, message: 'Gagal menghapus rekam medis' });
  }
}

async function getDokterList(req, res) {
  try {
    const [rows] = await db.query(
      `SELECT id, nama AS name, spesialis, telepon FROM dokter ORDER BY nama ASC`
    );
    return res.json({ success: true, data: rows });
  } catch (error) {
    console.error('[web/rekam-medis] getDokterList error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil daftar dokter' });
  }
}

module.exports = {
  create,
  createRekamMedis: create,
  getAll,
  getAllRekamMedis: getAll,
  getById,
  getDokterList,
  remove,
  update,
};
