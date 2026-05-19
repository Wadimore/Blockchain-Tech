'use strict';

/**
 * run-all.js — Master Test Runner
 *
 * Menjalankan seluruh suite pengujian secara berurutan:
 *   A. Smart Contract / Chaincode   (CC-SS-01..13)
 *   B. API Backend Blockchain        (API-BC-01..06)
 *   C. Kinerja                       (PERF-SS-01..05)
 *   D. Keamanan                      (SEC-SS-01..08)
 *   E. Integrasi On-Chain vs Off-Chain (INT-SS-01..04)
 *   F. Verifikasi Publik / QR        (PUB-SS-01..04)
 *   G. Safety                        (SAF-SS-01..04)
 *
 * Usage:
 *   node tests/run-all.js
 *   node tests/run-all.js --suite chaincode
 *   node tests/run-all.js --suite api,security,safety
 *
 * Env vars:
 *   TEST_BASE_URL        — default: http://localhost:3001
 *   TEST_ADMIN_USERNAME  — default: admin
 *   TEST_ADMIN_PASSWORD  — default: Demo1234!
 *   TEST_DOKTER_USERNAME — default: budiman
 *   TEST_DOKTER_PASSWORD — default: TEST_ADMIN_PASSWORD
 *   TEST_DURATION_PERF   — detik untuk load test (default: 15)
 *   TEST_CONNS_PERF      — koneksi autocannon (default: 10)
 *   TEST_ITERS_PERF      — iterasi write test (default: 10)
 */

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const path           = require('path');
const fs             = require('fs');
const { v4: uuidv4 } = require('uuid');
const fabricService  = require('../services/fabricService');
const httpClient     = require('./helpers/http');
const { printSummary, saveCsv } = require('./helpers/runner');

const BASE_URL  = process.env.TEST_BASE_URL       || 'http://localhost:3001';
const USERNAME  = process.env.TEST_ADMIN_USERNAME  || 'admin';
const PASSWORD  = process.env.TEST_ADMIN_PASSWORD  || 'Demo1234!';
const DOKTER_USERNAME = process.env.TEST_DOKTER_USERNAME || 'budiman';
const DOKTER_PASSWORD = process.env.TEST_DOKTER_PASSWORD || PASSWORD;

// ── Filter suite dari argumen CLI ─────────────────────────────────────────────
const filterArg = process.argv.find(a => a.startsWith('--suite=') || a === '--suite');
const filterVal = filterArg
  ? (filterArg.includes('=') ? filterArg.split('=')[1] : process.argv[process.argv.indexOf('--suite') + 1])
  : null;
const FILTER = filterVal ? filterVal.toLowerCase().split(',').map(s => s.trim()) : null;

const SUITES = [
  { key: 'chaincode',    label: 'A', file: './suite/01-chaincode'    },
  { key: 'api',          label: 'B', file: './suite/02-api-backend'  },
  { key: 'performance',  label: 'C', file: './suite/03-performance'  },
  { key: 'security',     label: 'D', file: './suite/04-security'     },
  { key: 'integration',  label: 'E', file: './suite/05-integration'  },
  { key: 'qr',           label: 'F', file: './suite/06-qr-public'    },
  { key: 'safety',       label: 'G', file: './suite/07-safety'       },
];

// ── Main ─────────────────────────────────────────────────────────────────────
(async () => {
  console.log('\n' + '█'.repeat(65));
  console.log('  MASTER TEST RUNNER — Sistem Surat Sakit Blockchain');
  console.log('█'.repeat(65));
  console.log(`  Base URL   : ${BASE_URL}`);
  console.log(`  Username   : ${USERNAME}`);
  console.log(`  Dokter     : ${DOKTER_USERNAME}`);
  console.log(`  Session ID : ${(ctx => ctx)(null)}`);
  console.log(`  Filter     : ${FILTER ? FILTER.join(', ') : 'semua suite'}`);
  console.log('');

  // ── Shared context ────────────────────────────────────────────────────────
  const ctx = {
    baseUrl:    BASE_URL,
    sessionId:  uuidv4(),
    serverUp:   false,
    token:      null,
    dokterToken:null,
    // Chaincode test state
    chainSuratId:    null,
    chainSuratHash:  null,
    revokedSuratId:  null,
    revokedSuratHash:null,
    // API test state
    dbSuratId:       null,
    verifiedSuratId: null,
    verifiedSuratHash: null,
    activeSuratId: null,
    activeSuratHash: null,
    qrActiveSuratId: null,
    qrActiveSuratHash: null,
    qrActiveSuratFromDb: false,
    dbModified:      false,
  };

  console.log(`  Session ID : ${ctx.sessionId}\n`);

  // ── Cek server ────────────────────────────────────────────────────────────
  process.stdout.write('Cek server... ');
  ctx.serverUp = await httpClient.checkServer(BASE_URL);
  console.log(ctx.serverUp ? `UP (${BASE_URL})` : 'TIDAK TERSEDIA — API suite akan di-skip');

  // ── Login ─────────────────────────────────────────────────────────────────
  if (ctx.serverUp) {
    process.stdout.write('Login admin... ');
    try {
      ctx.token = await httpClient.login(USERNAME, PASSWORD, BASE_URL);
      console.log('OK');
    } catch (err) {
      console.log(`GAGAL — ${err.message}`);
      console.log('  Beberapa test yang butuh auth akan gagal.\n');
    }

    process.stdout.write('Login dokter... ');
    try {
      ctx.dokterToken = await httpClient.login(DOKTER_USERNAME, DOKTER_PASSWORD, BASE_URL);
      console.log('OK');
    } catch (err) {
      console.log(`GAGAL — ${err.message}`);
      console.log('  Test approval dokter akan gagal jika token dokter tidak tersedia.\n');
    }
  }

  // ── Jalankan suite ────────────────────────────────────────────────────────
  const allResults = [];

  for (const suite of SUITES) {
    if (FILTER && !FILTER.includes(suite.key) && !FILTER.includes(suite.label.toLowerCase())) {
      console.log(`\n[SKIP suite ${suite.label}: ${suite.key}]`);
      continue;
    }
    try {
      const runSuite = require(path.join(__dirname, suite.file));
      const results  = await runSuite(ctx);
      allResults.push(...(results || []));
    } catch (err) {
      console.error(`\n[ERROR suite ${suite.label}] ${err.message}`);
    }
  }

  // ── Ringkasan & Laporan ───────────────────────────────────────────────────
  printSummary(allResults);

  const ts      = Date.now();
  const csvPath = path.join(__dirname, `test-report-${ts}.csv`);
  saveCsv(allResults, csvPath);

  // ── Disconnect Fabric ─────────────────────────────────────────────────────
  try {
    await fabricService.disconnect();
  } catch { /* abaikan jika tidak tersambung */ }

  const gagal = allResults.filter(r => r.status === 'GAGAL').length;
  process.exit(gagal > 0 ? 1 : 0);
})();
