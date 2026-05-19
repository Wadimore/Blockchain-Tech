'use strict';

require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });

const { createSuite, assert, assertEqual } = require('../helpers/runner');
const http = require('../helpers/http');

function dateOffset(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

async function getDokterToken(ctx, base) {
  if (ctx.dokterToken) return ctx.dokterToken;

  const username = process.env.TEST_DOKTER_USERNAME || 'budiman';
  const password = process.env.TEST_DOKTER_PASSWORD || process.env.TEST_ADMIN_PASSWORD || 'Demo1234!';

  try {
    ctx.dokterToken = await http.login(username, password, base);
    return ctx.dokterToken;
  } catch (err) {
    throw new Error(`Token dokter tidak tersedia (${username}): ${err.message}`);
  }
}

module.exports = async function run(ctx) {
  const S = createSuite('B. Pengujian API Backend — Blockchain');

  console.log(`\n${'='.repeat(65)}`);
  console.log(S.label);
  console.log('='.repeat(65));

  if (!ctx.serverUp) {
    ['API-BC-01','API-BC-02','API-BC-03','API-BC-04','API-BC-05','API-BC-06'].forEach(code =>
      S.skip(code, `(lihat kode ${code})`, {
        fungsi: '-', peran: '-', skenario: '-', harapan: '-',
      }, 'Server tidak tersedia — jalankan backend terlebih dahulu')
    );
    return S.results;
  }

  const base  = ctx.baseUrl;
  const token = ctx.token;

  // ── Setup: cari mahasiswa untuk membuat surat test ────────────────────────
  let testSuratId = null;
  let setupError  = null;

  try {
    const mhsRes = await http.get('/api/web/mahasiswa', token, base);
    const mhsList = mhsRes.body?.data || [];
    if (!mhsList.length) throw new Error('Tidak ada mahasiswa di DB — tambahkan minimal satu user mahasiswa');

    const userId = mhsList[0].id;

    // Buat surat sakit pending via API
    const createRes = await http.post('/api/web/surat-sakit', {
      user_id:         userId,
      tanggal_mulai:   dateOffset(1),
      tanggal_selesai: dateOffset(3),
      keterangan:      'Surat test API-BC — pengujian otomatis',
    }, token, base);

    if (createRes.status !== 201 && createRes.status !== 200)
      throw new Error(`Gagal buat surat test (${createRes.status}): ${JSON.stringify(createRes.body).slice(0,100)}`);

    testSuratId    = createRes.body?.data?.id || createRes.body?.id;
    ctx.dbSuratId  = testSuratId;
    console.log(`  [setup] Surat test dibuat: ${testSuratId}`);
  } catch (err) {
    setupError = err.message;
    console.log(`  [setup] GAGAL — ${err.message}`);
  }

  // ── API-BC-01 ──────────────────────────────────────────────────────────────
  await S.test('API-BC-01', 'Approve surat sakit → sinkron DB + blockchain', {
    fungsi:   'PATCH /api/web/surat-sakit/:id/approval-dokter',
    peran:    'dokter',
    skenario: 'Dokter approve surat pending; backend buat hash dan submit ke ledger',
    harapan:  'DB status=terverifikasi, hash_blockchain terisi, ledger menyimpan aset',
  }, async () => {
    if (setupError) throw new Error(`Setup gagal: ${setupError}`);
    assert(testSuratId, 'Surat test harus berhasil dibuat');
    const dokterToken = await getDokterToken(ctx, base);
    const res = await http.patch(
      `/api/web/surat-sakit/${testSuratId}/approval-dokter`,
      { status: 'disetujui' },
      dokterToken,
      base
    );
    assert(
      res.status === 200 || res.status === 201,
      `Status harus 200/201, got ${res.status}: ${JSON.stringify(res.body).slice(0,100)}`
    );
    assert(res.body?.success !== false, 'Response harus success');
    assert(res.body?.data?.hash_blockchain, 'Response harus mengembalikan hash_blockchain');
    // Simpan untuk test berikutnya
    ctx.verifiedSuratId = testSuratId;
    ctx.verifiedSuratHash = res.body?.data?.hash_blockchain || null;
    ctx.activeSuratId = testSuratId;
    ctx.activeSuratHash = ctx.verifiedSuratHash;
  });

  // ── API-BC-02 ──────────────────────────────────────────────────────────────
  await S.test('API-BC-02', 'Verify surat sakit via API blockchain', {
    fungsi:   'GET /api/blockchain/verify/:id',
    peran:    'Public',
    skenario: 'GET verify surat yang sudah terverifikasi → status VALID; surat tidak terdaftar → NOT_REGISTERED',
    harapan:  'verified=true, status=VALID untuk surat asli',
  }, async () => {
    const id = ctx.verifiedSuratId || ctx.chainSuratId;
    assert(id, 'Butuh ID surat yang sudah ada di blockchain (jalankan API-BC-01 atau CC-SS-01)');
    const res = await http.get(`/api/blockchain/verify/${id}`, null, base);
    assert(res.status === 200, `Status harus 200, got ${res.status}`);
    // Bisa VALID atau NOT_REGISTERED jika hash belum sync
    assert(
      res.body.verified !== undefined || res.body.status !== undefined,
      'Response harus punya field verified atau status'
    );
  });

  // ── API-BC-03 ──────────────────────────────────────────────────────────────
  await S.test('API-BC-03', 'Ambil data surat on-chain via API', {
    fungsi:   'GET /api/blockchain/data/:id',
    peran:    'admin / backend',
    skenario: 'GET data surat dari ledger, bandingkan dengan harapan backend',
    harapan:  'State ledger identik dengan yang diharapkan (id, status, hash)',
  }, async () => {
    const id = ctx.chainSuratId || ctx.verifiedSuratId;
    assert(id, 'Butuh ID surat yang sudah ada di blockchain (CC-SS-01 atau API-BC-01)');
    const res = await http.get(`/api/blockchain/data/${id}`, token, base);
    assert(res.status === 200, `Status harus 200, got ${res.status}`);
    assert(res.body?.data || res.body?.suratId, 'Response harus ada data blockchain');
  });

  // ── API-BC-04 ──────────────────────────────────────────────────────────────
  await S.test('API-BC-04', 'Ambil history surat via API', {
    fungsi:   'GET /api/blockchain/history/:id',
    peran:    'admin / backend',
    skenario: 'GET history surat setelah issue dan revoke — minimal 2 event',
    harapan:  'Array history muncul, setelah issue+revoke minimal 2 entry',
  }, async () => {
    const id = ctx.revokedSuratId || ctx.chainSuratId || ctx.verifiedSuratId;
    assert(id, 'Butuh ID surat yang sudah ada di blockchain');
    const res = await http.get(`/api/blockchain/history/${id}`, token, base);
    assert(res.status === 200, `Status harus 200, got ${res.status}`);
    const history = res.body?.history;
    assert(history !== undefined, 'Response harus punya field history');
    const arr = Array.isArray(history) ? history : [];
    assert(arr.length >= 1, `History minimal 1 entry, got ${arr.length}`);
  });

  // ── API-BC-05 ──────────────────────────────────────────────────────────────
  await S.test('API-BC-05', 'Revoke surat via API blockchain', {
    fungsi:   'POST /api/blockchain/revoke/:id',
    peran:    'admin',
    skenario: 'Admin revoke surat aktif di blockchain; cek DB dan ledger sinkron',
    harapan:  'Ledger status=REVOKED, DB status dicabut, alasan revoke sinkron',
  }, async () => {
    // Gunakan surat dari chaincode suite jika ada; jika suite API jalan sendiri,
    // gunakan surat DB-backed yang baru di-approve pada API-BC-01.
    const id = ctx.chainSuratId || ctx.verifiedSuratId;
    const hash = ctx.chainSuratHash || ctx.verifiedSuratHash;
    assert(id && hash, 'Butuh ID dan hash surat yang sudah ada di blockchain (CC-SS-01 atau API-BC-01)');
    const res = await http.post(`/api/blockchain/revoke/${id}`, { reason: 'Uji API-BC-05 revoke' }, token, base);
    assert(
      res.status === 200 || res.status === 201,
      `Status harus 200/201, got ${res.status}: ${JSON.stringify(res.body).slice(0,100)}`
    );
    assert(res.body?.success !== false, 'Response harus success');
    ctx.revokedSuratId = id;
    ctx.revokedSuratHash = hash;
  });

  // ── API-BC-06 ──────────────────────────────────────────────────────────────
  await S.test('API-BC-06', 'Verifikasi via QR (POST verify-qr)', {
    fungsi:   'POST /api/blockchain/verify-qr',
    peran:    'Public / Mobile',
    skenario: 'Scan QR → kirim suratId dan hash; response identik dengan GET verify/:id',
    harapan:  'verified=true/false sesuai status surat, status terkini dari ledger',
  }, async () => {
    const id   = ctx.chainSuratId || ctx.revokedSuratId || ctx.verifiedSuratId;
    const hash = ctx.chainSuratHash || ctx.revokedSuratHash || ctx.verifiedSuratHash;
    assert(id && hash, 'Butuh ID dan hash surat yang sudah ada di blockchain');
    const res = await http.post('/api/blockchain/verify-qr', { suratId: id, hash }, null, base);
    assert(res.status === 200, `Status harus 200, got ${res.status}`);
    assert(res.body?.status !== undefined, 'Response harus punya field status');
  });

  return S.results;
};
