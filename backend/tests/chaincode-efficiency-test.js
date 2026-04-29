'use strict';

/**
 * Chaincode Efficiency Test — Hyperledger Fabric
 *
 * Mengukur latency (ms) dan throughput (TPS) untuk setiap operasi
 * chaincode: IssueSuratSakit, GetSuratSakit, VerifySuratSakit,
 * GetHistoryById, RevokeSuratSakit.
 *
 * Usage:
 *   node tests/chaincode-efficiency-test.js
 *
 * Env vars:
 *   TEST_ITERATIONS   — iterasi per operasi (default: 10)
 *   TEST_WARMUP       — iterasi pemanasan sebelum ukur (default: 2)
 *   TEST_FABRIC_ORG   — org Fabric (default: 'klinik')
 */

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const { v4: uuidv4 }            = require('uuid');
const fabricService              = require('../services/fabricService');
const { generateDocumentHash }  = require('../services/hashService');
const fs                         = require('fs');
const path                       = require('path');

const ITERATIONS = Number(process.env.TEST_ITERATIONS) || 10;
const WARMUP     = Number(process.env.TEST_WARMUP)     || 2;
const ORG        = process.env.TEST_FABRIC_ORG         || 'klinik';

// ── Stats helpers ─────────────────────────────────────────────────────────────
function stats(samples) {
  if (!samples.length) return { min: 0, max: 0, mean: 0, p95: 0, p99: 0 };
  const sorted = [...samples].sort((a, b) => a - b);
  const sum    = sorted.reduce((a, b) => a + b, 0);
  const pct    = (p) => sorted[Math.ceil((p / 100) * sorted.length) - 1];
  return {
    min:  sorted[0],
    max:  sorted[sorted.length - 1],
    mean: sum / sorted.length,
    p95:  pct(95),
    p99:  pct(99),
  };
}

async function measure(fn) {
  const start  = process.hrtime.bigint();
  const result = await fn();
  const end    = process.hrtime.bigint();
  return { latencyMs: Number(end - start) / 1_000_000, result };
}

// ── Test runner ───────────────────────────────────────────────────────────────
// fn menerima satu integer `i` sebagai kunci iterasi.
// Warmup  : i = 0 .. warmup-1
// Pengukuran: i = warmup .. warmup+iterations-1
// Ini memastikan ID yang dipakai warmup dan pengukuran TIDAK pernah sama,
// sehingga blockchain tidak menolak transaksi duplicate/already-revoked.
async function runScenario(label, fn, iterations, warmup) {
  process.stdout.write(`  ${label}: pemanasan(${warmup})... `);

  for (let i = 0; i < warmup; i++) {
    try { await fn(i); } catch { /* abaikan error warmup */ }
  }

  const latencies = [];
  let   errors    = 0;

  process.stdout.write(`ukur(${iterations})... `);
  const wallStart = Date.now();

  // mulai dari `warmup` bukan 0, sehingga index tidak tumpang-tindih dengan warmup
  for (let i = warmup; i < warmup + iterations; i++) {
    try {
      const { latencyMs } = await measure(() => fn(i));
      latencies.push(latencyMs);
    } catch {
      errors++;
    }
  }

  const wallMs = Date.now() - wallStart;
  const s      = stats(latencies);
  const tps    = latencies.length / (wallMs / 1000);

  console.log(`selesai. ${latencies.length}/${iterations} sukses`);

  return { label, iterations, success: latencies.length, errors, tps, ...s };
}

// ── Format output ─────────────────────────────────────────────────────────────
function colW(widths) {
  return (cols) => cols.map((c, i) => String(c).padEnd(widths[i] ?? 12)).join(' | ');
}

function printTable(results) {
  const fmt    = colW([28, 5, 5, 8, 10, 10, 10, 10, 10]);
  const header = fmt(['Operasi', 'Suk.', 'Err.', 'TPS', 'Min(ms)', 'Max(ms)', 'Mean(ms)', 'p95(ms)', 'p99(ms)']);
  const sep    = '-'.repeat(header.length);

  console.log('\n' + sep);
  console.log(header);
  console.log(sep);
  for (const r of results) {
    console.log(fmt([
      r.label,
      r.success,
      r.errors,
      r.tps.toFixed(2),
      r.min.toFixed(2),
      r.max.toFixed(2),
      r.mean.toFixed(2),
      r.p95.toFixed(2),
      r.p99.toFixed(2),
    ]));
  }
  console.log(sep + '\n');
}

function saveCsv(results, outFile) {
  const header = 'operasi,iterasi,sukses,error,tps,min_ms,max_ms,mean_ms,p95_ms,p99_ms\n';
  const lines  = results.map((r) =>
    [r.label, r.iterations, r.success, r.errors,
      r.tps.toFixed(4), r.min.toFixed(2), r.max.toFixed(2),
      r.mean.toFixed(2), r.p95.toFixed(2), r.p99.toFixed(2)].join(',')
  );
  fs.writeFileSync(outFile, header + lines.join('\n'));
  console.log(`Hasil disimpan ke: ${outFile}`);
}

