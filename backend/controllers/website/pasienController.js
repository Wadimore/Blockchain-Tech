const bcrypt = require('bcryptjs');
const db = require('../../config/database');
const { publicUser } = require('../../utils/dbHelpers');

async function findMahasiswaById(id) {
  const [rows] = await db.query(
    `SELECT u.id, u.name, u.username, u.email, u.phone, u.photo, u.role, u.is_verified, u.created_at,
            mp.nim, mp.fakultas, mp.jurusan, mp.angkatan, mp.semester,
            mp.tanggal_lahir, mp.jenis_kelamin, mp.alamat, mp.riwayat, mp.status_aktif
     FROM users u
     LEFT JOIN mahasiswa_profiles mp ON mp.user_id = u.id
     WHERE u.id = ? AND u.role = 'mahasiswa'
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function getAll(req, res) {
  try {
    const [rows] = await db.query(
      `SELECT u.id, u.name, u.username, u.email, u.phone, u.photo, u.role, u.is_verified, u.created_at,
              mp.nim, mp.fakultas, mp.jurusan, mp.angkatan, mp.semester,
              mp.tanggal_lahir, mp.jenis_kelamin, mp.alamat, mp.riwayat, mp.status_aktif,
              COUNT(DISTINCT rm.id) AS total_rekam_medis,
              COUNT(DISTINCT ss.id) AS total_surat_sakit
       FROM users u
       LEFT JOIN mahasiswa_profiles mp ON mp.user_id = u.id
       LEFT JOIN rekam_medis rm ON rm.user_id = u.id
       LEFT JOIN surat_sakit ss ON ss.user_id = u.id
       WHERE u.role = 'mahasiswa'
       GROUP BY u.id, mp.id
       ORDER BY u.created_at DESC`
    );

    return res.json({ success: true, data: rows });
  } catch (error) {
    console.error('[web/pasien] getAll error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil data pasien' });
  }
}

async function getById(req, res) {
  try {
    const pasien = await findMahasiswaById(req.params.id);
    if (!pasien) {
      return res.status(404).json({ success: false, message: 'Pasien tidak ditemukan' });
    }

    const [rekamMedis] = await db.query(
      `SELECT rm.*, d.nama AS nama_dokter
       FROM rekam_medis rm
       LEFT JOIN dokter d ON d.id = rm.dokter_id
       WHERE rm.user_id = ?
       ORDER BY rm.tanggal DESC`,
      [req.params.id]
    );

    const [suratSakit] = await db.query(
      `SELECT * FROM surat_sakit WHERE user_id = ? ORDER BY created_at DESC`,
      [req.params.id]
    );

    return res.json({
      success: true,
      data: {
        ...pasien,
        rekam_medis: rekamMedis,
        surat_sakit: suratSakit,
      },
    });
  } catch (error) {
    console.error('[web/pasien] getById error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil pasien' });
  }
}

async function create(req, res) {
  const connection = await db.getConnection();

  try {
    const {
      name,
      nama,
      username,
      email,
      phone,
      password,
      nim,
      fakultas,
      jurusan,
      angkatan,
      semester,
      tanggal_lahir,
      jenis_kelamin,
      alamat,
      riwayat,
      status_aktif,
    } = req.body;

    const displayName = name || nama;
    const loginUsername = username || nim;
    const loginPassword = password || nim || 'password123';

    if (!displayName || !loginUsername || !email || !nim) {
      return res.status(400).json({
        success: false,
        message: 'name/nama, username/NIM, email, dan nim wajib diisi',
      });
    }

    await connection.beginTransaction();

    const [existing] = await connection.query(
      `SELECT u.id
       FROM users u
       LEFT JOIN mahasiswa_profiles mp ON mp.user_id = u.id
       WHERE u.username = ? OR u.email = ? OR mp.nim = ?
       LIMIT 1`,
      [loginUsername, email, nim]
    );

    if (existing.length > 0) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message: 'Username, email, atau NIM sudah terdaftar',
      });
    }

    const hashed = await bcrypt.hash(loginPassword, 10);
    const [userResult] = await connection.query(
      `INSERT INTO users (name, username, email, phone, password, role, is_verified)
       VALUES (?, ?, ?, ?, ?, 'mahasiswa', 1)`,
      [displayName, loginUsername, email, phone || null, hashed]
    );

    await connection.query(
      `INSERT INTO mahasiswa_profiles
       (user_id, nim, fakultas, jurusan, angkatan, semester, tanggal_lahir, jenis_kelamin, alamat, riwayat, status_aktif)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userResult.insertId,
        nim,
        fakultas || null,
        jurusan || null,
        angkatan || null,
        semester || 1,
        tanggal_lahir || null,
        jenis_kelamin || null,
        alamat || null,
        riwayat || null,
        status_aktif === undefined ? 1 : status_aktif,
      ]
    );

    await connection.commit();

    const created = await findMahasiswaById(userResult.insertId);
    return res.status(201).json({
      success: true,
      message: 'Pasien mahasiswa berhasil dibuat',
      data: created,
    });
  } catch (error) {
    await connection.rollback();
    console.error('[web/pasien] create error:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal membuat pasien mahasiswa',
      detail: error.message,
    });
  } finally {
    connection.release();
  }
}

