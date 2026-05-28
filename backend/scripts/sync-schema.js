require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const db = require('../config/database');

async function columnExists(tableName, columnName) {
  const [rows] = await db.query(
    `SELECT COLUMN_NAME
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?
     LIMIT 1`,
    [process.env.DB_NAME, tableName, columnName]
  );
  return rows.length > 0;
}

async function addColumnIfMissing(tableName, columnName, definition) {
  if (await columnExists(tableName, columnName)) {
    console.log(`[SKIP] ${tableName}.${columnName} sudah ada`);
    return;
  }

  await db.query(`ALTER TABLE \`${tableName}\` ADD COLUMN \`${columnName}\` ${definition}`);
  console.log(`[OK] Tambah kolom ${tableName}.${columnName}`);
}

async function dropForeignKeysForColumn(tableName, columnName, shouldDrop = () => true) {
  const [rows] = await db.query(
    `SELECT CONSTRAINT_NAME, REFERENCED_TABLE_NAME
     FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = ?
       AND COLUMN_NAME = ?
       AND REFERENCED_TABLE_NAME IS NOT NULL`,
    [process.env.DB_NAME, tableName, columnName]
  );

  for (const row of rows) {
    if (!shouldDrop(row)) continue;
    await db.query(`ALTER TABLE \`${tableName}\` DROP FOREIGN KEY \`${row.CONSTRAINT_NAME}\``);
    console.log(`[OK] Drop FK ${tableName}.${row.CONSTRAINT_NAME}`);
  }
}

async function ensureForeignKey(tableName, columnName, constraintName, referencedTable, onDelete) {
  const [rows] = await db.query(
    `SELECT CONSTRAINT_NAME, REFERENCED_TABLE_NAME
     FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = ?
       AND COLUMN_NAME = ?
       AND REFERENCED_TABLE_NAME IS NOT NULL`,
    [process.env.DB_NAME, tableName, columnName]
  );

  const hasCorrectFk = rows.some((row) => row.REFERENCED_TABLE_NAME === referencedTable);
  if (hasCorrectFk) {
    console.log(`[SKIP] FK ${tableName}.${columnName} sudah ke ${referencedTable}(id)`);
    return;
  }

  await db.query(
    `ALTER TABLE \`${tableName}\`
     ADD CONSTRAINT \`${constraintName}\`
     FOREIGN KEY (\`${columnName}\`) REFERENCES \`${referencedTable}\`(id) ${onDelete}`
  );
  console.log(`[OK] Tambah FK ${tableName}.${columnName} -> ${referencedTable}(id)`);
}

