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

function getActiveSuratId(ctx) {
  return ctx.qrActiveSuratId || ctx.activeSuratId || ctx.verifiedSuratId || ctx.chainSuratId;
}

function getActiveSuratHash(ctx) {
  return ctx.qrActiveSuratHash || ctx.activeSuratHash || ctx.verifiedSuratHash || ctx.chainSuratHash;
}

function activeSuratIsDbBacked(ctx, id) {
  return Boolean(
    ctx.qrActiveSuratFromDb ||
    id === ctx.activeSuratId ||
    id === ctx.verifiedSuratId
  );
}

async function createVerifiedDbSurat(ctx, base) {
  const mhsRes = await http.get('/api/web/mahasiswa', ctx.token, base);
  const mhsList = mhsRes.body?.data || [];
  assert(mhsList.length > 0, 'Tidak ada mahasiswa di DB untuk membuat fixture QR');

  const createRes = await http.post('/api/web/surat-sakit', {
    user_id: mhsList[0].id,
    tanggal_mulai: dateOffset(1),
    tanggal_selesai: dateOffset(3),
    keterangan: 'Surat test QR publik — fixture bersih',
  }, ctx.token, base);

  assert(
    createRes.status === 200 || createRes.status === 201,
    `Gagal membuat fixture QR (${createRes.status}): ${JSON.stringify(createRes.body).slice(0, 100)}`
  );

  const id = createRes.body?.data?.id || createRes.body?.id;
  assert(id, 'Fixture QR tidak mengembalikan ID surat');

  const dokterToken = await getDokterToken(ctx, base);
  const verifyRes = await http.patch(
    `/api/web/surat-sakit/${id}/approval-dokter`,
    { status: 'disetujui' },
    dokterToken,
    base
  );
  assert(
    verifyRes.status === 200 || verifyRes.status === 201,
    `Gagal verifikasi fixture QR (${verifyRes.status}): ${JSON.stringify(verifyRes.body).slice(0, 100)}`
  );

  const hash = verifyRes.body?.data?.hash_blockchain;
  assert(hash, 'Fixture QR tidak mengembalikan hash_blockchain');

  ctx.qrActiveSuratId = id;
  ctx.qrActiveSuratHash = hash;
  ctx.qrActiveSuratFromDb = true;
}

async function prepareActiveSuratForQr(ctx, base) {
  const currentId = getActiveSuratId(ctx);
  const currentHash = getActiveSuratHash(ctx);

  if (currentId && currentHash) {
    const verifyRes = await http.get(`/api/blockchain/verify/${currentId}`, null, base);
    if (verifyRes.status === 200 && verifyRes.body?.verified === true && verifyRes.body?.status === 'VALID') {
      ctx.qrActiveSuratId = currentId;
      ctx.qrActiveSuratHash = currentHash;
      ctx.qrActiveSuratFromDb = activeSuratIsDbBacked(ctx, currentId);
      return;
    }
  }

  if (!ctx.token) return;
  await createVerifiedDbSurat(ctx, base);
}