async function update(req, res) {
  const connection = await db.getConnection();

  try {
    const id = Number(req.params.id);
    const existing = await findMahasiswaById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Pasien tidak ditemukan' });
    }

    const {
      name,
      nama,
      username,
      email,
      phone,
      nim,
      fakultas,
      jurusan,
      angkatan,
      semester,
      tanggal_lahir,
      jenis_kelamin,
      alamat,
      riwayat,
      status_aktif,
      password,
    } = req.body;

    await connection.beginTransaction();

    if (username || email || nim) {
      const [duplicate] = await connection.query(
        `SELECT u.id
         FROM users u
         LEFT JOIN mahasiswa_profiles mp ON mp.user_id = u.id
         WHERE u.id != ? AND (u.username = ? OR u.email = ? OR mp.nim = ?)
         LIMIT 1`,
        [id, username || existing.username, email || existing.email, nim || existing.nim]
      );

      if (duplicate.length > 0) {
        await connection.rollback();
        return res.status(409).json({
          success: false,
          message: 'Username, email, atau NIM sudah digunakan user lain',
        });
      }
    }

    const userFields = [];
    const userValues = [];
    const setUser = (field, value) => {
      if (value !== undefined) {
        userFields.push(`${field} = ?`);
        userValues.push(value);
      }
    };

    setUser('name', name || nama);
    setUser('username', username);
    setUser('email', email);
    setUser('phone', phone);

    if (password) {
      userFields.push('password = ?');
      userValues.push(await bcrypt.hash(password, 10));
    }

    if (userFields.length) {
      userValues.push(id);
      await connection.query(`UPDATE users SET ${userFields.join(', ')} WHERE id = ?`, userValues);
    }

    await connection.query(
      `UPDATE mahasiswa_profiles
       SET nim = COALESCE(?, nim),
           fakultas = COALESCE(?, fakultas),
           jurusan = COALESCE(?, jurusan),
           angkatan = COALESCE(?, angkatan),
           semester = COALESCE(?, semester),
           tanggal_lahir = COALESCE(?, tanggal_lahir),
           jenis_kelamin = COALESCE(?, jenis_kelamin),
           alamat = COALESCE(?, alamat),
           riwayat = COALESCE(?, riwayat),
           status_aktif = COALESCE(?, status_aktif)
       WHERE user_id = ?`,
      [
        nim,
        fakultas,
        jurusan,
        angkatan,
        semester,
        tanggal_lahir,
        jenis_kelamin,
        alamat,
        riwayat,
        status_aktif,
        id,
      ]
    );

    await connection.commit();

    const updated = await findMahasiswaById(id);
    return res.json({
      success: true,
      message: 'Pasien mahasiswa berhasil diperbarui',
      data: publicUser(updated, updated),
    });
  } catch (error) {
    await connection.rollback();
    console.error('[web/pasien] update error:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal memperbarui pasien',
      detail: error.message,
    });
  } finally {
    connection.release();
  }
}

async function remove(req, res) {
  try {
    const [result] = await db.query(
      `DELETE FROM users WHERE id = ? AND role = 'mahasiswa'`,
      [req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Pasien tidak ditemukan' });
    }

    return res.json({ success: true, message: 'Pasien mahasiswa berhasil dihapus' });
  } catch (error) {
    console.error('[web/pasien] remove error:', error);
    return res.status(500).json({ success: false, message: 'Gagal menghapus pasien' });
  }
}

module.exports = {
  create,
  createPasien: create,
  deletePasien: remove,
  getAll,
  getAllPasien: getAll,
  getById,
  getPasienById: getById,
  remove,
  update,
};
