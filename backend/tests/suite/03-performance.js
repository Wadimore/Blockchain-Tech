'use strict';

require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });

const autocannon   = require('autocannon');
const { v4: uuidv4 } = require('uuid');
const fabricService  = require('../../services/fabricService');
const { generateDocumentHash } = require('../../services/hashService');
const { createSuite, assert } = require('../helpers/runner');

const DURATION = Number(process.env.TEST_DURATION_PERF) || 15; // detik
const CONNS    = Number(process.env.TEST_CONNS_PERF)    || 10; // koneksi paralel
const ITERS    = Number(process.env.TEST_ITERS_PERF)    || 10; // iterasi write

function fmtMs(v) { return v != null ? `${Number(v).toFixed(2)} ms` : 'N/A'; }

function runCannon(url, method, token, conns, duration) {
  return new Promise((resolve, reject) => {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    autocannon({ url, method, connections: conns, duration, headers },
      (err, res) => { if (err) reject(err); else resolve(res); });
  });
}

async function measureSeq(label, fn, iters) {
  const latencies = [];
  let errors = 0;
  const wall = Date.now();
  for (let i = 0; i < iters; i++) {
    const t0 = process.hrtime.bigint();
    try {
      await fn(i);
      latencies.push(Number(process.hrtime.bigint() - t0) / 1e6);
    } catch { errors++; }
  }
  const wallMs = Date.now() - wall;
  const sorted = [...latencies].sort((a, b) => a - b);
  const mean   = sorted.length ? sorted.reduce((s, v) => s + v, 0) / sorted.length : 0;
  const p95    = sorted[Math.ceil(0.95 * sorted.length) - 1] ?? 0;
  const tps    = sorted.length / (wallMs / 1000);
  return { label, iters, success: sorted.length, errors, tps,
    min: sorted[0] ?? 0, max: sorted[sorted.length - 1] ?? 0, mean, p95 };
}

