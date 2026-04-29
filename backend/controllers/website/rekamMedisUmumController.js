const db = require('../../config/database');
const { makeId } = require('../../utils/dbHelpers');

async function getAll(req, res) {
  try {
    const [rows] = await db.query(
      `SELECT rmu.*,
              pu.nama AS nama_pasien,
              pu.alamat,
              pu.telp,
              pu.email,
              d.nama AS nama_dokter
       FROM rekam_medis_umum rmu
       JOIN pasien pu ON pu.id = rmu.pasien_umum_id
       LEFT JOIN dokter d ON d.id = rmu.dokter_id
       ORDER BY rmu.created_at DESC`
    );

    return res.json({ success: true, data: rows });
  } catch (error) {
    console.error('[web/rekam-medis-umum] getAll error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil rekam medis umum' });
  }
}

async function getById(req, res) {
  try {
    const [[pasien]] = await db.query(
      'SELECT * FROM pasien WHERE id = ? LIMIT 1',
      [req.params.id]
    );
    if (!pasien) {
      return res.status(404).json({ success: false, message: 'Pasien umum tidak ditemukan' });
    }

    const [rekamMedis] = await db.query(
      `SELECT rmu.*, d.nama AS nama_dokter
       FROM rekam_medis_umum rmu
       LEFT JOIN dokter d ON d.id = rmu.dokter_id
       WHERE rmu.pasien_umum_id = ?
       ORDER BY rmu.tanggal DESC`,
      [req.params.id]
    );

    return res.json({ success: true, data: { ...pasien, rekam_medis: rekamMedis } });
  } catch (error) {
    console.error('[web/rekam-medis-umum] getById error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil rekam medis umum' });
  }
}

async function create(req, res) {
  try {
    const {
      pasien_umum_id,
      pasien_id,
      dokter_id,
      tanggal,
      diagnosa,
      keluhan,
      tindakan,
      catatan,
    } = req.body;
    const targetPasienId = pasien_umum_id || pasien_id;

    if (!targetPasienId || !tanggal || !diagnosa) {
      return res.status(400).json({
        success: false,
        message: 'pasien_umum_id, tanggal, dan diagnosa wajib diisi',
      });
    }

    const [[pasien]] = await db.query(
      'SELECT id FROM pasien WHERE id = ? LIMIT 1',
      [targetPasienId]
    );
    if (!pasien) {
      return res.status(404).json({ success: false, message: 'Pasien umum tidak ditemukan' });
    }

    if (dokter_id) {
      const [[dokter]] = await db.query('SELECT id FROM dokter WHERE id = ? LIMIT 1', [dokter_id]);
      if (!dokter) {
        return res.status(422).json({ success: false, message: 'dokter_id tidak valid' });
      }
    }

    const id = makeId();
    await db.query(
      `INSERT INTO rekam_medis_umum
         (id, pasien_umum_id, dokter_id, tanggal, diagnosa, keluhan, tindakan, catatan)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, targetPasienId, dokter_id || null, tanggal, diagnosa,
       keluhan || null, tindakan || null, catatan || null]
    );

    return res.status(201).json({ success: true, data: { id } });
  } catch (error) {
    console.error('[web/rekam-medis-umum] create error:', error);
    return res.status(500).json({ success: false, message: 'Gagal menyimpan rekam medis umum' });
  }
}

async function update(req, res) {
  try {
    const { dokter_id, tanggal, diagnosa, keluhan, tindakan, catatan } = req.body;

    const [result] = await db.query(
      `UPDATE rekam_medis_umum
       SET dokter_id = ?, tanggal = ?, diagnosa = ?,
           keluhan = ?, tindakan = ?, catatan = ?
       WHERE id = ?`,
      [dokter_id || null, tanggal, diagnosa,
       keluhan || null, tindakan || null, catatan || null,
       req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Rekam medis umum tidak ditemukan' });
    }

    return res.json({ success: true });
  } catch (error) {
    console.error('[web/rekam-medis-umum] update error:', error);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui rekam medis umum' });
  }
}

async function remove(req, res) {
  try {
    const [result] = await db.query(
      'DELETE FROM rekam_medis_umum WHERE id = ?',
      [req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Rekam medis umum tidak ditemukan' });
    }

    return res.json({ success: true });
  } catch (error) {
    console.error('[web/rekam-medis-umum] remove error:', error);
    return res.status(500).json({ success: false, message: 'Gagal menghapus rekam medis umum' });
  }
}

module.exports = { getAll, getById, create, update, remove };
