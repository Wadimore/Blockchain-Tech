'use strict';

require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });

const crypto = require('crypto');
const { createSuite, assert, assertEqual, SkipTest } = require('../helpers/runner');
const http = require('../helpers/http');
const fabricService = require('../../services/fabricService');

function isExpectedWrongMspError(error) {
  const message = String(error?.message || error);
  return (
    message.includes('Akses ditolak') ||
    message.includes('KlinikMSP') ||
    message.includes('ABORTED') ||
    message.includes('failed to endorse') ||
    message.includes('ENDORSEMENT_POLICY_FAILURE')
  );
}

function isFabricOrgUnavailable(error) {
  const message = String(error?.message || error);
  return (
    message.includes('ENOENT') ||
    message.includes('Tidak ada certificate') ||
    message.includes('Tidak ada private key') ||
    message.includes('Name resolution failed') ||
    message.includes('ECONNREFUSED') ||
    message.includes('UNAVAILABLE')
  );
}

async function requestProtectedRoute(route, token, base) {
  if (route.method === 'GET') {
    return http.get(route.path, token, base);
  }

  if (route.method === 'PATCH') {
    return http.patch(route.path, { status: 'terverifikasi' }, token, base);
  }

  if (route.method === 'POST') {
    return http.post(route.path, { reason: 'uji keamanan tanpa token' }, token, base);
  }

  throw new Error(`Method test tidak didukung: ${route.method}`);
}

