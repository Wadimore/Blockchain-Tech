#!/bin/bash
# =================================================================
# install-backend.sh
# Script tunggal untuk setup MySQL + regenerate semua file backend
# Domain: medchain.id (sesuai crypto-config yang sudah running)
#
# Jalankan dari ~/Capstone:
#   chmod +x install-backend.sh
#   ./install-backend.sh
# =================================================================

set -e

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

log()   { echo -e "${GREEN}[INFO]${NC} $1"; }
warn()  { echo -e "${YELLOW}[WARN]${NC} $1"; }
error() { echo -e "${RED}[ERROR]${NC} $1"; exit 1; }

PROJECT_DIR=~/Capstone
BACKEND_DIR=$PROJECT_DIR/backend

# =================================================================
# PART 1: INSTALL MYSQL
# =================================================================
echo ""
echo "=========================================="
echo "  PART 1: Install MySQL Server"
echo "=========================================="

if command -v mysql &>/dev/null; then
  log "MySQL sudah terinstall: $(mysql --version)"
else
  log "Menginstall MySQL Server..."
  sudo apt update
  sudo apt install -y mysql-server mysql-client

  # Start MySQL service
  sudo systemctl start mysql
  sudo systemctl enable mysql

  log "MySQL berhasil diinstall: $(mysql --version)"
fi

# Pastikan MySQL running
sudo systemctl start mysql 2>/dev/null || true
if sudo systemctl is-active --quiet mysql; then
  log "MySQL service running."
else
  error "MySQL service tidak bisa distart. Cek: sudo systemctl status mysql"
fi

# =================================================================
# PART 2: SETUP USER & DATABASE
# =================================================================
echo ""
echo "=========================================="
echo "  PART 2: Setup Database"
echo "=========================================="

log "Membuat database dan user..."

# Pakai sudo mysql karena default MySQL 8 di Ubuntu pakai auth_socket untuk root
sudo mysql << 'SQLEOF'
-- Buat user untuk backend (jika belum ada)
CREATE USER IF NOT EXISTS 'dipoverify'@'localhost' IDENTIFIED BY 'dipoverify123';

-- Buat database website
CREATE DATABASE IF NOT EXISTS `dipoverify` CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
GRANT ALL PRIVILEGES ON `dipoverify`.* TO 'dipoverify'@'localhost';

-- Buat database mobile
CREATE DATABASE IF NOT EXISTS `medical_blockchain` CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
GRANT ALL PRIVILEGES ON `medical_blockchain`.* TO 'dipoverify'@'localhost';

FLUSH PRIVILEGES;
SQLEOF

log "Database 'dipoverify' dan 'medical_blockchain' berhasil dibuat."
log "User: dipoverify / Password: dipoverify123"

# =================================================================
# PART 3: IMPORT DATABASE WEBSITE (dipoverify)
# =================================================================
echo ""
echo "=========================================="
echo "  PART 3: Import Database Website"
echo "=========================================="

if [ -f "$PROJECT_DIR/databasewebsite_dipoverify.sql" ]; then
  log "Mengimport databasewebsite_dipoverify.sql..."
  sudo mysql dipoverify < "$PROJECT_DIR/databasewebsite_dipoverify.sql" 2>/dev/null || \
    mysql -u dipoverify -pdipoverify123 dipoverify < "$PROJECT_DIR/databasewebsite_dipoverify.sql"
  log "Database website berhasil diimport."
else
  warn "File databasewebsite_dipoverify.sql tidak ditemukan di $PROJECT_DIR"
  warn "Kamu bisa import manual nanti: mysql -u dipoverify -pdipoverify123 dipoverify < file.sql"
fi

# =================================================================
# PART 4: IMPORT/CREATE DATABASE MOBILE (medical_blockchain)
# =================================================================
echo ""
echo "=========================================="
echo "  PART 4: Import Database Mobile"
echo "=========================================="

log "Membuat tabel database mobile..."
mysql -u dipoverify -pdipoverify123 medical_blockchain << 'MOBILESQL'

