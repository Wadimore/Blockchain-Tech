const { Sequelize } = require('sequelize');
require('dotenv').config();

// Database Website (dipoverify) — users, pasien, jadwal
const webDB = new Sequelize(
  process.env.DB_WEB_NAME,
  process.env.DB_WEB_USER,
  process.env.DB_WEB_PASS,
  {
    host: process.env.DB_WEB_HOST,
    port: process.env.DB_WEB_PORT,
    dialect: 'mysql',
    logging: false,
  }
);

// Database Mobile — mahasiswa, rekam_medis, surat_sakit, notifikasi
const mobileDB = new Sequelize(
  process.env.DB_MOBILE_NAME,
  process.env.DB_MOBILE_USER,
  process.env.DB_MOBILE_PASS,
  {
    host: process.env.DB_MOBILE_HOST,
    port: process.env.DB_MOBILE_PORT,
    dialect: 'mysql',
    logging: false,
  }
);

async function testConnections() {
  try {
    await webDB.authenticate();
    console.log('[DB] Website database connected');
  } catch (err) {
    console.error('[DB] Website database GAGAL:', err.message);
  }

  try {
    await mobileDB.authenticate();
    console.log('[DB] Mobile database connected');
  } catch (err) {
    console.error('[DB] Mobile database GAGAL:', err.message);
  }
}

module.exports = { webDB, mobileDB, testConnections };