// ── Main ──────────────────────────────────────────────────────────────────────
(async () => {
  console.log('\n=== Chaincode Efficiency Test ===');
  console.log(`Org        : ${ORG}`);
  console.log(`Iterasi    : ${ITERATIONS}  |  Warmup: ${WARMUP}`);

  // Buat satu ID unik untuk sesi pengujian ini
  const sessionId  = uuidv4();
  const testSurats = [];  // { id, hash }
  const results    = [];

  // ── 1. IssueSuratSakit (write — submitTransaction) ────────────────────────
  console.log('\n[1/5] IssueSuratSakit');
  const issueResult = await runScenario(
    'IssueSuratSakit',
    async (i) => {
      const suratId   = `TEST-${sessionId}-${i}`;
      const suratData = {
        id:              suratId,
        user_id:         9999,
        rekam_medis_id:  null,
        tanggal_mulai:   new Date().toISOString().slice(0, 10),
        tanggal_selesai: new Date(Date.now() + 86_400_000).toISOString().slice(0, 10),
        keterangan:      `Pengujian efisiensi chaincode iterasi ${i}`,
      };
      const hash = generateDocumentHash(suratData);
      await fabricService.submitSuratToBlockchain(
        suratId, hash,
        { dokterID: 'DOK-001', klinikID: 'KLINIK-TEST', pasienID: '9999',
          tanggalTerbit: suratData.tanggal_mulai },
        ORG
      );
      testSurats.push({ id: suratId, hash });
    },
    ITERATIONS, WARMUP
  );
  results.push(issueResult);

  // Pastikan ada data untuk operasi read berikutnya
  if (!testSurats.length) {
    console.error('\nTidak ada surat berhasil diterbitkan — skip operasi read/verify/history/revoke.');
    printTable(results);
    process.exit(1);
  }

  // ── 2. GetSuratSakit (read — evaluateTransaction) ─────────────────────────
  console.log('\n[2/5] GetSuratSakit');
  results.push(await runScenario(
    'GetSuratSakit',
    async (i) => {
      const { id } = testSurats[i % testSurats.length];
      return fabricService.getSuratFromBlockchain(id, ORG);
    },
    ITERATIONS, WARMUP
  ));

  // ── 3. VerifySuratSakit (read — evaluateTransaction) ─────────────────────
  console.log('\n[3/5] VerifySuratSakit');
  results.push(await runScenario(
    'VerifySuratSakit',
    async (i) => {
      const { id, hash } = testSurats[i % testSurats.length];
      return fabricService.verifySuratFromBlockchain(id, hash, ORG);
    },
    ITERATIONS, WARMUP
  ));

  // ── 4. GetHistoryById (read — evaluateTransaction) ────────────────────────
  console.log('\n[4/5] GetHistoryById');
  results.push(await runScenario(
    'GetHistoryById',
    async (i) => {
      const { id } = testSurats[i % testSurats.length];
      return fabricService.getSuratHistory(id, ORG);
    },
    ITERATIONS, WARMUP
  ));

  // ── 5. RevokeSuratSakit (write — submitTransaction) ───────────────────────
  console.log('\n[5/5] RevokeSuratSakit');
  // Pre-issue sejumlah WARMUP + ITERATIONS surat agar setiap iterasi
  // (warmup maupun pengukuran) mendapat surat unik yang belum pernah direvoke.
  const revokeSurats = [];
  const preIter = WARMUP + ITERATIONS;
  process.stdout.write(`  [pre-issue ${preIter} surat untuk revoke]... `);
  for (let i = 0; i < preIter; i++) {
    try {
      const rid  = `REVOKE-${sessionId}-${i}`;
      const rdat = {
        id: rid, user_id: 9999, rekam_medis_id: null,
        tanggal_mulai: new Date().toISOString().slice(0, 10),
        tanggal_selesai: new Date(Date.now() + 86_400_000).toISOString().slice(0, 10),
        keterangan: `Revoke test ${i}`,
      };
      const rh = generateDocumentHash(rdat);
      await fabricService.submitSuratToBlockchain(
        rid, rh,
        { dokterID: 'DOK-001', klinikID: 'KLINIK-TEST', pasienID: '9999',
          tanggalTerbit: rdat.tanggal_mulai },
        ORG
      );
      revokeSurats.push(rid);
    } catch { /* skip jika gagal */ }
  }
  console.log(`${revokeSurats.length} siap`);

  if (revokeSurats.length > WARMUP) {
    results.push(await runScenario(
      'RevokeSuratSakit',
      async (i) => {
        // i sudah di-offset oleh runScenario: warmup pakai 0..WARMUP-1,
        // pengukuran pakai WARMUP..WARMUP+ITERATIONS-1 — semua index unik.
        const rid = revokeSurats[i % revokeSurats.length];
        return fabricService.revokeSurat(rid, 'Uji revoke efisiensi chaincode', ORG);
      },
      ITERATIONS, WARMUP
    ));
  }

  // ── Output ────────────────────────────────────────────────────────────────
  printTable(results);

  const outFile = path.join(__dirname, `chaincode-result-${Date.now()}.csv`);
  saveCsv(results, outFile);

  await fabricService.disconnect();
  process.exit(0);
})().catch((err) => {
  console.error('\nFATAL:', err.message || err);
  process.exit(1);
});