async function ensurePasienUmumTables() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS rekam_medis_umum (
      id VARCHAR(36) NOT NULL,
      pasien_umum_id INT(11) NOT NULL,
      dokter_id INT(11) DEFAULT NULL,
      tanggal DATE NOT NULL,
      diagnosa TEXT NOT NULL,
      keluhan TEXT DEFAULT NULL,
      tindakan TEXT DEFAULT NULL,
      catatan TEXT DEFAULT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY pasien_umum_id (pasien_umum_id),
      KEY dokter_id (dokter_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
  `);
  console.log('[OK] Tabel rekam_medis_umum tersedia');

  if (await columnExists('rekam_medis_umum', 'pasien_id')) {
    await dropForeignKeysForColumn('rekam_medis_umum', 'pasien_id');
    if (!(await columnExists('rekam_medis_umum', 'pasien_umum_id'))) {
      await db.query('ALTER TABLE rekam_medis_umum CHANGE COLUMN pasien_id pasien_umum_id INT(11) NOT NULL');
      console.log('[OK] Kolom rekam_medis_umum.pasien_id diganti ke pasien_umum_id');
    }
  }

  await dropForeignKeysForColumn(
    'rekam_medis_umum',
    'pasien_umum_id',
    (row) => row.REFERENCED_TABLE_NAME !== 'pasien'
  );
  await ensureForeignKey(
    'rekam_medis_umum',
    'pasien_umum_id',
    'rekam_medis_umum_ibfk_pasien',
    'pasien',
    'ON DELETE CASCADE'
  );
  await ensureForeignKey(
    'rekam_medis_umum',
    'dokter_id',
    'rekam_medis_umum_ibfk_dokter',
    'dokter',
    'ON DELETE SET NULL'
  );

  await db.query(`
    CREATE TABLE IF NOT EXISTS surat_sakit_umum (
      id VARCHAR(36) NOT NULL,
      pasien_umum_id INT(11) NOT NULL,
      rekam_medis_id VARCHAR(36) DEFAULT NULL,
      tanggal_mulai DATE NOT NULL,
      tanggal_selesai DATE NOT NULL,
      keterangan TEXT DEFAULT NULL,
      status ENUM('pending','terverifikasi','ditolak') DEFAULT 'pending',
      hash_blockchain VARCHAR(255) DEFAULT NULL,
      verified_at TIMESTAMP NULL DEFAULT NULL,
      verified_by INT(11) DEFAULT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY pasien_umum_id (pasien_umum_id),
      KEY rekam_medis_id (rekam_medis_id),
      KEY verified_by (verified_by)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
  `);
  console.log('[OK] Tabel surat_sakit_umum tersedia');

  await dropForeignKeysForColumn(
    'surat_sakit_umum',
    'pasien_umum_id',
    (row) => row.REFERENCED_TABLE_NAME !== 'pasien'
  );
  await ensureForeignKey(
    'surat_sakit_umum',
    'pasien_umum_id',
    'surat_sakit_umum_ibfk_pasien',
    'pasien',
    'ON DELETE CASCADE'
  );
  await ensureForeignKey(
    'surat_sakit_umum',
    'rekam_medis_id',
    'surat_sakit_umum_ibfk_rekam',
    'rekam_medis_umum',
    'ON DELETE SET NULL'
  );
  await ensureForeignKey(
    'surat_sakit_umum',
    'verified_by',
    'surat_sakit_umum_ibfk_verified_by',
    'users',
    'ON DELETE SET NULL'
  );
}

async function main() {
  console.log('== Sinkronisasi schema database ==');

  await db.query(`
    ALTER TABLE surat_sakit
    MODIFY status ENUM('pending','menunggu_approval_dokter','terverifikasi','ditolak','dicabut')
    DEFAULT 'menunggu_approval_dokter'
  `);
  console.log('[OK] Enum surat_sakit.status disinkronkan');

  await addColumnIfMissing('surat_sakit', 'blockchain_tx_id', 'VARCHAR(255) DEFAULT NULL');
  await addColumnIfMissing(
    'surat_sakit',
    'blockchain_status',
    "ENUM('pending','issued','revoked','failed') DEFAULT 'pending'"
  );
  await addColumnIfMissing('surat_sakit', 'blockchain_error', 'TEXT DEFAULT NULL');
  await addColumnIfMissing('surat_sakit', 'revoked_reason', 'TEXT DEFAULT NULL');
  await addColumnIfMissing('surat_sakit', 'revoked_at', 'TIMESTAMP NULL DEFAULT NULL');
  await addColumnIfMissing('users', 'signature', 'VARCHAR(255) DEFAULT NULL AFTER photo');

  await db.query('ALTER TABLE otp_tokens MODIFY user_id INT(11) DEFAULT NULL');
  console.log('[OK] otp_tokens.user_id dibuat nullable untuk OTP email publik');
  await addColumnIfMissing('otp_tokens', 'email', 'VARCHAR(255) DEFAULT NULL');

  await ensurePasienUmumTables();

  const [cleanup] = await db.query(
    `UPDATE surat_sakit
     SET status = 'menunggu_approval_dokter'
     WHERE status IS NULL OR status = ''`
  );
  if (cleanup.affectedRows > 0) {
    console.log(`[OK] Status kosong diperbaiki: ${cleanup.affectedRows} baris`);
  }

  const [statusRows] = await db.query(
    `SELECT status, COUNT(*) AS total
     FROM surat_sakit
     GROUP BY status
     ORDER BY status`
  );
  console.table(statusRows);

  console.log('== Selesai ==');
  await db.end();
}

main().catch(async (error) => {
  console.error('[SYNC ERROR]', error.message);
  try {
    await db.end();
  } catch {}
  process.exit(1);
});
