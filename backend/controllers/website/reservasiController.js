const db = require('../../config/database');
const { notifyUser } = require('../../services/pushNotificationService');

function mapStatus(status) {
  const labels = {
    menunggu: 'Menunggu',
    disetujui: 'Disetujui',
    ditolak: 'Ditolak',
    selesai: 'Selesai',
  };
  return labels[status] || status || 'Menunggu';
}

function toDateOnly(value) {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

function toTimeOnly(value) {
  if (!value) return null;
  const s = String(value);
  // preserve range format like "09:00 - 10:00" from mobile
  if (s.includes(' - ')) return s;
  return s.slice(0, 5);
}

function formatTanggalLokal(value) {
  if (!value) return '-';
  const d = value instanceof Date ? value : new Date(value);
  const bulan = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
  // gunakan local time agar tidak off-by-one akibat UTC
  return `${d.getDate()} ${bulan[d.getMonth()]} ${d.getFullYear()}`;
}

function isUUID(id) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(id));
}

function mapReservasi(row) {
  const tanggalReservasi = toDateOnly(row.tanggal);
  const waktuReservasi = toTimeOnly(row.waktu);

  return {
    id: row.id,
    idReservasi: row.id,
    pasien_id: row.pasien_id,
    tipe: row.tipe,
    no: row.no,
    nomorAntrian: row.no,
    nama: row.nama || row.nama_pasien,
    nim: row.nim,
    email: row.email,
    tanggalLahir: row.tanggal_lahir,
    jenisKelamin: row.jenis_kelamin,
    alamat: row.alamat,
    judul: row.judul,
    keluhan: row.keluhan,
    tanggalReservasi,
    waktuReservasi,
    dokter: row.dokter,
    status: mapStatus(row.status),
    status_raw: row.status,
    created_at: row.created_at,
  };
}

async function getAll(req, res) {
  try {
    const [jadwalRows] = await db.query(
      `SELECT j.id, j.tipe, j.nama, j.nim, j.email,
              j.tanggal_lahir, j.jenis_kelamin, j.alamat,
              j.keluhan, j.tanggal, j.waktu, j.status, j.created_at
       FROM jadwal j
       ORDER BY j.created_at DESC, j.id DESC`
    );

    const [reservasiRows] = await db.query(
      `SELECT r.id,
              'Mahasiswa' AS tipe,
              COALESCE(r.nama_pasien, u.name)  AS nama,
              COALESCE(r.nim_pasien,  mp.nim)  AS nim,
              COALESCE(r.email_pasien, u.email) AS email,
              mp.tanggal_lahir, mp.jenis_kelamin, mp.alamat,
              r.keluhan, r.tanggal,
              r.jam AS waktu,
              CASE r.status WHEN 'aktif' THEN 'menunggu' ELSE r.status END AS status,
              r.created_at
       FROM reservasi r
       LEFT JOIN users u  ON u.id  = r.user_id
       LEFT JOIN mahasiswa_profiles mp ON mp.user_id = r.user_id
       ORDER BY r.created_at DESC`
    );

    const all = [...jadwalRows, ...reservasiRows]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .map(mapReservasi);

    return res.json({ success: true, data: all });
  } catch (error) {
    console.error('[web/reservasi] getAll error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil reservasi' });
  }
}

async function getById(req, res) {
  try {
    const [[row]] = await db.query(
      `SELECT j.*, p.nama AS nama_pasien
       FROM jadwal j
       LEFT JOIN pasien p ON p.id = j.pasien_id
       WHERE j.id = ?`,
      [req.params.id]
    );

    if (!row) {
      return res.status(404).json({ success: false, message: 'Reservasi tidak ditemukan' });
    }

    return res.json({ success: true, data: mapReservasi(row) });
  } catch (error) {
    console.error('[web/reservasi] getById error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil reservasi' });
  }
}

