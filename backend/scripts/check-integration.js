'use strict';

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const http  = require('http');
const https = require('https');

let passed  = 0;
let failed  = 0;
let skipped = 0;

function pass(n, label) {
  console.log(`[${n}/6] ✅ PASS — ${label}`);
  passed++;
}

function fail(n, label, hint) {
  console.log(`[${n}/6] ❌ FAIL — ${label}`);
  if (hint) console.log(`       Hint: ${hint}`);
  failed++;
}

function skip(n, label) {
  console.log(`[${n}/6] ⚠️  SKIP — ${label}`);
  skipped++;
}

function warn(label) {
  console.log(`       ⚠️  WARN — ${label}`);
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function httpGet(url, timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith('https') ? https : http;
    const req = lib.get(url, (res) => {
      res.resume(); // consume response body so socket is released
      resolve(res.statusCode);
    });
    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error('timeout'));
    });
    req.on('error', reject);
  });
}

function isNotFoundError(msg) {
  const lower = String(msg).toLowerCase();
  return lower.includes('not found') || lower.includes('does not exist') ||
         lower.includes('tidak ditemukan');
}

function isNetworkError(msg) {
  const lower = String(msg).toLowerCase();
  return lower.includes('unavailable') || lower.includes('econnrefused') ||
         lower.includes('enotfound')   || lower.includes('timeout')      ||
         lower.includes('enoent')      || lower.includes('no such file') ||
         lower.includes('connect')     || lower.includes('failed to connect');
}

// ── Check 1: MySQL ────────────────────────────────────────────────────────────
async function check1() {
  console.log('\n[1/6] MySQL — menguji koneksi database...');
  try {
    const db = require('../config/database');
    await db.query('SELECT 1');
    pass(1, 'MySQL terhubung');
  } catch (err) {
    fail(1, `MySQL gagal: ${err.message}`,
      'Pastikan DB_HOST, DB_USER, DB_PASS, DB_NAME di .env sudah benar dan MySQL sedang berjalan.');
  }
}

// ── Check 2: Fabric peer endpoint ────────────────────────────────────────────
async function check2() {
  console.log('\n[2/6] Fabric peer endpoint — memeriksa konfigurasi...');
  const endpoint = process.env.FABRIC_PEER_ENDPOINT_KLINIK;
  if (!endpoint) {
    skip(2, 'FABRIC_PEER_ENDPOINT_KLINIK belum diisi di .env. Set setelah Fabric network running.');
    return;
  }
  const valid = /^[\w.-]+:\d+$/.test(endpoint);
  if (valid) {
    pass(2, `FABRIC_PEER_ENDPOINT_KLINIK format valid: ${endpoint}`);
  } else {
    fail(2, `FABRIC_PEER_ENDPOINT_KLINIK format tidak valid: ${endpoint}`,
      'Format yang benar: host:port, contoh: localhost:7051');
  }
}

// ── Check 3: Chaincode reachable ──────────────────────────────────────────────
async function check3() {
  console.log('\n[3/6] Chaincode — menguji akses ke ledger...');
  if (!process.env.FABRIC_PEER_ENDPOINT_KLINIK) {
    skip(3, 'FABRIC_PEER_ENDPOINT_KLINIK belum diisi di .env. Set setelah Fabric network running.');
    return;
  }
  try {
    const fabricService = require('../services/fabricService');
    await fabricService.getSuratFromBlockchain('HEALTH-CHECK-ID-000');
    pass(3, 'Chaincode merespons (ID ada di ledger)');
  } catch (err) {
    const msg = String(err.message || err);
    if (isNotFoundError(msg)) {
      pass(3, 'Chaincode dapat diakses (ID tidak ada di ledger — respons normal)');
    } else if (isNetworkError(msg)) {
      fail(3, `Chaincode tidak bisa diakses: ${msg}`,
        'Pastikan Fabric network running dan chaincode ter-install di channel medchannel.');
    } else {
      fail(3, `Chaincode error tidak dikenal: ${msg}`,
        'Pastikan peer sudah join channel dan chaincode ter-install.');
    }
  }
}

