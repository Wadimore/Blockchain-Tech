const db = require('../../config/database');

function mapPasien(row) {
  return {
    id: row.id,
    nama: row.nama,
    nim: row.nim,
    alamat: row.alamat,
    fakultas: row.fakultas,
    jurusan: row.jurusan,
    telp: row.telp,
    email: row.email,
    riwayat: row.riwayat,
    status_aktif: row.status_aktif,
    statusAktif: row.status_aktif,
    created_at: row.created_at,
  };
}

async function getAll(req, res) {
  try {
    const [rows] = await db.query(
      `SELECT * FROM pasien
       WHERE nim IS NULL OR nim = ''
       ORDER BY created_at DESC`
    );
    return res.json({ success: true, data: rows.map(mapPasien) });
  } catch (error) {
    console.error('[web/pasien-umum] getAll error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil data pasien umum' });
  }
}

async function getById(req, res) {
  try {
    const [[pasien]] = await db.query(
      `SELECT * FROM pasien WHERE id = ? AND (nim IS NULL OR nim = '')`,
      [req.params.id]
    );
    if (!pasien) {
      return res.status(404).json({ success: false, message: 'Pasien umum tidak ditemukan' });
    }

    const [jadwal] = await db.query(
      'SELECT * FROM jadwal WHERE pasien_id = ? ORDER BY created_at DESC',
      [req.params.id]
    );

    return res.json({ success: true, data: { ...mapPasien(pasien), jadwal } });
  } catch (error) {
    console.error('[web/pasien-umum] getById error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil pasien umum' });
  }
}

async function create(req, res) {
  try {
    const { nama, nim, alamat, fakultas, jurusan, telp, email, riwayat, status_aktif } = req.body;

    if (!nama) {
      return res.status(400).json({ success: false, message: 'Nama wajib diisi' });
    }

    if (nim) {
      const [[existing]] = await db.query('SELECT id FROM pasien WHERE nim = ? LIMIT 1', [nim]);
      if (existing) {
        return res.status(409).json({ success: false, message: 'NIM sudah terdaftar' });
      }
    }

    const [result] = await db.query(
      `INSERT INTO pasien (nama, nim, alamat, fakultas, jurusan, telp, email, riwayat, status_aktif)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        nama,
        nim || null,
        alamat || null,
        fakultas || null,
        jurusan || null,
        telp || null,
        email || null,
        riwayat || '-',
        status_aktif || '-',
      ]
    );

    const [[created]] = await db.query('SELECT * FROM pasien WHERE id = ?', [result.insertId]);
    return res.status(201).json({
      success: true,
      message: 'Pasien umum berhasil dibuat',
      data: mapPasien(created),
    });
  } catch (error) {
    console.error('[web/pasien-umum] create error:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal membuat pasien umum',
      detail: error.message,
    });
  }
}

async function update(req, res) {
  try {
    const { nama, nim, alamat, fakultas, jurusan, telp, email, riwayat, status_aktif } = req.body;
    const [[existing]] = await db.query('SELECT id FROM pasien WHERE id = ?', [req.params.id]);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Pasien umum tidak ditemukan' });
    }

    if (nim) {
      const [[duplicate]] = await db.query(
        'SELECT id FROM pasien WHERE nim = ? AND id != ? LIMIT 1',
        [nim, req.params.id]
      );
      if (duplicate) {
        return res.status(409).json({ success: false, message: 'NIM sudah digunakan pasien lain' });
      }
    }

    await db.query(
      `UPDATE pasien
       SET nama = COALESCE(?, nama),
           nim = COALESCE(?, nim),
           alamat = COALESCE(?, alamat),
           fakultas = COALESCE(?, fakultas),
           jurusan = COALESCE(?, jurusan),
           telp = COALESCE(?, telp),
           email = COALESCE(?, email),
           riwayat = COALESCE(?, riwayat),
           status_aktif = COALESCE(?, status_aktif)
       WHERE id = ?`,
      [nama, nim, alamat, fakultas, jurusan, telp, email, riwayat, status_aktif, req.params.id]
    );

    const [[updated]] = await db.query('SELECT * FROM pasien WHERE id = ?', [req.params.id]);
    return res.json({
      success: true,
      message: 'Pasien umum berhasil diperbarui',
      data: mapPasien(updated),
    });
  } catch (error) {
    console.error('[web/pasien-umum] update error:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal memperbarui pasien umum',
      detail: error.message,
    });
  }
}

async function remove(req, res) {
  try {
    const [result] = await db.query('DELETE FROM pasien WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Pasien umum tidak ditemukan' });
    }

    return res.json({ success: true, message: 'Pasien umum berhasil dihapus' });
  } catch (error) {
    console.error('[web/pasien-umum] remove error:', error);
    return res.status(500).json({ success: false, message: 'Gagal menghapus pasien umum' });
  }
}

module.exports = {
  create,
  createPasienUmum: create,
  deletePasienUmum: remove,
  getAll,
  getAllPasienUmum: getAll,
  getById,
  getPasienUmumById: getById,
  remove,
  update,
};