CREATE TABLE IF NOT EXISTS `mahasiswa` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nama` varchar(255) NOT NULL,
  `nim` varchar(50) NOT NULL,
  `email` varchar(255) DEFAULT NULL,
  `telepon` varchar(20) DEFAULT NULL,
  `fakultas` varchar(100) DEFAULT NULL,
  `jurusan` varchar(100) DEFAULT NULL,
  `angkatan` int DEFAULT NULL,
  `semester` int DEFAULT NULL,
  `is_verified` tinyint(1) DEFAULT 0,
  `verification_token` varchar(255) DEFAULT NULL,
  `password` varchar(255) NOT NULL,
  `push_token` varchar(255) DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `rekam_medis` (
  `id` varchar(50) NOT NULL,
  `mahasiswa_id` int NOT NULL,
  `tanggal` datetime DEFAULT NULL,
  `diagnosa` varchar(255) DEFAULT NULL,
  `keluhan` text DEFAULT NULL,
  `tindakan` text DEFAULT NULL,
  `dokter` varchar(100) DEFAULT NULL,
  `catatan` text DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `mahasiswa_id` (`mahasiswa_id`),
  CONSTRAINT `fk_rm_mahasiswa` FOREIGN KEY (`mahasiswa_id`) REFERENCES `mahasiswa` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `surat_sakit` (
  `id` varchar(50) NOT NULL,
  `mahasiswa_id` int NOT NULL,
  `rekam_medis_id` varchar(50) NOT NULL,
  `tanggal_mulai` datetime DEFAULT NULL,
  `tanggal_selesai` datetime DEFAULT NULL,
  `keterangan` text DEFAULT NULL,
  `status` varchar(20) DEFAULT 'pending',
  `hash_blockchain` varchar(255) DEFAULT NULL,
  `verified_at` datetime DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `mahasiswa_id` (`mahasiswa_id`),
  KEY `rekam_medis_id` (`rekam_medis_id`),
  CONSTRAINT `fk_ss_mahasiswa` FOREIGN KEY (`mahasiswa_id`) REFERENCES `mahasiswa` (`id`),
  CONSTRAINT `fk_ss_rm` FOREIGN KEY (`rekam_medis_id`) REFERENCES `rekam_medis` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `reservasi` (
  `id` varchar(50) NOT NULL,
  `mahasiswa_id` int NOT NULL,
  `tanggal` datetime DEFAULT NULL,
  `jam` varchar(20) DEFAULT NULL,
  `keluhan` text DEFAULT NULL,
  `status` varchar(20) DEFAULT 'aktif',
  `catatan` text DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `notifikasi` (
  `id` varchar(50) NOT NULL,
  `mahasiswa_id` int NOT NULL,
  `judul` varchar(255) DEFAULT NULL,
  `pesan` text DEFAULT NULL,
  `tipe` varchar(20) DEFAULT 'info',
  `dibaca` tinyint(1) DEFAULT 0,
  `sks_id` varchar(50) DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Insert sample data (dari xlsx export)
INSERT IGNORE INTO `mahasiswa` (`id`, `nama`, `nim`, `email`, `telepon`, `fakultas`, `jurusan`, `angkatan`, `semester`, `is_verified`, `password`, `created_at`) VALUES
(1, 'Muhammad Azhar', '24060122120045', 'azhar@students.undip.ac.id', '081234567890', 'Fakultas Teknik', 'Teknik Komputer', 2022, 6, 1, '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-04-06 22:04:50');

INSERT IGNORE INTO `rekam_medis` (`id`, `mahasiswa_id`, `tanggal`, `diagnosa`, `keluhan`, `tindakan`, `dokter`, `catatan`, `created_at`) VALUES
('147ef1d7-3249-11f1-939a-44a3bb7384f7', 1, '2025-11-28', 'Demam Berdarah Dengue (DBD)', 'Demam tinggi, sakit kepala, nyeri otot 2 hari', 'Pemeriksaan darah lengkap, terapi cairan, antipiretik', 'dr. Budi Santoso, Sp.PD', 'Istirahat total 5 hari', '2026-04-07 13:15:00'),
('147f1833-3249-11f1-939a-44a3bb7384f7', 1, '2025-10-15', 'Infeksi Saluran Pernafasan Atas (ISPA)', 'Batuk berdahak, pilek, demam ringan', 'Terapi simptomatik, obat batuk, antipiretik', 'dr. Siti Aminah, M.Kes', 'Istirahat 2 hari', '2026-04-07 13:15:00'),
('147f1c40-3249-11f1-939a-44a3bb7384f7', 1, '2025-08-22', 'Gastroenteritis Akut', 'Nyeri perut, mual, diare sejak pagi', 'Terapi rehidrasi oral, antidiare, probiotik', 'dr. Ahmad Fauzi', 'Diet lunak 3 hari', '2026-04-07 13:15:00'),
('147f1d4c-3249-11f1-939a-44a3bb7384f7', 1, '2025-06-10', 'Vertigo', 'Pusing berputar, mual saat duduk dan berdiri', 'Pemeriksaan neurologis, terapi Epley maneuver', 'dr. Budi Santoso, Sp.PD', 'Hindari gerakan kepala mendadak', '2026-04-07 13:15:00');

INSERT IGNORE INTO `surat_sakit` (`id`, `mahasiswa_id`, `rekam_medis_id`, `tanggal_mulai`, `tanggal_selesai`, `keterangan`, `status`, `hash_blockchain`, `created_at`, `updated_at`) VALUES
('148ad780-3249-11f1-939a-44a3bb7384f7', 1, '147ef1d7-3249-11f1-939a-44a3bb7384f7', '2025-11-28', '2025-12-02', 'Istirahat total 5 hari', 'terverifikasi', NULL, '2026-04-07 13:15:00', '2026-04-07 13:15:00'),
('148afecc-3249-11f1-939a-44a3bb7384f7', 1, '147f1833-3249-11f1-939a-44a3bb7384f7', '2025-10-15', '2025-10-16', 'Istirahat 2 hari', 'terverifikasi', NULL, '2026-04-07 13:15:00', '2026-04-07 13:15:00'),
('148b0100-3249-11f1-939a-44a3bb7384f7', 1, '147f1c40-3249-11f1-939a-44a3bb7384f7', '2025-08-22', '2025-08-24', 'Istirahat 3 hari', 'pending', NULL, '2026-04-07 13:15:00', '2026-04-07 13:15:00');

MOBILESQL

log "Database mobile berhasil dibuat dengan sample data."

# =================================================================
# PART 5: VERIFIKASI DATABASE
# =================================================================
echo ""
echo "=========================================="
echo "  PART 5: Verifikasi Database"
echo "=========================================="

log "Cek database:"
mysql -u dipoverify -pdipoverify123 -e "SHOW DATABASES;" 2>/dev/null | grep -E "dipoverify|medical"

log "Cek tabel website (dipoverify):"
mysql -u dipoverify -pdipoverify123 dipoverify -e "SHOW TABLES;" 2>/dev/null || warn "Tabel website belum ada (import manual)"

log "Cek tabel mobile (medical_blockchain):"
mysql -u dipoverify -pdipoverify123 medical_blockchain -e "SHOW TABLES;" 2>/dev/null

log "Cek data surat_sakit:"
mysql -u dipoverify -pdipoverify123 medical_blockchain -e "SELECT id, status, hash_blockchain FROM surat_sakit;" 2>/dev/null

# =================================================================
# PART 6: REGENERATE SEMUA FILE BACKEND
# =================================================================
echo ""
echo "=========================================="
echo "  PART 6: Regenerate File Backend"
echo "=========================================="

log "Membuat ulang semua file backend..."

# Buat struktur folder
mkdir -p $BACKEND_DIR/{config,services,middleware,routes,wallet}
cd $BACKEND_DIR

# --- 6.1 package.json ---
log "Menulis package.json..."
cat > package.json << 'ENDJSON'
{
  "name": "dipoverify-backend",
  "version": "1.0.0",
  "description": "Backend REST API DipoVerify - Blockchain Medical Certificate Verification",
  "main": "server.js",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js"
  },
  "dependencies": {
    "@hyperledger/fabric-gateway": "^1.7.0",
    "@grpc/grpc-js": "^1.12.0",
    "bcryptjs": "^2.4.3",
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "express": "^4.21.0",
    "helmet": "^8.0.0",
    "jsonwebtoken": "^9.0.2",
    "morgan": "^1.10.0",
    "mysql2": "^3.11.0",
    "qrcode": "^1.5.4",
    "sequelize": "^6.37.0",
    "uuid": "^10.0.0"
  },
  "devDependencies": {
    "nodemon": "^3.1.0"
  }
}
ENDJSON

# --- 6.2 .env ---
log "Menulis .env..."
JWT_SECRET_VALUE="$(openssl rand -hex 32 2>/dev/null || node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")"
cat > .env << ENDENV
# ==============================================
# Backend DipoVerify — Environment Variables
# ==============================================

# Server
PORT=3001
NODE_ENV=development

# JWT
JWT_SECRET=${JWT_SECRET_VALUE}
JWT_EXPIRES_IN=24h

# MySQL — Database Website (dipoverify)
DB_WEB_HOST=localhost
DB_WEB_PORT=3306
DB_WEB_USER=dipoverify
DB_WEB_PASS=dipoverify123
DB_WEB_NAME=dipoverify

# MySQL — Database Mobile
DB_MOBILE_HOST=localhost
DB_MOBILE_PORT=3306
DB_MOBILE_USER=dipoverify
DB_MOBILE_PASS=dipoverify123
DB_MOBILE_NAME=medical_blockchain

# Hyperledger Fabric
FABRIC_CHANNEL_NAME=medchannel
FABRIC_CHAINCODE_NAME=medical
FABRIC_MSP_ID_KLINIK=KlinikMSP
FABRIC_MSP_ID_AKADEMIK=AkademikMSP
FABRIC_PEER_ENDPOINT_KLINIK=localhost:7051
FABRIC_PEER_ENDPOINT_AKADEMIK=localhost:9051
FABRIC_ORDERER_ENDPOINT=localhost:7050

# Path ke crypto materials (relatif dari backend/)
FABRIC_CRYPTO_PATH=../crypto-config
FABRIC_DOMAIN=medchain.id
ENDENV

# --- 6.3 config/database.js ---
log "Menulis config/database.js..."
cat > config/database.js << 'ENDDB'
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
ENDDB

# --- 6.4 config/fabric.js ---
log "Menulis config/fabric.js..."
cat > config/fabric.js << 'ENDFABRIC'
const grpc = require('@grpc/grpc-js');
const { connect, signers } = require('@hyperledger/fabric-gateway');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const DOMAIN = process.env.FABRIC_DOMAIN;
const CRYPTO_PATH = path.resolve(__dirname, '..', process.env.FABRIC_CRYPTO_PATH);

async function connectToFabric(org = 'klinik') {
  const mspId = org === 'klinik'
    ? process.env.FABRIC_MSP_ID_KLINIK
    : process.env.FABRIC_MSP_ID_AKADEMIK;

  const peerEndpoint = org === 'klinik'
    ? process.env.FABRIC_PEER_ENDPOINT_KLINIK
    : process.env.FABRIC_PEER_ENDPOINT_AKADEMIK;

  const orgDomain = `${org}.${DOMAIN}`;
  const peerName = `peer0.${orgDomain}`;

  // 1. Load TLS Certificate
  const tlsCertPath = path.join(
    CRYPTO_PATH,
    'peerOrganizations', orgDomain,
    'peers', peerName,
    'tls', 'ca.crt'
  );
  const tlsCert = fs.readFileSync(tlsCertPath);
  const tlsCredentials = grpc.credentials.createSsl(tlsCert);

  // 2. Create gRPC Connection
  const grpcClient = new grpc.Client(peerEndpoint, tlsCredentials, {
    'grpc.ssl_target_name_override': peerName,
  });

  // 3. Load User Identity (Admin)
  const certPath = path.join(
    CRYPTO_PATH,
    'peerOrganizations', orgDomain,
    'users', `Admin@${orgDomain}`,
    'msp', 'signcerts'
  );
  const certFiles = fs.readdirSync(certPath).filter(f => f.endsWith('.pem'));
  if (certFiles.length === 0) {
    throw new Error(`Tidak ada certificate di ${certPath}`);
  }
  const certificate = fs.readFileSync(path.join(certPath, certFiles[0]));

  // 4. Load Private Key
  const keyPath = path.join(
    CRYPTO_PATH,
    'peerOrganizations', orgDomain,
    'users', `Admin@${orgDomain}`,
    'msp', 'keystore'
  );
  const keyFiles = fs.readdirSync(keyPath).filter(f => f.endsWith('_sk'));
  if (keyFiles.length === 0) {
    throw new Error(`Tidak ada private key di ${keyPath}`);
  }
  const privateKeyPem = fs.readFileSync(path.join(keyPath, keyFiles[0]));
  const privateKey = crypto.createPrivateKey(privateKeyPem);

  // 5. Create Identity & Signer
  const identity = { mspId, credentials: certificate };
  const signer = signers.newPrivateKeySigner(privateKey);

  // 6. Connect Gateway
  const gateway = connect({
    client: grpcClient,
    identity,
    signer,
    evaluateOptions: () => ({ deadline: Date.now() + 5000 }),
    endorseOptions: () => ({ deadline: Date.now() + 15000 }),
    submitOptions: () => ({ deadline: Date.now() + 5000 }),
    commitStatusOptions: () => ({ deadline: Date.now() + 60000 }),
  });

  // 7. Get Contract
  const network = gateway.getNetwork(process.env.FABRIC_CHANNEL_NAME);
  const contract = network.getContract(process.env.FABRIC_CHAINCODE_NAME);

  console.log(`[Fabric] Connected as ${mspId} via ${peerEndpoint}`);

  return { gateway, contract, grpcClient };
}

module.exports = { connectToFabric };
ENDFABRIC

# --- 6.5 services/hashService.js ---
log "Menulis services/hashService.js..."
cat > services/hashService.js << 'ENDHASH'
const crypto = require('crypto');

function generateDocumentHash(suratData) {
  const dataToHash = JSON.stringify({
    suratId: suratData.id,
    mahasiswaId: suratData.mahasiswa_id,
    rekamMedisId: suratData.rekam_medis_id,
    tanggalMulai: suratData.tanggal_mulai,
    tanggalSelesai: suratData.tanggal_selesai,
    keterangan: suratData.keterangan,
    createdAt: suratData.created_at,
  });

  return crypto.createHash('sha256').update(dataToHash).digest('hex');
}

function verifyHash(suratData, existingHash) {
  const recomputedHash = generateDocumentHash(suratData);
  return recomputedHash === existingHash;
}

module.exports = { generateDocumentHash, verifyHash };
ENDHASH

# --- 6.6 services/fabricService.js ---
log "Menulis services/fabricService.js..."
cat > services/fabricService.js << 'ENDFABSVC'
const { connectToFabric } = require('../config/fabric');

let fabricConnection = null;

async function getContract(org = 'klinik') {
  if (!fabricConnection) {
    fabricConnection = await connectToFabric(org);
  }
  return fabricConnection.contract;
}

async function submitSuratToBlockchain(suratId, documentHash, metadata) {
  const contract = await getContract('klinik');

  try {
    const result = await contract.submitTransaction(
      'CreateSuratSakit',
      suratId,
      documentHash,
      JSON.stringify(metadata)
    );

    console.log(`[Fabric] Surat ${suratId} berhasil disimpan ke blockchain`);
    return {
      success: true,
      transactionId: result.toString() || 'committed',
      hash: documentHash,
    };
  } catch (error) {
    console.error(`[Fabric] Error submit surat ${suratId}:`, error.message);
    throw error;
  }
}

async function verifySuratFromBlockchain(suratId) {
  const contract = await getContract('klinik');

  try {
    const resultBytes = await contract.evaluateTransaction(
      'QuerySuratSakit',
      suratId
    );

    const result = JSON.parse(resultBytes.toString());
    console.log(`[Fabric] Query surat ${suratId}:`, result);
    return result;
  } catch (error) {
    console.error(`[Fabric] Error query surat ${suratId}:`, error.message);
    throw error;
  }
}

async function getSuratHistory(suratId) {
  const contract = await getContract('klinik');

  try {
    const resultBytes = await contract.evaluateTransaction(
      'GetSuratHistory',
      suratId
    );

    return JSON.parse(resultBytes.toString());
  } catch (error) {
    console.error(`[Fabric] Error get history ${suratId}:`, error.message);
    throw error;
  }
}

async function updateSuratStatus(suratId, newStatus) {
  const contract = await getContract('klinik');

  try {
    await contract.submitTransaction(
      'UpdateStatusSurat',
      suratId,
      newStatus
    );

    console.log(`[Fabric] Status surat ${suratId} diupdate ke ${newStatus}`);
    return { success: true };
  } catch (error) {
    console.error(`[Fabric] Error update status ${suratId}:`, error.message);
    throw error;
  }
}

async function disconnect() {
  if (fabricConnection) {
    fabricConnection.gateway.close();
    fabricConnection.grpcClient.close();
    fabricConnection = null;
    console.log('[Fabric] Disconnected');
  }
}

module.exports = {
  submitSuratToBlockchain,
  verifySuratFromBlockchain,
  getSuratHistory,
  updateSuratStatus,
  disconnect,
};
ENDFABSVC

# --- 6.7 middleware/auth.js ---
log "Menulis middleware/auth.js..."
cat > middleware/auth.js << 'ENDAUTH'
const jwt = require('jsonwebtoken');
require('dotenv').config();

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token tidak ditemukan' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token tidak valid atau expired' });
  }
}

function adminOnly(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Hanya admin yang bisa mengakses' });
  }
  next();
}

function akademikOnly(req, res, next) {
  if (req.user.role !== 'akademik' && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Hanya akademik/admin yang bisa mengakses' });
  }
  next();
}

module.exports = { authMiddleware, adminOnly, akademikOnly };
ENDAUTH

# --- 6.8 routes/blockchain.js ---
log "Menulis routes/blockchain.js..."
cat > routes/blockchain.js << 'ENDBC'
const express = require('express');
const router = express.Router();
const { authMiddleware, adminOnly } = require('../middleware/auth');
const fabricService = require('../services/fabricService');
const { generateDocumentHash } = require('../services/hashService');
const { mobileDB } = require('../config/database');
const { QueryTypes } = require('sequelize');

// POST /api/blockchain/submit/:suratId
// Admin klinik submit hash surat sakit ke blockchain
router.post('/submit/:suratId', authMiddleware, adminOnly, async (req, res) => {
  const { suratId } = req.params;

  try {
    const [surat] = await mobileDB.query(
      `SELECT ss.*, rm.diagnosa, rm.dokter, rm.keluhan, rm.tindakan,
              m.nama, m.nim
       FROM surat_sakit ss
       JOIN rekam_medis rm ON ss.rekam_medis_id = rm.id
       JOIN mahasiswa m ON ss.mahasiswa_id = m.id
       WHERE ss.id = :suratId`,
      { replacements: { suratId }, type: QueryTypes.SELECT }
    );

    if (!surat) {
      return res.status(404).json({ error: 'Surat sakit tidak ditemukan' });
    }

    if (surat.hash_blockchain) {
      return res.status(400).json({
        error: 'Surat ini sudah memiliki hash blockchain',
        hash: surat.hash_blockchain,
      });
    }

    const documentHash = generateDocumentHash(surat);

    const metadata = {
      mahasiswaId: surat.mahasiswa_id,
      nim: surat.nim,
      nama: surat.nama,
      dokter: surat.dokter,
      diagnosa: surat.diagnosa,
      tanggalMulai: surat.tanggal_mulai,
      tanggalSelesai: surat.tanggal_selesai,
    };

    const blockchainResult = await fabricService.submitSuratToBlockchain(
      suratId,
      documentHash,
      metadata
    );

    await mobileDB.query(
      `UPDATE surat_sakit
       SET hash_blockchain = :hash, updated_at = NOW()
       WHERE id = :suratId`,
      { replacements: { hash: documentHash, suratId } }
    );

    res.json({
      success: true,
      message: 'Hash berhasil disimpan ke blockchain',
      data: {
        suratId,
        documentHash,
        transactionId: blockchainResult.transactionId,
      },
    });
  } catch (error) {
    console.error('[API] Error submit to blockchain:', error);
    res.status(500).json({ error: 'Gagal submit ke blockchain', detail: error.message });
  }
});

// GET /api/blockchain/verify/:suratId
// Verifikasi keaslian surat sakit via blockchain
router.get('/verify/:suratId', async (req, res) => {
  const { suratId } = req.params;

  try {
    const [surat] = await mobileDB.query(
      `SELECT * FROM surat_sakit WHERE id = :suratId`,
      { replacements: { suratId }, type: QueryTypes.SELECT }
    );

    if (!surat) {
      return res.status(404).json({ error: 'Surat sakit tidak ditemukan' });
    }

    if (!surat.hash_blockchain) {
      return res.status(400).json({
        verified: false,
        status: 'NOT_REGISTERED',
        message: 'Surat ini belum terdaftar di blockchain',
      });
    }

    const blockchainData = await fabricService.verifySuratFromBlockchain(suratId);

    const isValid = blockchainData.documentHash === surat.hash_blockchain;

    const now = new Date();
    const endDate = new Date(surat.tanggal_selesai);
    const isExpired = now > endDate;

    let status = 'VALID';
    if (!isValid) status = 'INVALID';
    else if (isExpired) status = 'EXPIRED';

    res.json({
      verified: isValid,
      status,
      message: status === 'VALID'
        ? 'Surat keterangan sakit ASLI dan terverifikasi di blockchain'
        : status === 'EXPIRED'
          ? 'Surat asli tapi sudah melewati masa berlaku'
          : 'Hash tidak cocok — dokumen kemungkinan telah diubah',
      data: {
        suratId,
        hashMySQL: surat.hash_blockchain,
        hashBlockchain: blockchainData.documentHash,
        tanggalMulai: surat.tanggal_mulai,
        tanggalSelesai: surat.tanggal_selesai,
      },
    });
  } catch (error) {
    console.error('[API] Error verify:', error);
    res.status(500).json({ error: 'Gagal verifikasi', detail: error.message });
  }
});

// POST /api/blockchain/verify-qr
// Verifikasi via QR Code scan (dari mobile app)
router.post('/verify-qr', async (req, res) => {
  const { suratId, hash } = req.body;

  if (!suratId || !hash) {
    return res.status(400).json({ error: 'suratId dan hash diperlukan' });
  }

  try {
    const blockchainData = await fabricService.verifySuratFromBlockchain(suratId);
    const isValid = blockchainData.documentHash === hash;

    res.json({
      verified: isValid,
      status: isValid ? 'VALID' : 'INVALID',
      message: isValid
        ? 'Dokumen Valid — Surat keterangan sakit terverifikasi di blockchain'
        : 'Dokumen Tidak Valid — Hash tidak cocok',
    });
  } catch (error) {
    res.json({
      verified: false,
      status: 'NOT_FOUND',
      message: 'Surat tidak ditemukan di blockchain',
    });
  }
});

// GET /api/blockchain/history/:suratId
// Audit trail — riwayat transaksi surat di blockchain
router.get('/history/:suratId', authMiddleware, async (req, res) => {
  const { suratId } = req.params;

  try {
    const history = await fabricService.getSuratHistory(suratId);
    res.json({ suratId, history });
  } catch (error) {
    console.error('[API] Error get history:', error);
    res.status(500).json({ error: 'Gagal mengambil riwayat', detail: error.message });
  }
});

module.exports = router;
ENDBC

# --- 6.9 routes/suratSakit.js ---
log "Menulis routes/suratSakit.js..."
cat > routes/suratSakit.js << 'ENDSS'
const express = require('express');
const router = express.Router();
const { authMiddleware, adminOnly, akademikOnly } = require('../middleware/auth');
const { mobileDB } = require('../config/database');
const { QueryTypes } = require('sequelize');
const QRCode = require('qrcode');

// GET /api/surat-sakit — Daftar semua surat sakit
router.get('/', authMiddleware, async (req, res) => {
  try {
    const suratList = await mobileDB.query(
      `SELECT ss.*, rm.diagnosa, rm.dokter, m.nama, m.nim
       FROM surat_sakit ss
       JOIN rekam_medis rm ON ss.rekam_medis_id = rm.id
       JOIN mahasiswa m ON ss.mahasiswa_id = m.id
       ORDER BY ss.created_at DESC`,
      { type: QueryTypes.SELECT }
    );

    res.json({ data: suratList });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/surat-sakit/:id — Detail surat sakit
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const [surat] = await mobileDB.query(
      `SELECT ss.*, rm.diagnosa, rm.dokter, rm.keluhan, rm.tindakan, rm.catatan,
              m.nama, m.nim, m.fakultas, m.jurusan, m.email
       FROM surat_sakit ss
       JOIN rekam_medis rm ON ss.rekam_medis_id = rm.id
       JOIN mahasiswa m ON ss.mahasiswa_id = m.id
       WHERE ss.id = :id`,
      { replacements: { id: req.params.id }, type: QueryTypes.SELECT }
    );

    if (!surat) {
      return res.status(404).json({ error: 'Surat tidak ditemukan' });
    }

    res.json({ data: surat });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/surat-sakit/:id/qrcode — Generate QR Code
router.get('/:id/qrcode', authMiddleware, async (req, res) => {
  try {
    const [surat] = await mobileDB.query(
      `SELECT id, hash_blockchain FROM surat_sakit WHERE id = :id`,
      { replacements: { id: req.params.id }, type: QueryTypes.SELECT }
    );

    if (!surat || !surat.hash_blockchain) {
      return res.status(400).json({
        error: 'Surat belum terdaftar di blockchain. Submit hash terlebih dahulu.',
      });
    }

    const qrData = JSON.stringify({
      suratId: surat.id,
      hash: surat.hash_blockchain,
      verifyUrl: `https://dipoverify.undip.ac.id/verify/${surat.id}`,
    });

    const qrImage = await QRCode.toDataURL(qrData, {
      errorCorrectionLevel: 'H',
      width: 300,
      margin: 2,
    });

    res.json({
      suratId: surat.id,
      hash: surat.hash_blockchain,
      qrCode: qrImage,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /api/surat-sakit/:id/approve — Akademik approve surat
router.put('/:id/approve', authMiddleware, akademikOnly, async (req, res) => {
  try {
    await mobileDB.query(
      `UPDATE surat_sakit
       SET status = 'terverifikasi', verified_at = NOW(), updated_at = NOW()
       WHERE id = :id`,
      { replacements: { id: req.params.id } }
    );

    res.json({ success: true, message: 'Surat sakit berhasil diverifikasi' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /api/surat-sakit/:id/reject — Akademik reject surat
router.put('/:id/reject', authMiddleware, akademikOnly, async (req, res) => {
  try {
    await mobileDB.query(
      `UPDATE surat_sakit
       SET status = 'ditolak', updated_at = NOW()
       WHERE id = :id`,
      { replacements: { id: req.params.id } }
    );

    res.json({ success: true, message: 'Surat sakit ditolak' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
ENDSS

# --- 6.10 server.js ---
log "Menulis server.js..."
cat > server.js << 'ENDSERVER'
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { testConnections } = require('./config/database');
const fabricService = require('./services/fabricService');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Routes
const blockchainRoutes = require('./routes/blockchain');
const suratSakitRoutes = require('./routes/suratSakit');

app.use('/api/blockchain', blockchainRoutes);
app.use('/api/surat-sakit', suratSakitRoutes);

// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    service: 'DipoVerify Backend',
    timestamp: new Date().toISOString(),
    fabric: {
      channel: process.env.FABRIC_CHANNEL_NAME,
      chaincode: process.env.FABRIC_CHAINCODE_NAME,
    },
  });
});

// Error Handler
app.use((err, req, res, next) => {
  console.error('[Server] Error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start
async function startServer() {
  await testConnections();

  app.listen(PORT, () => {
    console.log('');
    console.log('========================================');
    console.log(` DipoVerify Backend running on port ${PORT}`);
    console.log(` Health: http://localhost:${PORT}/api/health`);
    console.log('========================================');
    console.log('');
  });
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n[Server] Shutting down...');
  await fabricService.disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await fabricService.disconnect();
  process.exit(0);
});

startServer().catch(console.error);
ENDSERVER

# =================================================================
# PART 7: INSTALL NPM DEPENDENCIES
# =================================================================
echo ""
echo "=========================================="
echo "  PART 7: Install npm dependencies"
echo "=========================================="

cd $BACKEND_DIR
log "Menjalankan npm install..."
npm install

# =================================================================
# PART 8: VERIFIKASI SEMUA FILE
# =================================================================
echo ""
echo "=========================================="
echo "  PART 8: Verifikasi File Backend"
echo "=========================================="

log "Struktur folder backend:"
find $BACKEND_DIR -not -path "*/node_modules/*" -not -path "*/.git/*" | head -30

echo ""
log "Cek isi .env (domain harus medchain.id):"
grep "FABRIC_DOMAIN" $BACKEND_DIR/.env

echo ""
log "Cek crypto-config path:"
CRYPTO_CHECK="$PROJECT_DIR/crypto-config/peerOrganizations/klinik.medchain.id/peers/peer0.klinik.medchain.id/tls/ca.crt"
if [ -f "$CRYPTO_CHECK" ]; then
  log "Crypto config VALID — path klinik.medchain.id ditemukan"
else
  warn "Crypto config path tidak ditemukan: $CRYPTO_CHECK"
  warn "Cek apakah crypto-config sudah di-generate dengan domain medchain.id"
  echo "Coba jalankan: ls ~/Capstone/crypto-config/peerOrganizations/"
fi

# =================================================================
# SELESAI
# =================================================================
echo ""
echo -e "${GREEN}==========================================================${NC}"
echo -e "${GREEN} Setup backend selesai!${NC}"
echo -e "${GREEN}==========================================================${NC}"
echo ""
echo "  Database:"
echo "    - dipoverify (website)    : OK"
echo "    - medical_blockchain (mobile) : OK"
echo "    - User: dipoverify / Pass: dipoverify123"
echo ""
echo "  Backend:"
echo "    - Semua file di ~/Capstone/backend/"
echo "    - Domain Fabric: medchain.id"
echo ""
echo "  Langkah selanjutnya:"
echo "    1. Pastikan Fabric network running: docker ps"
echo "    2. Jalankan backend:"
echo "       cd ~/Capstone/backend"
echo "       npm run dev"
echo "    3. Test health: curl http://localhost:3001/api/health"
echo ""
echo -e "${YELLOW}  PENTING: Sesuaikan nama fungsi chaincode di${NC}"
echo -e "${YELLOW}  services/fabricService.js dengan chaincode kamu!${NC}"
echo -e "${YELLOW}  (CreateSuratSakit, QuerySuratSakit, dll)${NC}"
echo ""
