'use strict';

// Load .env dari folder backend/ terlepas dari mana script ini dijalankan
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const bcrypt    = require('bcryptjs');
const db        = require('../config/database');

// UUID tetap — membuat INSERT IGNORE idempoten saat seed dijalankan ulang
const DEMO_REKAM_MEDIS_ID = 'a0000001-demo-0000-0000-000000000001';
const DEMO_RESERVASI_1_ID = 'a0000002-demo-0000-0000-000000000001';
const DEMO_RESERVASI_2_ID = 'a0000002-demo-0000-0000-000000000002';
const DEMO_SURAT_SAKIT_ID = 'a0000003-demo-0000-0000-000000000001';

async function main() {
  try {
    // Hash password sekali, dipakai semua user
    const password = await bcrypt.hash('Demo1234!', 10);

    // ── 1. users ─────────────────────────────────────────────────────────────
    console.log('[SEED] Inserting users...');
    await db.query(
      `INSERT IGNORE INTO users (name, username, email, role, password, is_verified) VALUES
        ('Admin Klinik',            'admin',    'admin@dipoverify.id',          'admin',     ?, 1),
        ('Salman Arya Sandytia',    'akademik', 'akademik@dipoverify.id',       'akademik',  ?, 1),
        ('Dr. Budi Santoso',        'budiman',  'dokter@dipoverify.id',         'dokter',    ?, 1),
        ('Syafiq Naufal Mussyafa',  'syafiq',   'syafiq@students.undip.ac.id',  'mahasiswa', ?, 1),
        ('Dr. Mujiono Sucipto',     'mujiono',  'mujiono@dipoverify.id',        'dokter',    ?, 1)`,
      [password, password, password, password, password]
    );

    const [[mahasiswaUser]] = await db.query(
      `SELECT id FROM users WHERE username = 'syafiq' LIMIT 1`
    );
    if (!mahasiswaUser) throw new Error('User mahasiswa tidak ditemukan setelah insert.');
    const mahasiswaId = mahasiswaUser.id;

    // ── 2. mahasiswa_profiles ─────────────────────────────────────────────────
    console.log('[SEED] Inserting mahasiswa_profiles...');
    await db.query(
      `INSERT IGNORE INTO mahasiswa_profiles
         (user_id, nim, fakultas, jurusan, angkatan, semester, status_aktif)
       VALUES (?, '21120122140107', 'Teknik', 'Teknik Komputer', 2022, 6, 1)`,
      [mahasiswaId]
    );

    // ── 3. dokter ─────────────────────────────────────────────────────────────
    // Tabel dokter tidak punya UNIQUE constraint → cek eksistensi manual
    console.log('[SEED] Inserting dokter...');
    const ensureDokter = async ({ nama, spesialis, telepon }) => {
      const [[existingDokter]] = await db.query(
        `SELECT id FROM dokter WHERE nama = ? LIMIT 1`,
        [nama]
      );
      if (existingDokter) {
        console.log(`[SEED] Dokter ${nama} sudah ada, skip insert.`);
        return existingDokter.id;
      }

      const [dokterResult] = await db.query(
        `INSERT INTO dokter (nama, spesialis, telepon) VALUES (?, ?, ?)`,
        [nama, spesialis, telepon]
      );
      return dokterResult.insertId;
    };

    const dokterId = await ensureDokter({
      nama: 'Dr. Budi Santoso',
      spesialis: 'Umum',
      telepon: '08123456789',
    });
    await ensureDokter({
      nama: 'Dr. Mujiono Sucipto',
      spesialis: 'Umum',
      telepon: null,
    });

    // ── 4. pasien ─────────────────────────────────────────────────────────────
    // Tabel pasien tidak punya UNIQUE constraint → cek eksistensi manual
    console.log('[SEED] Inserting pasien...');

    const [[existingPasienMhs]] = await db.query(
      `SELECT id FROM pasien WHERE nim = '21120122140107' LIMIT 1`
    );
    if (!existingPasienMhs) {
      await db.query(
        `INSERT INTO pasien (nama, nim, fakultas, jurusan, email, status_aktif)
         VALUES ('Syafiq Naufal Mussyafa', '21120122140107', 'Teknik', 'Teknik Komputer',
                 'syafiq@students.undip.ac.id', '1')`
      );
    } else {
      console.log('[SEED] Pasien mahasiswa sudah ada, skip insert.');
    }

    const [[existingPasienUmum]] = await db.query(
      `SELECT id FROM pasien WHERE nama = 'Budi Pratama' AND telp = '08198765432' LIMIT 1`
    );
    if (!existingPasienUmum) {
      await db.query(
        `INSERT INTO pasien (nama, telp, alamat, status_aktif)
         VALUES ('Budi Pratama', '08198765432', 'Jl. Pemuda No. 1, Semarang', '-')`
      );
    } else {
      console.log('[SEED] Pasien umum sudah ada, skip insert.');
    }

    // ── 5. reservasi ──────────────────────────────────────────────────────────
    // UUID tetap → INSERT IGNORE idempoten
    console.log('[SEED] Inserting reservasi...');
    await db.query(
      `INSERT IGNORE INTO reservasi
         (id, user_id, tipe, tanggal, jam, keluhan, status)
       VALUES
         (?, ?, 'Pasien Lama', DATE_ADD(CURDATE(), INTERVAL 1 DAY), '09:00:00',
          'Demam dan pusing sejak 2 hari', 'disetujui'),
         (?, ?, 'Pasien Lama', CURDATE(), '10:00:00',
          'Batuk pilek', 'disetujui')`,
      [DEMO_RESERVASI_1_ID, mahasiswaId, DEMO_RESERVASI_2_ID, mahasiswaId]
    );

    // ── 6. rekam_medis ────────────────────────────────────────────────────────
    console.log('[SEED] Inserting rekam_medis...');
    await db.query(
      `INSERT IGNORE INTO rekam_medis
         (id, user_id, dokter_id, tanggal, diagnosa, keluhan, tindakan, catatan)
       VALUES (?, ?, ?, CURDATE(),
         'Influenza Ringan',
         'Demam 37.8°C, batuk kering, hidung tersumbat',
         'Istirahat 3 hari, paracetamol 3x500mg, vitamin C',
         'Disarankan banyak minum air putih dan istirahat cukup')`,
      [DEMO_REKAM_MEDIS_ID, mahasiswaId, dokterId]
    );

    // ── 7. surat_sakit ────────────────────────────────────────────────────────
    console.log('[SEED] Inserting surat_sakit...');
    await db.query(
      `INSERT IGNORE INTO surat_sakit
         (id, user_id, rekam_medis_id, tanggal_mulai, tanggal_selesai,
          status, hash_blockchain, keterangan)
       VALUES (?, ?, ?, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 2 DAY),
         'menunggu_approval_dokter', NULL,
         'Sakit Influenza Ringan — menunggu persetujuan dokter')`,
      [DEMO_SURAT_SAKIT_ID, mahasiswaId, DEMO_REKAM_MEDIS_ID]
    );

    console.log(`
================================
[SEED DONE] Data demo berhasil dibuat.

Credentials:
  Admin     → admin / Demo1234!
  Akademik  → akademik / Demo1234!
  Dokter    → budiman / Demo1234!
  Dokter 2  → mujiono / Demo1234!
  Mahasiswa → NIM: 21120122140107 / Demo1234!

Alur demo:
  1. Admin login → Generate Surat → status: menunggu_approval_dokter
  2. Dokter login → Setujui → Fabric submit via KlinikMSP → status: terverifikasi
  3. Admin login → Cetak PDF → hash dari blockchain (bukan hitung ulang)
  4. Mahasiswa login mobile → detail SKS → scan QR → halaman verifikasi publik
  5. Akademik login → Unduh Surat terverifikasi
================================`);

    process.exit(0);
  } catch (err) {
    console.error('[SEED ERROR]', err.message);
    process.exit(1);
  }
}

main();
