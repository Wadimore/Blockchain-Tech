'use strict';

// ── SkipTest sentinel ─────────────────────────────────────────────────────────
// Lempar ini di dalam fn() untuk mengubah GAGAL menjadi SKIP
class SkipTest extends Error {
  constructor(reason) { super(reason); this.isSkip = true; }
}

// ── Assertions ────────────────────────────────────────────────────────────────
function assert(condition, message) {
  if (!condition) throw new Error(message || 'Assertion gagal');
}

function assertEqual(actual, expected, message) {
  if (actual !== expected)
    throw new Error(message || `Diharapkan "${expected}", didapat "${actual}"`);
}

function assertNotEqual(actual, unexpected, message) {
  if (actual === unexpected)
    throw new Error(message || `Nilai tidak boleh "${unexpected}"`);
}

function assertIncludes(collection, item, message) {
  const ok = Array.isArray(collection)
    ? collection.includes(item)
    : String(collection).includes(item);
  if (!ok) throw new Error(message || `Tidak mengandung "${item}"`);
}

function assertMatch(str, regex, message) {
  if (!regex.test(String(str)))
    throw new Error(message || `"${str}" tidak cocok pola ${regex}`);
}

// ── Suite factory ─────────────────────────────────────────────────────────────
function createSuite(label) {
  const results = [];

  async function test(code, name, meta, fn) {
    // meta: { fungsi, peran, skenario, harapan }
    process.stdout.write(`  [${code}] ${name}... `);
    const start = Date.now();
    try {
      await fn();
      const ms = Date.now() - start;
      results.push({ code, name, ...meta, actual: 'Sesuai harapan', status: 'LULUS', ms });
      console.log(`LULUS (${ms}ms)`);
    } catch (err) {
      const ms = Date.now() - start;
      if (err.isSkip) {
        results.push({ code, name, ...meta, actual: err.message, status: 'SKIP', ms: 0 });
        console.log(`SKIP — ${err.message}`);
      } else {
        results.push({ code, name, ...meta, actual: err.message.slice(0, 120), status: 'GAGAL', ms });
        console.log(`GAGAL — ${err.message.slice(0, 90)}`);
      }
    }
  }

  function skip(code, name, meta, reason) {
    console.log(`  [${code}] ${name}... SKIP`);
    results.push({ code, name, ...meta, actual: reason, status: 'SKIP', ms: 0 });
  }

  return { label, test, skip, results };
}

// ── Report helpers ────────────────────────────────────────────────────────────
function printSummary(allResults) {
  const lulus = allResults.filter(r => r.status === 'LULUS').length;
  const gagal = allResults.filter(r => r.status === 'GAGAL').length;
  const skip  = allResults.filter(r => r.status === 'SKIP').length;

  const line = (cols, widths) =>
    cols.map((c, i) => String(c ?? '').slice(0, widths[i]).padEnd(widths[i])).join(' | ');

  const W = [10, 36, 8, 8];
  const sep = W.map(w => '-'.repeat(w)).join('-+-');

  console.log('\n' + '='.repeat(sep.length));
  console.log('RINGKASAN HASIL PENGUJIAN');
  console.log('='.repeat(sep.length));
  console.log(line(['Kode', 'Nama', 'Status', 'Durasi'], W));
  console.log(sep);
  for (const r of allResults) {
    console.log(line([r.code, r.name, r.status, r.ms ? `${r.ms}ms` : '-'], W));
  }
  console.log(sep);
  console.log(`\nTotal: ${allResults.length}  |  LULUS: ${lulus}  |  GAGAL: ${gagal}  |  SKIP: ${skip}\n`);
}

function saveCsv(allResults, outPath) {
  const fs   = require('fs');
  const rows = [
    'Kode Tes,Nama,Fungsi / Endpoint,Peran,Skenario,Hasil yang Diharapkan,Hasil Pengujian,Status,Durasi (ms)',
    ...allResults.map(r =>
      [r.code, r.name, r.fungsi ?? '', r.peran ?? '', r.skenario ?? '',
        r.harapan ?? '', r.actual ?? '', r.status, r.ms ?? 0]
        .map(v => `"${String(v).replace(/"/g, '""')}"`)
        .join(',')
    ),
  ];
  fs.writeFileSync(outPath, rows.join('\n'));
  console.log(`Laporan CSV disimpan ke: ${outPath}`);
}

module.exports = {
  assert, assertEqual, assertNotEqual, assertIncludes, assertMatch,
  createSuite, printSummary, saveCsv, SkipTest,
};