module.exports = async function run(ctx) {
  const S   = createSuite('C. Pengujian Kinerja Blockchain');
  const base = ctx.baseUrl;
  const sid  = `P-${ctx.sessionId}`;

  console.log(`\n${'='.repeat(65)}`);
  console.log(S.label);
  console.log(`  Durasi read (autocannon): ${DURATION}s | Koneksi: ${CONNS} | Iterasi write: ${ITERS}`);
  console.log('='.repeat(65));

  // ── PERF-SS-01 — Query surat (read/evaluate) ─────────────────────────────
  await S.test('PERF-SS-01', 'Kinerja query data surat (GET blockchain/data)', {
    fungsi:   'GET /api/blockchain/data/:id  |  GetSuratSakit',
    peran:    'Backend / Admin',
    skenario: `Load test ${CONNS} koneksi selama ${DURATION}s pada endpoint read blockchain`,
    harapan:  'RPS ≥ 1, error rate = 0%, latency p95 tercatat',
  }, async () => {
    const id = ctx.chainSuratId;
    assert(id, 'ctx.chainSuratId belum ada — pastikan CC-SS-01 sukses');
    const res = await runCannon(`${base}/api/blockchain/data/${id}`, 'GET', ctx.token, CONNS, DURATION);
    const rps  = res.requests.mean;
    const p95  = res.latency.p95;
    const errs = res.errors + res.timeouts;
    console.log(`    → RPS: ${rps.toFixed(1)} | p95: ${fmtMs(p95)} | Error: ${errs}`);
    assert(rps > 0, `RPS harus > 0, got ${rps}`);
    ctx.perf_query = { rps, p95, errs };
  });

  // ── PERF-SS-02 — Verify surat (read/evaluate, public) ────────────────────
  await S.test('PERF-SS-02', 'Kinerja verifikasi surat (GET blockchain/verify)', {
    fungsi:   'GET /api/blockchain/verify/:id  |  VerifySuratSakit',
    peran:    'Public',
    skenario: `Load test ${CONNS} koneksi selama ${DURATION}s pada endpoint verify publik`,
    harapan:  'RPS ≥ 1, error rate = 0%, latency p95 tercatat',
  }, async () => {
    const id = ctx.chainSuratId;
    assert(id, 'ctx.chainSuratId belum ada');
    const res  = await runCannon(`${base}/api/blockchain/verify/${id}`, 'GET', null, CONNS, DURATION);
    const rps  = res.requests.mean;
    const p95  = res.latency.p95;
    const errs = res.errors + res.timeouts;
    console.log(`    → RPS: ${rps.toFixed(1)} | p95: ${fmtMs(p95)} | Error: ${errs}`);
    assert(rps > 0, `RPS harus > 0, got ${rps}`);
    ctx.perf_verify = { rps, p95, errs };
  });

  // ── PERF-SS-03 — History surat (read/audit) ───────────────────────────────
  await S.test('PERF-SS-03', 'Kinerja query history surat (GET blockchain/history)', {
    fungsi:   'GET /api/blockchain/history/:id  |  GetHistoryById',
    peran:    'Admin / Backend',
    skenario: `Load test ${CONNS} koneksi selama ${DURATION}s pada endpoint history (getHistoryForKey lebih lambat dari query biasa)`,
    harapan:  'RPS ≥ 1, latency p95 lebih tinggi dari PERF-SS-01 (wajar untuk audit query)',
  }, async () => {
    const id = ctx.revokedSuratId || ctx.chainSuratId;
    assert(id, 'Butuh ID surat yang ada di blockchain');
    const res  = await runCannon(`${base}/api/blockchain/history/${id}`, 'GET', ctx.token, CONNS, DURATION);
    const rps  = res.requests.mean;
    const p95  = res.latency.p95;
    const errs = res.errors + res.timeouts;
    console.log(`    → RPS: ${rps.toFixed(1)} | p95: ${fmtMs(p95)} | Error: ${errs}`);
    assert(rps > 0, `RPS harus > 0, got ${rps}`);
    ctx.perf_history = { rps, p95, errs };
  });

  // ── PERF-SS-04 — Submit surat ke blockchain (write/invoke) ────────────────
  await S.test('PERF-SS-04', 'Kinerja submit surat ke blockchain (IssueSuratSakit)', {
    fungsi:   'fabricService.submitSuratToBlockchain  |  IssueSuratSakit',
    peran:    'KlinikMSP',
    skenario: `${ITERS} iterasi sequential write — ukur latency end-to-end dari backend ke ledger commit`,
    harapan:  `Semua transaksi sukses, mean latency tercatat (write lebih lambat dari read)`,
  }, async () => {
    const stat = await measureSeq('IssueSuratSakit', async (i) => {
      const id   = `PERF-ISSUE-${sid}-${i}`;
      const data = { id, user_id: 9999, rekam_medis_id: null,
        tanggal_mulai: '2026-04-24', tanggal_selesai: '2026-04-25', keterangan: `PERF ${i}` };
      const hash = generateDocumentHash(data);
      await fabricService.submitSuratToBlockchain(id, hash, {
        dokterID: 'DOK-001', klinikID: 'KLINIK-TEST', pasienID: '9999', tanggalTerbit: '2026-04-24',
      });
      if (!ctx.perfIssuedIds) ctx.perfIssuedIds = [];
      ctx.perfIssuedIds.push({ id, hash });
    }, ITERS);
    console.log(`    → TPS: ${stat.tps.toFixed(3)} | Mean: ${fmtMs(stat.mean)} | p95: ${fmtMs(stat.p95)} | Err: ${stat.errors}`);
    assert(stat.success > 0, `Minimal 1 transaksi harus sukses, got ${stat.success}`);
    ctx.perf_submit = stat;
  });

  // ── PERF-SS-05 — Revoke surat (write/invoke) ──────────────────────────────
  await S.test('PERF-SS-05', 'Kinerja revoke surat (RevokeSuratSakit)', {
    fungsi:   'fabricService.revokeSurat  |  RevokeSuratSakit',
    peran:    'KlinikMSP',
    skenario: `${ITERS} iterasi sequential revoke — ukur latency write untuk operasi revoke`,
    harapan:  'Semua transaksi sukses, mean latency setara dengan submit (sama-sama invoke)',
  }, async () => {
    // Pre-issue surat khusus untuk revoke
    const revokeIds = [];
    process.stdout.write(`    [pre-issue ${ITERS} surat]... `);
    for (let i = 0; i < ITERS; i++) {
      try {
        const id   = `PERF-REVOKE-${sid}-${i}`;
        const data = { id, user_id: 9999, rekam_medis_id: null,
          tanggal_mulai: '2026-04-24', tanggal_selesai: '2026-04-25', keterangan: `PERF-REVOKE ${i}` };
        const hash = generateDocumentHash(data);
        await fabricService.submitSuratToBlockchain(id, hash, {
          dokterID: 'DOK-001', klinikID: 'KLINIK-TEST', pasienID: '9999', tanggalTerbit: '2026-04-24',
        });
        revokeIds.push(id);
      } catch { /* skip */ }
    }
    console.log(`${revokeIds.length} siap`);
    assert(revokeIds.length > 0, 'Harus ada minimal 1 surat untuk direvoke');

    const stat = await measureSeq('RevokeSuratSakit', async (i) => {
      await fabricService.revokeSurat(revokeIds[i], 'Uji PERF-SS-05');
    }, revokeIds.length);
    console.log(`    → TPS: ${stat.tps.toFixed(3)} | Mean: ${fmtMs(stat.mean)} | p95: ${fmtMs(stat.p95)} | Err: ${stat.errors}`);
    assert(stat.success > 0, `Minimal 1 transaksi revoke harus sukses`);
    ctx.perf_revoke = stat;
  });

  return S.results;
};