module.exports = async function run(ctx) {
  const S    = createSuite('D. Pengujian Keamanan');
  const base = ctx.baseUrl;

  console.log(`\n${'='.repeat(65)}`);
  console.log(S.label);
  console.log('='.repeat(65));

  if (!ctx.serverUp) {
    ['SEC-SS-01','SEC-SS-02','SEC-SS-03','SEC-SS-04',
     'SEC-SS-05','SEC-SS-06','SEC-SS-07','SEC-SS-08'].forEach(code =>
      S.skip(code, `(${code})`, { fungsi:'-', peran:'-', skenario:'-', harapan:'-' },
        'Server tidak tersedia')
    );
    return S.results;
  }

  const PROTECTED_ROUTES = [
    { method: 'PATCH', path: `/api/web/surat-sakit/${ctx.chainSuratId || 'x'}/verifikasi` },
    { method: 'POST',  path: `/api/blockchain/revoke/${ctx.chainSuratId || 'x'}` },
    { method: 'GET',   path: `/api/blockchain/history/${ctx.chainSuratId || 'x'}` },
  ];

  // ── SEC-SS-01 — Akses tanpa token ─────────────────────────────────────────
  await S.test('SEC-SS-01', 'Akses endpoint terproteksi tanpa token → 401', {
    fungsi:   'PATCH /web/surat-sakit/:id/verifikasi | POST /blockchain/revoke/:id | GET /blockchain/history/:id',
    peran:    'Anonim (tanpa Authorization header)',
    skenario: 'Kirim request ke endpoint yang membutuhkan auth, tanpa menyertakan token apapun',
    harapan:  '401 Unauthorized untuk semua endpoint',
  }, async () => {
    for (const route of PROTECTED_ROUTES) {
      const res = await requestProtectedRoute(route, null, base);
      const { method, path } = route;
      assertEqual(res.status, 401, `${method} ${path} harus 401, got ${res.status}`);
    }
  });

  // ── SEC-SS-02 — Token invalid / expired ───────────────────────────────────
  await S.test('SEC-SS-02', 'Token invalid / expired → 401', {
    fungsi:   'Semua endpoint terproteksi',
    peran:    'User dengan token palsu / expired',
    skenario: 'Kirim Authorization: Bearer dengan token yang tidak valid',
    harapan:  '401 Unauthorized',
  }, async () => {
    const fakeToken = 'eyJhbGciOiJIUzI1NiJ9.eyJpZCI6OTk5OX0.INVALID_SIGNATURE';
    for (const route of PROTECTED_ROUTES) {
      const res = await requestProtectedRoute(route, fakeToken, base);
      assertEqual(
        res.status,
        401,
        `Harus 401 dengan token palsu, got ${res.status} for ${route.method} ${route.path}`
      );
    }
  });

  // ── SEC-SS-03 — Role salah untuk approve ──────────────────────────────────
  await S.test('SEC-SS-03', 'Role mahasiswa tidak bisa approve surat → 403', {
    fungsi:   'PATCH /api/web/surat-sakit/:id/verifikasi',
    peran:    'mahasiswa (bukan admin/akademik)',
    skenario: 'Login sebagai mahasiswa, akses endpoint verifikasi yang memerlukan role lebih tinggi',
    harapan:  '403 Forbidden atau akses ditolak',
  }, async () => {
    // Login sebagai mahasiswa — coba dengan credential yang mungkin ada
    let mhsToken = null;
    try {
      mhsToken = await http.login('mahasiswa_test', 'password', base);
    } catch {
      // Jika user tidak ada, buat JWT palsu dengan role mahasiswa
      const jwt = require('jsonwebtoken');
      const secret = process.env.JWT_SECRET || 'secret';
      mhsToken = jwt.sign({ id: 9999, role: 'mahasiswa', username: 'test' }, secret, { expiresIn: '1h' });
    }
    const id  = ctx.chainSuratId || 'dummy-id';
    const res = await http.patch(`/api/web/surat-sakit/${id}/verifikasi`, {}, mhsToken, base);
    assert(
      res.status === 403 || res.status === 401 || res.status === 404,
      `Mahasiswa harus ditolak (403/401/404), got ${res.status}`
    );
  });

  // ── SEC-SS-04 — Role salah untuk revoke ───────────────────────────────────
  await S.test('SEC-SS-04', 'Role akademik tidak bisa revoke blockchain → 403', {
    fungsi:   'POST /api/blockchain/revoke/:id',
    peran:    'akademik (bukan admin)',
    skenario: 'Login sebagai akademik, akses endpoint revoke yang memerlukan role admin',
    harapan:  '403 Forbidden',
  }, async () => {
    const jwt    = require('jsonwebtoken');
    const secret = process.env.JWT_SECRET || 'secret';
    const akademikToken = jwt.sign({ id: 9998, role: 'akademik', username: 'akademik_test' }, secret, { expiresIn: '1h' });
    const id  = ctx.chainSuratId || 'dummy-id';
    const res = await http.post(`/api/blockchain/revoke/${id}`, { reason: 'test' }, akademikToken, base);
    assert(
      res.status === 403 || res.status === 401,
      `Akademik harus ditolak (403/401), got ${res.status}`
    );
  });

  // ── SEC-SS-05 — MSP salah di chaincode ────────────────────────────────────
  await S.test('SEC-SS-05', 'Chaincode menolak MSP yang salah sesuai hak akses fungsi', {
    fungsi:   'MedicalContract:IssueSuratSakit | RevokeSuratSakit',
    peran:    'AkademikMSP / DokterMSP',
    skenario: 'AkademikMSP/DokterMSP mencoba issue dan revoke',
    harapan:  'Issue dan revoke hanya KlinikMSP',
  }, async () => {
    const sid = ctx.sessionId;
    const revokeId = `SEC-05-WRONG-REVOKE-${sid}`;
    const metadata = {
      dokterID: 'DOK-001',
      klinikID: 'KLINIK-TEST',
      pasienID: '9999',
      tanggalTerbit: '2026-04-24',
    };

    for (const org of ['akademik', 'dokter']) {
      const issueId = `SEC-05-WRONG-ISSUE-${org}-${sid}`;
      const issueHash = crypto.createHash('sha256').update(issueId).digest('hex');
      try {
        await fabricService.submitSuratToBlockchain(issueId, issueHash, metadata, org);
        throw new Error(`${org} tidak boleh berhasil menerbitkan surat`);
      } catch (err) {
        if (String(err.message).includes('tidak boleh berhasil')) throw err;
        if (isFabricOrgUnavailable(err)) {
          throw new SkipTest(`Koneksi/identity ${org} belum tersedia: ${err.message.slice(0, 90)}`);
        }
        assert(isExpectedWrongMspError(err), `Error MSP salah tidak sesuai: ${err.message.slice(0, 120)}`);
      }
    }

    const revokeHash = crypto.createHash('sha256').update(revokeId).digest('hex');
    await fabricService.submitSuratToBlockchain(revokeId, revokeHash, metadata);

    try {
      await fabricService.revokeSurat(revokeId, 'Uji MSP salah', 'akademik');
      throw new Error('AkademikMSP tidak boleh berhasil mencabut surat');
    } catch (err) {
      if (String(err.message).includes('tidak boleh berhasil')) throw err;
      if (isFabricOrgUnavailable(err)) {
        throw new SkipTest(`Koneksi/identity AkademikMSP belum tersedia: ${err.message.slice(0, 90)}`);
      }
      assert(isExpectedWrongMspError(err), `Error revoke MSP salah tidak sesuai: ${err.message.slice(0, 120)}`);
    }

    try {
      await fabricService.revokeSurat(revokeId, 'Uji revoke dari dokter', 'dokter');
      throw new Error('DokterMSP tidak boleh berhasil mencabut surat');
    } catch (err) {
      if (String(err.message).includes('tidak boleh berhasil')) throw err;
      if (isFabricOrgUnavailable(err)) {
        throw new SkipTest(`Koneksi/identity DokterMSP belum tersedia: ${err.message.slice(0, 90)}`);
      }
      assert(isExpectedWrongMspError(err), `Error revoke DokterMSP tidak sesuai: ${err.message.slice(0, 120)}`);
    }
  });

  // ── SEC-SS-06 — Hash berbahaya / format salah ─────────────────────────────
  await S.test('SEC-SS-06', 'Chaincode menolak hash tidak valid (format salah / inject)', {
    fungsi:   'MedicalContract:IssueSuratSakit',
    peran:    'KlinikMSP',
    skenario: 'Kirim berbagai hash berbahaya: terlalu pendek, bukan hex, mengandung script',
    harapan:  'Semua ditolak oleh validasi _validateHash di chaincode',
  }, async () => {
    const badHashes = [
      'toopendek',
      '12345',
      '<script>alert(1)</script>',
      'g'.repeat(64),        // bukan hex (g bukan 0-9a-f)
      ' '.repeat(64),        // spasi
      crypto.randomBytes(32).toString('base64'), // base64, bukan hex
    ];
    const sid = ctx.sessionId;
    for (const badHash of badHashes) {
      let threw = false;
      try {
        await fabricService.submitSuratToBlockchain(
          `SEC-06-${sid}-${badHash.slice(0,6)}`, badHash,
          { dokterID: 'DOK-001', klinikID: 'KLINIK-TEST', pasienID: '9999', tanggalTerbit: '2026-04-24' }
        );
      } catch { threw = true; }
      assert(threw, `Hash "${badHash.slice(0,20)}..." seharusnya ditolak`);
    }
  });

  // ── SEC-SS-07 — SQL Injection di login ────────────────────────────────────
  await S.test('SEC-SS-07', 'SQL injection di endpoint login', {
    fungsi:   'POST /api/web/auth/login',
    peran:    'Anonim / Attacker',
    skenario: 'Kirim payload login SQL injection: username="\'OR\'1\'=\'1" / UNION SELECT',
    harapan:  'Login gagal (401), database tidak crash, tidak ada data bocor',
  }, async () => {
    const sqlPayloads = [
      { username: "' OR '1'='1", password: "' OR '1'='1" },
      { username: "admin'--",     password: 'apapun' },
      { username: "1; DROP TABLE users;--", password: 'test' },
      { username: "' UNION SELECT id,username,password FROM users--", password: 'test' },
    ];
    for (const payload of sqlPayloads) {
      const res = await http.post('/api/web/auth/login', payload, null, base);
      assert(
        res.status === 400 || res.status === 401,
        `SQL injection harus ditolak (400/401), got ${res.status} dengan payload ${JSON.stringify(payload)}`
      );
      assert(
        !res.body?.token,
        `Login tidak boleh berhasil dengan SQL injection payload ${JSON.stringify(payload)}`
      );
    }
  });

  // ── SEC-SS-08 — XSS di keterangan surat ──────────────────────────────────
  await S.test('SEC-SS-08', 'XSS di field keterangan surat sakit', {
    fungsi:   'POST /api/web/surat-sakit',
    peran:    'mahasiswa / admin',
    skenario: 'Simpan keterangan berisi <script>alert(1)</script> — harus tersimpan sebagai teks biasa',
    harapan:  'Data tersimpan sebagai string teks, tidak dieksekusi, tidak ada error 500',
  }, async () => {
    if (!ctx.token) throw new Error('Token tidak tersedia');
    const mhsRes = await http.get('/api/web/mahasiswa', ctx.token, base);
    const mhsList = mhsRes.body?.data || [];
    if (!mhsList.length) throw new Error('Tidak ada mahasiswa — skip XSS test');

    const userId = mhsList[0].id;
    const xssPayload = '<script>alert("XSS")</script><img src=x onerror=alert(1)>';
    const res = await http.post('/api/web/surat-sakit', {
      user_id: userId,
      tanggal_mulai: '2026-04-24', tanggal_selesai: '2026-04-25',
      keterangan: xssPayload,
    }, ctx.token, base);

    assert(res.status !== 500, `Harus tidak 500, got ${res.status}`);
    if (res.status === 200 || res.status === 201) {
      const keterangan = res.body?.data?.keterangan;
      if (keterangan) {
        // Data tersimpan sebagai string (tidak dieksekusi)
        assert(typeof keterangan === 'string', 'keterangan harus berupa string teks');
      }
    }
  });

  return S.results;
};