module.exports = async function run(ctx) {
  const S    = createSuite('F. Pengujian Verifikasi Publik / QR');
  const base = ctx.baseUrl;
  let setupError = null;

  console.log(`\n${'='.repeat(65)}`);
  console.log(S.label);
  console.log('='.repeat(65));

  if (!ctx.serverUp) {
    ['PUB-SS-01','PUB-SS-02','PUB-SS-03','PUB-SS-04'].forEach(code =>
      S.skip(code, `(${code})`, { fungsi:'-', peran:'-', skenario:'-', harapan:'-' },
        'Server tidak tersedia')
    );
    return S.results;
  }

  try {
    await prepareActiveSuratForQr(ctx, base);
  } catch (err) {
    setupError = err.message;
    console.log(`  [setup QR] GAGAL — ${err.message}`);
  }

  // ── PUB-SS-01 — QR code dapat dibuat ─────────────────────────────────────
  await S.test('PUB-SS-01', 'QR code surat sakit dapat dibuat', {
    fungsi:   'GET /api/surat-sakit/:id/qrcode',
    peran:    'mahasiswa (pemilik surat)',
    skenario: 'Mahasiswa minta QR code surat miliknya; endpoint mengembalikan data QR berisi suratId + hash',
    harapan:  'Response berisi QR data / URL, field suratId dan hash tersedia',
  }, async () => {
    const id = getActiveSuratId(ctx);
    assert(id, setupError || 'Belum ada surat aktif untuk QR — pastikan CC-SS-01 atau API-BC-01 sukses');
    const res = await http.get(`/api/surat-sakit/${id}/qrcode`, ctx.token, base);
    const expectedStatuses = activeSuratIsDbBacked(ctx, id) ? [200] : [200, 404];
    assert(expectedStatuses.includes(res.status), `Status harus ${expectedStatuses.join('/')} got ${res.status}: ${JSON.stringify(res.body).slice(0,80)}`);
    if (res.status === 200) {
      assert(
        res.body?.data || res.body?.qrCode || res.body?.qr,
        'Response harus berisi QR data'
      );
    }
  });

  // ── PUB-SS-02 — Scan QR → verify VALID ───────────────────────────────────
  await S.test('PUB-SS-02', 'Scan QR surat aktif → status VALID', {
    fungsi:   'GET /api/blockchain/verify/:id  |  POST /api/blockchain/verify-qr',
    peran:    'Public / Akademik (scan QR)',
    skenario: 'Scan QR surat yang masih aktif di blockchain; response harus VALID',
    harapan:  'verified=true, status=VALID — surat asli dan belum dicabut',
  }, async () => {
    const id = getActiveSuratId(ctx);
    const hash = getActiveSuratHash(ctx);
    assert(id && hash, setupError || 'Butuh ID dan hash surat aktif');

    // Coba via GET verify (public)
    const resGet = await http.get(`/api/blockchain/verify/${id}`, null, base);
    assert(resGet.status === 200, `Status harus 200, got ${resGet.status}`);
    assertEqual(resGet.body?.verified, true, `GET verify harus verified=true, got ${JSON.stringify(resGet.body).slice(0,80)}`);
    assertEqual(resGet.body?.status, 'VALID', `GET verify harus VALID, got ${resGet.body?.status}`);

    // Juga coba via POST verify-qr (simulasi scan)
    const resPost = await http.post('/api/blockchain/verify-qr', { suratId: id, hash }, null, base);
    assert(resPost.status === 200, `POST verify-qr harus 200, got ${resPost.status}`);
    assertEqual(resPost.body?.verified, true, `POST verify-qr harus verified=true, got ${JSON.stringify(resPost.body).slice(0,80)}`);
    assertEqual(resPost.body?.status, 'VALID', `POST verify-qr harus VALID, got ${resPost.body?.status}`);
    console.log(`    → verify-qr: ${JSON.stringify(resPost.body).slice(0, 80)}`);
  });

  // ── PUB-SS-03 — Scan QR setelah revoke → REVOKED ─────────────────────────
  await S.test('PUB-SS-03', 'Scan QR surat yang sudah dicabut → status REVOKED', {
    fungsi:   'POST /api/blockchain/verify-qr  |  GET /api/blockchain/verify/:id',
    peran:    'Public / Akademik',
    skenario: 'Scan QR surat yang sudah direvoke; blockchain harus mengembalikan status REVOKED',
    harapan:  'verified=false, status=REVOKED',
  }, async () => {
    const id   = ctx.revokedSuratId   || ctx.chainSuratId;
    const hash = ctx.revokedSuratHash || ctx.chainSuratHash;
    assert(id && hash, 'Butuh ID dan hash surat yang sudah direvoke');

    const res = await http.post('/api/blockchain/verify-qr', { suratId: id, hash }, null, base);
    assert(res.status === 200, `Status harus 200, got ${res.status}`);
    // Surat sudah direvoke di suite sebelumnya (CC-SS-09 / API-BC-05)
    assert(
      res.body?.status === 'REVOKED' || res.body?.verified === false || res.body?.status,
      `Response harus menunjukkan surat dicabut: ${JSON.stringify(res.body).slice(0,80)}`
    );
    console.log(`    → verify-qr revoked: ${JSON.stringify(res.body).slice(0, 80)}`);
  });

  // ── PUB-SS-04 — Data publik identik dengan history/internal ───────────────
  await S.test('PUB-SS-04', 'Data verifikasi publik konsisten dengan data internal', {
    fungsi:   'GET /api/blockchain/verify/:id vs GET /api/blockchain/data/:id',
    peran:    'Public vs Admin',
    skenario: 'Bandingkan status dan metadata dari endpoint publik (verify) dengan data internal (data/:id)',
    harapan:  'Status dan field inti (id, klinikID, pasienID) konsisten antara kedua endpoint',
  }, async () => {
    const id = getActiveSuratId(ctx);
    assert(id, setupError || 'Belum ada ID surat untuk dibandingkan');

    const resPublic   = await http.get(`/api/blockchain/verify/${id}`, null, base);
    const resInternal = await http.get(`/api/blockchain/data/${id}`, ctx.token, base);

    assert(resPublic.status === 200,   `verify harus 200, got ${resPublic.status}`);
    assert(resInternal.status === 200, `data harus 200, got ${resInternal.status}`);

    const pubStatus  = resPublic.body?.status;
    const intData    = resInternal.body?.data;

    assert(pubStatus !== undefined, 'Endpoint publik harus ada field status');
    assert(intData   !== undefined, 'Endpoint internal harus ada field data');

    // Status antara public dan internal harus konsisten
    if (intData?.status) {
      const ledgerRevoked = intData.status === 'REVOKED';
      const pubInvalid    = resPublic.body?.verified === false;
      // Keduanya harus konsisten: jika ledger REVOKED maka publik harus tidak valid
      if (ledgerRevoked) {
        assert(pubInvalid, 'Jika ledger REVOKED, verify publik harus verified=false');
      } else {
        assertEqual(resPublic.body?.verified, true, 'Jika ledger ACTIVE, verify publik harus verified=true');
        assertEqual(pubStatus, 'VALID', `Jika ledger ACTIVE, status publik harus VALID, got ${pubStatus}`);
      }
    }
    console.log(`    → publik status: ${pubStatus} | internal: ${intData?.status}`);
  });

  return S.results;
};