// ── Check 4: Environment variables ───────────────────────────────────────────
async function check4() {
  console.log('\n[4/6] Environment variables — memeriksa kelengkapan .env...');

  const requiredVars = ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASS', 'JWT_SECRET'];
  const fabricVars   = [
    'FABRIC_DOMAIN', 'FABRIC_CRYPTO_PATH',
    'FABRIC_CHANNEL_NAME', 'FABRIC_CHAINCODE_NAME',
    'FABRIC_MSP_ID_KLINIK', 'FABRIC_PEER_ENDPOINT_KLINIK',
    'FABRIC_MSP_ID_AKADEMIK', 'FABRIC_PEER_ENDPOINT_AKADEMIK',
    'FABRIC_MSP_ID_DOKTER', 'FABRIC_PEER_ENDPOINT_DOKTER',
  ];

  const missingRequired = requiredVars.filter((k) => !process.env[k]);
  const missingFabric   = fabricVars.filter((k) => !process.env[k]);

  if (missingRequired.length > 0) {
    fail(4, `Variable wajib tidak ada: ${missingRequired.join(', ')}`,
      `Tambahkan ke .env: ${missingRequired.join(', ')}`);
    return;
  }

  pass(4, 'DB vars dan JWT_SECRET lengkap');

  if (missingFabric.length > 0) {
    warn(`FABRIC vars belum lengkap: ${missingFabric.join(', ')}. Set setelah Fabric running.`);
  } else {
    console.log('       ✅ Semua FABRIC vars tersedia');
  }
}

// ── Check 5: Route syntax ─────────────────────────────────────────────────────
async function check5() {
  console.log('\n[5/6] Route syntax — memuat routes tanpa error...');
  const errors = [];
  for (const route of ['../routes/index.js', '../routes/blockchain.js']) {
    try {
      require(route);
    } catch (err) {
      errors.push(`${route}: ${err.message}`);
    }
  }
  if (errors.length === 0) {
    pass(5, 'routes/index.js dan routes/blockchain.js berhasil dimuat');
  } else {
    fail(5, `Route gagal dimuat:\n       ${errors.join('\n       ')}`, null);
  }
}

// ── Check 6: Dead code tidak aktif ────────────────────────────────────────────
async function check6() {
  console.log('\n[6/6] Dead code — memeriksa routes/suratSakit dan routes/auth di server.js...');
  const fs   = require('fs');
  const path = require('path');
  const serverPath = path.resolve(__dirname, '../server.js');
  const source = fs.readFileSync(serverPath, 'utf8');

  // Hapus komentar (baris // dan blok /* */) lalu cari require() aktif
  const noLineComments  = source.replace(/\/\/[^\n]*/g, '');
  const noBlockComments = noLineComments.replace(/\/\*[\s\S]*?\*\//g, '');

  const deadRoutes = ['routes/suratSakit', 'routes/auth'];
  const found = deadRoutes.filter((r) =>
    new RegExp(`require\\s*\\(\\s*['"\`][^'"\`]*${r.replace('/', '\\/')}[^'"\`]*['"\`]\\s*\\)`).test(noBlockComments)
  );

  if (found.length === 0) {
    pass(6, 'Tidak ada require() aktif untuk routes/suratSakit atau routes/auth di server.js');
  } else {
    fail(6, `Ditemukan require() aktif untuk: ${found.join(', ')} di server.js`,
      'Hapus atau komentari baris require() tersebut di server.js karena sudah digantikan routes/index.js.');
  }
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  console.log('========================================');
  console.log(' DipoVerify — Integration Check');
  console.log('========================================');

  await check1();
  await check2();
  await check3();
  await check4();
  await check5();
  await check6();

  const ran   = passed + failed;
  const total = ran + skipped;
  const skipNote = skipped > 0 ? ` (${skipped} skipped — Fabric belum dikonfigurasi)` : '';
  console.log('\n========================================');
  if (failed === 0) {
    console.log(`[RESULT] ${passed}/${total} checks passed${skipNote}. ✅ Project siap untuk demo.`);
  } else {
    console.log(`[RESULT] ${passed}/${total} checks passed${skipNote}. ❌ Selesaikan item yang FAIL sebelum demo.`);
  }
  console.log('========================================\n');

  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('[CHECK ERROR]', err.message);
  process.exit(1);
});