async function create(req, res) {
  try {
    const {
      pasien_id,
      tipe,
      nama,
      nim,
      email,
      tanggal_lahir,
      tanggalLahir,
      jenis_kelamin,
      jenisKelamin,
      alamat,
      judul,
      keluhan,
      tanggal,
      tanggalReservasi,
      waktu,
      waktuReservasi,
      dokter,
    } = req.body;

    const tanggalValue = tanggal || tanggalReservasi;
    const waktuValue = waktu || waktuReservasi;

    if (!nama || !email || !tanggalValue || !waktuValue || !keluhan) {
      return res.status(400).json({
        success: false,
        message: 'nama, email, tanggal, waktu, dan keluhan wajib diisi',
      });
    }

    const [[countToday]] = await db.query(
      'SELECT COUNT(*) AS total FROM jadwal WHERE tanggal = ?',
      [tanggalValue]
    );
    const nomorAntrian = (countToday?.total || 0) + 1;

    const [result] = await db.query(
      `INSERT INTO jadwal
       (pasien_id, nama, nim, email, tanggal_lahir, jenis_kelamin, alamat,
        tipe, no, judul, keluhan, tanggal, waktu, dokter, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'menunggu')`,
      [
        pasien_id || null,
        nama,
        nim || null,
        email,
        tanggal_lahir || tanggalLahir || null,
        jenis_kelamin || jenisKelamin || null,
        alamat || null,
        tipe || 'Pasien Baru',
        nomorAntrian,
        judul || 'Reservasi Pemeriksaan',
        keluhan,
        tanggalValue,
        waktuValue,
        dokter || null,
      ]
    );

    req.params.id = result.insertId;
    return getById(req, res);
  } catch (error) {
    console.error('[web/reservasi] create error:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal membuat reservasi',
      detail: error.message,
    });
  }
}

const STATUS_NOTIF = {
  disetujui: {
    tipe: 'success',
    judul: 'Reservasi Disetujui',
    pesan: (tanggal, jam) => `Reservasi Anda pada ${tanggal} pukul ${jam} telah disetujui. Harap hadir tepat waktu.`,
  },
  ditolak: {
    tipe: 'warning',
    judul: 'Reservasi Ditolak',
    pesan: (tanggal, jam) => `Reservasi Anda pada ${tanggal} pukul ${jam} tidak dapat dikonfirmasi. Silakan buat reservasi baru.`,
  },
  selesai: {
    tipe: 'info',
    judul: 'Reservasi Selesai',
    pesan: (tanggal, jam) => `Kunjungan Anda pada ${tanggal} pukul ${jam} telah selesai. Terima kasih.`,
  },
};

async function updateStatus(req, res) {
  try {
    const { status } = req.body;
    const { id } = req.params;
    const allowed = ['menunggu', 'disetujui', 'ditolak', 'selesai'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: 'Status tidak valid' });
    }

    let result;
    let userId = null;
    let tanggal = null;
    let jam = null;

    if (isUUID(id)) {
      const reservasiStatus = status === 'menunggu' ? 'aktif' : status;
      [result] = await db.query(
        'UPDATE reservasi SET status = ?, updated_at = NOW() WHERE id = ?',
        [reservasiStatus, id]
      );
      if (result.affectedRows > 0) {
        const [[row]] = await db.query('SELECT user_id, tanggal, jam FROM reservasi WHERE id = ?', [id]);
        userId  = row?.user_id;
        tanggal = row?.tanggal ? formatTanggalLokal(row.tanggal) : '-';
        jam     = row?.jam || '-';
      }
    } else {
      [result] = await db.query('UPDATE jadwal SET status = ? WHERE id = ?', [status, id]);
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Reservasi tidak ditemukan' });
    }

    // Kirim notifikasi in-app + push ke user mobile (hanya untuk reservasi dari mobile)
    const notifConfig = STATUS_NOTIF[status];
    if (notifConfig && userId) {
      const pesan = notifConfig.pesan(tanggal, jam);
      notifyUser(userId, {
        judul:     notifConfig.judul,
        pesan,
        tipe:      notifConfig.tipe,
        pushTitle: notifConfig.judul,
        pushBody:  pesan,
        pushData:  { screen: 'Reservasi' },
      });
    }

    return res.json({ success: true, message: 'Status reservasi berhasil diperbarui' });
  } catch (error) {
    console.error('[web/reservasi] updateStatus error:', error);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui status reservasi' });
  }
}

async function remove(req, res) {
  try {
    const { id } = req.params;
    const table = isUUID(id) ? 'reservasi' : 'jadwal';
    const [result] = await db.query(`DELETE FROM ${table} WHERE id = ?`, [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Reservasi tidak ditemukan' });
    }

    return res.json({ success: true, message: 'Reservasi berhasil dihapus' });
  } catch (error) {
    console.error('[web/reservasi] remove error:', error);
    return res.status(500).json({ success: false, message: 'Gagal menghapus reservasi' });
  }
}

module.exports = {
  create,
  createReservasi: create,
  deleteReservasi: remove,
  getAll,
  getAllReservasi: getAll,
  getById,
  remove,
  updateStatus,
  updateStatusReservasi: updateStatus,
};
