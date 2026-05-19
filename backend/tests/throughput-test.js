'use strict';

/**
 * Throughput Test — Backend HTTP API
 *
 * Measures requests/second, latency percentiles, and error rate for
 * key REST endpoints at multiple concurrency levels.
 *
 * Usage:
 *   node tests/throughput-test.js
 *
 * Environment variables (override via .env or shell):
 *   TEST_BASE_URL        — default: http://localhost:3001
 *   TEST_ADMIN_USERNAME  — username admin (default: admin)
 *   TEST_ADMIN_PASSWORD  — password admin (default: Demo1234!)
 *   TEST_DURATION        — seconds per run (default: 30)
 *   TEST_CONCURRENCY     — comma-separated levels (default: 10,50,100)
 */

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const autocannon = require('autocannon');
const https = require('https');
const http  = require('http');
const fs    = require('fs');
const path  = require('path');

const BASE_URL   = process.env.TEST_BASE_URL        || 'http://localhost:3001';
const USERNAME   = process.env.TEST_ADMIN_USERNAME  || 'admin';
const PASSWORD   = process.env.TEST_ADMIN_PASSWORD  || 'Demo1234!';
const DURATION   = Number(process.env.TEST_DURATION) || 30;
const CONC_LEVELS = (process.env.TEST_CONCURRENCY || '10,50,100')
  .split(',').map(Number);

// ── Endpoints under test ─────────────────────────────────────────────────────
const ENDPOINTS = [
  { label: 'GET /web/mahasiswa',   path: '/api/web/mahasiswa',   method: 'GET' },
  { label: 'GET /web/pasien',      path: '/api/web/pasien',      method: 'GET' },
  { label: 'GET /web/surat-sakit', path: '/api/web/surat-sakit', method: 'GET' },
  { label: 'GET /web/reservasi',   path: '/api/web/reservasi',   method: 'GET' },
  { label: 'GET /web/user',        path: '/api/web/user',        method: 'GET' },
];

// ── Helpers ───────────────────────────────────────────────────────────────────
function httpPost(urlStr, body) {
  return new Promise((resolve, reject) => {
    const url    = new URL(urlStr);
    const data   = JSON.stringify(body);
    const lib    = url.protocol === 'https:' ? https : http;
    const req    = lib.request(
      {
        hostname: url.hostname,
        port:     url.port || (url.protocol === 'https:' ? 443 : 80),
        path:     url.pathname,
        method:   'POST',
        headers:  { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) },
      },
      (res) => {
        let raw = '';
        res.on('data', (c) => (raw += c));
        res.on('end', () => {
          try { resolve(JSON.parse(raw)); }
          catch { reject(new Error(`Non-JSON response: ${raw.slice(0, 200)}`)); }
        });
      }
    );
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

async function getToken() {
  // Website login uses { username, password } and returns { token, ... }
  const res = await httpPost(`${BASE_URL}/api/web/auth/login`, { username: USERNAME, password: PASSWORD });
  const token = res.token || res.data?.token || res.accessToken;
  if (!token) throw new Error(`Login gagal — response: ${JSON.stringify(res).slice(0, 200)}`);
  return token;
}

function runAutocannon(url, method, token, connections, duration) {
  return new Promise((resolve, reject) => {
    const instance = autocannon({
      url,
      method,
      connections,
      duration,
      headers: { Authorization: `Bearer ${token}` },
      setupClient(client) {
        client.setHeadersAndBody(
          { Authorization: `Bearer ${token}` },
          ''
        );
      },
    }, (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
    autocannon.track(instance, { renderProgressBar: false });
  });
}

function fmtMs(val) {
  return val == null ? 'N/A' : `${val.toFixed(2)} ms`;
}

function row(cols) {
  return cols.map((c, i) => String(c).padEnd([28, 8, 14, 14, 14, 14, 10][i] ?? 14)).join(' | ');
}

function printTable(results) {
  const header = row(['Endpoint', 'Conc.', 'RPS', 'p50 lat.', 'p95 lat.', 'p99 lat.', 'Errors']);
  const sep    = '-'.repeat(header.length);
  console.log('\n' + sep);
  console.log(header);
  console.log(sep);
  for (const r of results) {
    console.log(row([
      r.endpoint,
      r.connections,
      r.rps.toFixed(1),
      fmtMs(r.latency_p50),
      fmtMs(r.latency_p95),
      fmtMs(r.latency_p99),
      r.errors,
    ]));
  }
  console.log(sep + '\n');
}

function saveCsv(results, outFile) {
  const header = 'endpoint,connections,rps,latency_p50_ms,latency_p95_ms,latency_p99_ms,errors\n';
  const lines  = results.map((r) =>
    [r.endpoint, r.connections, r.rps.toFixed(2),
      r.latency_p50?.toFixed(2) ?? '',
      r.latency_p95?.toFixed(2) ?? '',
      r.latency_p99?.toFixed(2) ?? '',
      r.errors].join(',')
  );
  fs.writeFileSync(outFile, header + lines.join('\n'));
  console.log(`Hasil disimpan ke: ${outFile}`);
}

// ── Main ──────────────────────────────────────────────────────────────────────
(async () => {
  console.log(`\n=== Throughput Test — ${BASE_URL} ===`);
  console.log(`Durasi per run : ${DURATION}s`);
  console.log(`Concurrency    : ${CONC_LEVELS.join(', ')}`);
  console.log(`Endpoints      : ${ENDPOINTS.length}`);

  let token;
  try {
    process.stdout.write('\nLogin... ');
    token = await getToken();
    console.log('OK\n');
  } catch (err) {
    console.error(`\nERROR: ${err.message}`);
    process.exit(1);
  }

  const allResults = [];
  const totalRuns  = ENDPOINTS.length * CONC_LEVELS.length;
  let runNo = 0;

  for (const ep of ENDPOINTS) {
    for (const conc of CONC_LEVELS) {
      runNo++;
      const url = `${BASE_URL}${ep.path}`;
      process.stdout.write(`[${runNo}/${totalRuns}] ${ep.label} (conc=${conc})... `);

      try {
        const res = await runAutocannon(url, ep.method, token, conc, DURATION);
        const entry = {
          endpoint:     ep.label,
          connections:  conc,
          rps:          res.requests.mean,
          latency_p50:  res.latency.p50,
          latency_p95:  res.latency.p95,
          latency_p99:  res.latency.p99,
          errors:       res.errors + res.timeouts,
        };
        allResults.push(entry);
        console.log(`${entry.rps.toFixed(1)} RPS, p95=${fmtMs(entry.latency_p95)}`);
      } catch (err) {
        console.error(`GAGAL — ${err.message}`);
        allResults.push({
          endpoint: ep.label, connections: conc,
          rps: 0, latency_p50: null, latency_p95: null, latency_p99: null, errors: -1,
        });
      }
    }
  }

  printTable(allResults);

  const outFile = path.join(__dirname, `throughput-result-${Date.now()}.csv`);
  saveCsv(allResults, outFile);
})();
