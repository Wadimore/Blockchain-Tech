const fs = require('fs');
const path = require('path');
const db = require('../../config/database');
const { publicUser } = require('../../utils/dbHelpers');

function photoUrl(filename) {
  if (!filename) return null;
  return `${process.env.BASE_URL || `http://localhost:${process.env.PORT || 3001}`}/uploads/${filename}`;
}

async function loadProfile(userId) {
  const [[user]] = await db.query(
    `SELECT u.*, mp.nim, mp.fakultas, mp.jurusan, mp.angkatan, mp.semester,
            mp.tanggal_lahir, mp.jenis_kelamin, mp.alamat, mp.riwayat, mp.status_aktif
     FROM users u
     LEFT JOIN mahasiswa_profiles mp ON mp.user_id = u.id
     WHERE u.id = ? AND u.role = 'mahasiswa'
     LIMIT 1`,
    [userId]
  );

  if (!user) return null;
  return {
    ...publicUser(user, user),
    photoUrl: photoUrl(user.photo),
  };
}

async function getMe(req, res) {
  try {
    const profile = await loadProfile(req.user.id);
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profil tidak ditemukan' });
    }
    return res.json({ success: true, data: profile });
  } catch (error) {
    console.error('[mobile/profil] getMe error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server' });
  }
}

async function update(req, res) {
  const connection = await db.getConnection();

  try {
    const {
      name,
      nama,
      phone,
      telepon,
      fakultas,
      jurusan,
      angkatan,
      semester,
      tanggal_lahir,
      jenis_kelamin,
      alamat,
      riwayat,
    } = req.body;

    await connection.beginTransaction();

    await connection.query(
      `UPDATE users
       SET name = COALESCE(?, name),
           phone = COALESCE(?, phone)
       WHERE id = ?`,
      [name || nama, phone || telepon, req.user.id]
    );

    await connection.query(
      `UPDATE mahasiswa_profiles
       SET fakultas = COALESCE(?, fakultas),
           jurusan = COALESCE(?, jurusan),
           angkatan = COALESCE(?, angkatan),
           semester = COALESCE(?, semester),
           tanggal_lahir = COALESCE(?, tanggal_lahir),
           jenis_kelamin = COALESCE(?, jenis_kelamin),
           alamat = COALESCE(?, alamat),
           riwayat = COALESCE(?, riwayat)
       WHERE user_id = ?`,
      [fakultas, jurusan, angkatan, semester, tanggal_lahir, jenis_kelamin, alamat, riwayat, req.user.id]
    );

    await connection.commit();

    const profile = await loadProfile(req.user.id);
    return res.json({
      success: true,
      message: 'Profil berhasil diperbarui',
      data: profile,
    });
  } catch (error) {
    await connection.rollback();
    console.error('[mobile/profil] update error:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal memperbarui profil',
      detail: error.message,
    });
  } finally {
    connection.release();
  }
}

async function updatePhoto(req, res) {
  try {
    let filename = null;
    if (req.file) {
      filename = req.file.filename;
    } else if (req.body.photo) {
      filename = req.body.photo;
    }

    if (!filename) {
      return res.status(400).json({ success: false, message: 'File atau nama photo wajib diisi' });
    }

    const [[user]] = await db.query('SELECT photo FROM users WHERE id = ?', [req.user.id]);
    if (req.file && user?.photo) {
      const oldPath = path.join(__dirname, '../../uploads', user.photo);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }

    await db.query('UPDATE users SET photo = ? WHERE id = ?', [filename, req.user.id]);
    return res.json({
      success: true,
      message: 'Foto profil berhasil diperbarui',
      data: { photo: filename, photoUrl: photoUrl(filename) },
    });
  } catch (error) {
    console.error('[mobile/profil] updatePhoto error:', error);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui foto' });
  }
}

async function getDashboardStats(req, res) {
  try {
    const id = req.user.id;
    const [[rekam]] = await db.query('SELECT COUNT(*) AS total_rekam_medis FROM rekam_medis WHERE user_id = ?', [id]);
    const [[surat]] = await db.query('SELECT COUNT(*) AS total_sks FROM surat_sakit WHERE user_id = ?', [id]);
    const [[terverifikasi]] = await db.query(
      `SELECT COUNT(*) AS sks_terverifikasi FROM surat_sakit WHERE user_id = ? AND status = 'terverifikasi'`,
      [id]
    );
    const [[pending]] = await db.query(
      `SELECT COUNT(*) AS sks_pending
       FROM surat_sakit
       WHERE user_id = ? AND status IN ('pending', 'menunggu_approval_dokter')`,
      [id]
    );
    const [[notif]] = await db.query(
      `SELECT COUNT(*) AS notifikasi_belum_dibaca FROM notifikasi WHERE user_id = ? AND dibaca = 0`,
      [id]
    );
    const [[reservasi]] = await db.query(
      `SELECT COUNT(*) AS reservasi_aktif FROM reservasi WHERE user_id = ? AND status IN ('aktif', 'disetujui')`,
      [id]
    );
    const [lastVisit] = await db.query(
      'SELECT tanggal FROM rekam_medis WHERE user_id = ? ORDER BY tanggal DESC LIMIT 1',
      [id]
    );

    return res.json({
      success: true,
      data: {
        total_rekam_medis: rekam.total_rekam_medis,
        total_sks: surat.total_sks,
        sks_terverifikasi: terverifikasi.sks_terverifikasi,
        sks_pending: pending.sks_pending,
        notifikasi_belum_dibaca: notif.notifikasi_belum_dibaca,
        reservasi_aktif: reservasi.reservasi_aktif,
        kunjungan_terakhir: lastVisit[0]?.tanggal || null,
      },
    });
  } catch (error) {
    console.error('[mobile/profil] getDashboardStats error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server' });
  }
}

async function savePushToken(req, res) {
  try {
    const { token, push_token } = req.body;
    const value = push_token || token;

    if (!value) {
      return res.status(400).json({ success: false, message: 'Token tidak boleh kosong' });
    }

    await db.query('UPDATE users SET push_token = ? WHERE id = ?', [value, req.user.id]);
    return res.json({ success: true, message: 'Push token tersimpan' });
  } catch (error) {
    console.error('[mobile/profil] savePushToken error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server' });
  }
}

module.exports = {
  getDashboardStats,
  getMe,
  getProfil: getMe,
  savePushToken,
  update,
  updatePhoto,
};
