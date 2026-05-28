'use strict';

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const db = require('../config/database');

const APPLY = process.argv.includes('--apply');
const BACKUP_DIR = path.resolve(__dirname, '../backups');
const TABLES_TO_BACKUP = [
  'dokter',
  'users',
  'mahasiswa_profiles',
  'pasien',
  'pasien_umum',
  'jadwal',
  'reservasi',
  'rekam_medis',
  'rekam_medis_umum',
  'surat_sakit',
  'surat_sakit_umum',
  'notifikasi',
  'otp_tokens',
];

const CLEAN_ORDER = [
  'notifikasi',
  'otp_tokens',
  'surat_sakit_umum',
  'surat_sakit',
  'reservasi',
  'jadwal',
  'rekam_medis_umum',
  'rekam_medis',
  'mahasiswa_profiles',
  'pasien_umum',
  'pasien',
  'users',
  'dokter',
];

const AUTO_INCREMENT_TABLES = [
  'dokter',
  'users',
  'mahasiswa_profiles',
  'pasien',
  'pasien_umum',
  'jadwal',
  'otp_tokens',
];

function toSqlDate(offsetDays = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

async function tableExists(tableName) {
  const [rows] = await db.query('SHOW TABLES LIKE ?', [tableName]);
  return rows.length > 0;
}

async function countRows(tableName) {
  if (!(await tableExists(tableName))) return null;
  const [[row]] = await db.query(`SELECT COUNT(*) AS count FROM \`${tableName}\``);
  return row.count;
}

async function getCounts() {
  const counts = {};
  for (const tableName of TABLES_TO_BACKUP) {
    const count = await countRows(tableName);
    if (count !== null) counts[tableName] = count;
  }
  return counts;
}

async function createBackup() {
  await fs.mkdir(BACKUP_DIR, { recursive: true });

  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(BACKUP_DIR, `before-clean-demo-${stamp}.json`);
  const backup = {
    created_at: new Date().toISOString(),
    database: process.env.DB_NAME || process.env.DB_DATABASE || 'medical_blockchain',
    tables: {},
  };

  for (const tableName of TABLES_TO_BACKUP) {
    if (await tableExists(tableName)) {
      const [rows] = await db.query(`SELECT * FROM \`${tableName}\``);
      backup.tables[tableName] = rows;
    }
  }

  await fs.writeFile(backupPath, JSON.stringify(backup, null, 2));
  return backupPath;
}

async function cleanTables() {
  await db.query('SET FOREIGN_KEY_CHECKS = 0');
  try {
    for (const tableName of CLEAN_ORDER) {
      if (await tableExists(tableName)) {
        await db.query(`DELETE FROM \`${tableName}\``);
      }
    }

    for (const tableName of AUTO_INCREMENT_TABLES) {
      if (await tableExists(tableName)) {
        await db.query(`ALTER TABLE \`${tableName}\` AUTO_INCREMENT = 1`);
      }
    }
  } finally {
    await db.query('SET FOREIGN_KEY_CHECKS = 1');
  }
}

async function seedCleanDemo() {
  const password = await bcrypt.hash('Demo1234!', 10);

  await db.query(
    `INSERT INTO users (name, username, email, role, password, is_verified) VALUES
      ('Admin Klinik', 'admin', 'admin@dipoverify.id', 'admin', ?, 1),
      ('Salman Arya Sandytia', 'akademik', 'akademik@dipoverify.id', 'akademik', ?, 1),
      ('Dr. Budi Santoso', 'budiman', 'dokter@dipoverify.id', 'dokter', ?, 1),
      ('Syafiq Naufal Mussyafa', 'syafiq', 'syafiq@students.undip.ac.id', 'mahasiswa', ?, 1),
      ('Dr. Mujiono Sucipto', 'mujiono', 'mujiono@dipoverify.id', 'dokter', ?, 1)`,
    [password, password, password, password, password]
  );

  const [[mahasiswaUser]] = await db.query(
    `SELECT id FROM users WHERE username = 'syafiq' LIMIT 1`
  );
  const [[dokterUser]] = await db.query(
    `SELECT id FROM users WHERE username = 'budiman' LIMIT 1`
  );
  const [[dokterMujionoUser]] = await db.query(
    `SELECT id FROM users WHERE username = 'mujiono' LIMIT 1`
  );

  await db.query(
    `INSERT INTO mahasiswa_profiles
       (user_id, nim, fakultas, jurusan, angkatan, semester, status_aktif, alamat)
     VALUES (?, '21120122140107', 'Teknik', 'Teknik Komputer', 2022, 6, 1, 'Tembalang, Semarang')`,
    [mahasiswaUser.id]
  );

  await db.query(
    `INSERT INTO dokter (id, nama, spesialis, telepon)
     VALUES
       (?, 'Dr. Budi Santoso', 'Umum', '08123456789'),
       (?, 'Dr. Mujiono Sucipto', 'Umum', NULL)`,
    [dokterUser.id, dokterMujionoUser.id]
  );
  await db.query(
    `ALTER TABLE dokter AUTO_INCREMENT = ${Math.max(Number(dokterUser.id), Number(dokterMujionoUser.id)) + 1}`
  );
  const dokterId = dokterUser.id;

  await db.query(
    `INSERT INTO pasien (nama, nim, fakultas, jurusan, email, status_aktif)
     VALUES ('Syafiq Naufal Mussyafa', '21120122140107', 'Teknik', 'Teknik Komputer',
             'syafiq@students.undip.ac.id', '1')`
  );

  await db.query(
    `INSERT INTO reservasi
       (id, user_id, tipe, tanggal, jam, keluhan, dokter_id, status)
     VALUES
       (?, ?, 'Pasien Lama', ?, '09:00:00', 'Demam dan pusing sejak 2 hari', ?, 'disetujui'),
       (?, ?, 'Pasien Lama', ?, '10:00:00', 'Batuk pilek', ?, 'disetujui')`,
    [
      crypto.randomUUID(),
      mahasiswaUser.id,
      toSqlDate(1),
      dokterId,
      crypto.randomUUID(),
      mahasiswaUser.id,
      toSqlDate(0),
      dokterId,
    ]
  );

  const rekamMedisId = crypto.randomUUID();
  await db.query(
    `INSERT INTO rekam_medis
       (id, user_id, dokter_id, tanggal, diagnosa, keluhan, tindakan, catatan)
     VALUES (?, ?, ?, ?,
       'Influenza Ringan',
       'Demam 37.8 C, batuk kering, hidung tersumbat',
       'Istirahat 3 hari, paracetamol 3x500mg, vitamin C',
       'Disarankan banyak minum air putih dan istirahat cukup')`,
    [rekamMedisId, mahasiswaUser.id, dokterId, toSqlDate(0)]
  );

  await db.query(
    `INSERT INTO surat_sakit
       (id, user_id, rekam_medis_id, tanggal_mulai, tanggal_selesai,
        status, hash_blockchain, keterangan, blockchain_status)
     VALUES (?, ?, ?, ?, ?,
       'menunggu_approval_dokter', NULL,
       'Sakit Influenza Ringan - menunggu persetujuan dokter',
       'pending')`,
    [crypto.randomUUID(), mahasiswaUser.id, rekamMedisId, toSqlDate(0), toSqlDate(2)]
  );
}

async function main() {
  const before = await getCounts();
  console.log('[CLEAN DEMO] Ringkasan data saat ini:');
  console.table(before);

  if (!APPLY) {
    console.log('\nDry run saja. Jalankan dengan --apply untuk backup, hapus data lama, lalu seed demo bersih.');
    return;
  }

  const backupPath = await createBackup();
  console.log(`[CLEAN DEMO] Backup dibuat: ${backupPath}`);

  await cleanTables();
  await seedCleanDemo();

  const after = await getCounts();
  console.log('\n[CLEAN DEMO] Data setelah cleanup:');
  console.table(after);
  console.log(`
Credentials demo:
  Admin     : admin / Demo1234!
  Akademik  : akademik / Demo1234!
  Dokter    : budiman / Demo1234!
  Dokter 2  : mujiono / Demo1234!
  Mahasiswa : 21120122140107 / Demo1234!
`);
}

main()
  .catch((error) => {
    console.error('[CLEAN DEMO ERROR]', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.end();
  });
