const db = require('../../config/database');
const { makeId } = require('../../utils/dbHelpers');

async function loadProfile(userId) {
  const [[profile]] = await db.query(
    `SELECT u.name, u.email, mp.nim
     FROM users u
     LEFT JOIN mahasiswa_profiles mp ON mp.user_id = u.id
     WHERE u.id = ?
     LIMIT 1`,
    [userId]
  );
  return profile || {};
}

async function getAll(req, res) {
  try {
    const [rows] = await db.query(
      `SELECT r.*, COALESCE(r.catatan, r.tipe) AS jenis, d.nama AS nama_dokter
       FROM reservasi r
       LEFT JOIN dokter d ON d.id = r.dokter_id
       WHERE r.user_id = ?
       ORDER BY r.tanggal DESC, r.jam DESC`,
      [req.user.id]
    );

    return res.json({ success: true, data: rows });
  } catch (error) {
    console.error('[mobile/reservasi] getAll error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server' });
  }
}

async function getById(req, res) {
  try {
    const [[row]] = await db.query(
      `SELECT r.*, COALESCE(r.catatan, r.tipe) AS jenis, d.nama AS nama_dokter
       FROM reservasi r
       LEFT JOIN dokter d ON d.id = r.dokter_id
       WHERE r.id = ? AND r.user_id = ?
       LIMIT 1`,
      [req.params.id, req.user.id]
    );

    if (!row) {
      return res.status(404).json({ success: false, message: 'Reservasi tidak ditemukan' });
    }

    return res.json({ success: true, data: row });
  } catch (error) {
    console.error('[mobile/reservasi] getById error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server' });
  }
}

async function getDokterList(req, res) {
  try {
    const [rows] = await db.query(
      `SELECT id, nama AS name, spesialis, telepon
       FROM dokter
       ORDER BY nama ASC`
    );

    return res.json({ success: true, data: rows });
  } catch (error) {
    console.error('[mobile/reservasi] getDokterList error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil daftar dokter' });
  }
}

async function create(req, res) {
  const connection = await db.getConnection();

  try {
    const {
      tanggal,
      jam,
      keluhan,
      dokter_id,
      tipe,
      jenis,
      jenis_pemeriksaan,
      catatan,
      nama_pasien,
      email_pasien,
      nim_pasien,
    } = req.body;
    const allowedTipe = ['Pasien Lama', 'Pasien Baru'];
    const patientType = allowedTipe.includes(tipe) ? tipe : 'Pasien Lama';
    const jenisPemeriksaan = jenis_pemeriksaan || jenis || (!allowedTipe.includes(tipe) ? tipe : null) || catatan || null;

    if (!tanggal || !jam) {
      return res.status(400).json({ success: false, message: 'Tanggal dan jam wajib diisi' });
    }

    await connection.beginTransaction();

    if (dokter_id) {
      const [[dokter]] = await connection.query(
        'SELECT id FROM dokter WHERE id = ? LIMIT 1',
        [dokter_id]
      );

      if (!dokter) {
        await connection.rollback();
        return res.status(400).json({ success: false, message: 'Dokter tidak valid' });
      }
    }

    const [existing] = await connection.query(
      `SELECT id FROM reservasi
       WHERE user_id = ? AND tanggal = ? AND status IN ('aktif', 'disetujui')
       LIMIT 1`,
      [req.user.id, tanggal]
    );

    if (existing.length > 0) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message: 'Anda sudah memiliki reservasi aktif di tanggal ini',
      });
    }

    const [[countToday]] = await connection.query(
      'SELECT COUNT(*) AS total FROM reservasi WHERE tanggal = ?',
      [tanggal]
    );
    const nomorAntrian = (countToday?.total || 0) + 1;
    const profile = await loadProfile(req.user.id);
    const id = makeId();

    await connection.query(
      `INSERT INTO reservasi
       (id, user_id, nama_pasien, email_pasien, nim_pasien, tipe, nomor_antrian,
        tanggal, jam, keluhan, dokter_id, status, catatan)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'disetujui', ?)`,
      [
        id,
        req.user.id,
        nama_pasien || profile.name || null,
        email_pasien || profile.email || null,
        nim_pasien || profile.nim || null,
        patientType,
        nomorAntrian,
        tanggal,
        jam,
        keluhan || null,
        dokter_id || null,
        jenisPemeriksaan,
      ]
    );

    await connection.query(
      `INSERT INTO notifikasi (id, user_id, judul, pesan, tipe, sks_id)
       VALUES (?, ?, ?, ?, 'success', NULL)`,
      [
        makeId(),
        req.user.id,
        'Reservasi disetujui',
        `Reservasi Anda pada ${tanggal} pukul ${jam} telah terdaftar dan disetujui.`,
      ]
    );

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: 'Reservasi berhasil dibuat',
      data: { id, nomor_antrian: nomorAntrian },
    });
  } catch (error) {
    await connection.rollback();
    console.error('[mobile/reservasi] create error:', error);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      detail: error.message,
    });
  } finally {
    connection.release();
  }
}

async function batalkan(req, res) {
  try {
    const [result] = await db.query(
      `UPDATE reservasi
       SET status = 'dibatalkan', updated_at = NOW()
       WHERE id = ? AND user_id = ? AND status IN ('aktif', 'disetujui')`,
      [req.params.id, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Reservasi tidak ditemukan atau sudah tidak aktif' });
    }

    return res.json({ success: true, message: 'Reservasi berhasil dibatalkan' });
  } catch (error) {
    console.error('[mobile/reservasi] batalkan error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server' });
  }
}

module.exports = {
  batalkan,
  cancel: batalkan,
  create,
  getAll,
  getById,
  getDokterList,
};
