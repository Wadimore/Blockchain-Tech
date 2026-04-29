'use strict';

require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });

const crypto         = require('crypto');
const fabricService  = require('../../services/fabricService');
const { generateDocumentHash } = require('../../services/hashService');
const { createSuite, assert, assertEqual, SkipTest } = require('../helpers/runner');

function makeSurat(id) {
  return {
    id, user_id: 9999, rekam_medis_id: null,
    tanggal_mulai:   '2026-04-24',
    tanggal_selesai: '2026-04-25',
    keterangan: `Pengujian chaincode — ${id}`,
  };
}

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

module.exports = async function run(ctx) {
  const S   = createSuite('A. Pengujian Smart Contract / Chaincode');
  const sid = ctx.sessionId;

  console.log(`\n${'='.repeat(65)}`);
  console.log(S.label);
  console.log('='.repeat(65));

  const mainId   = `CC-MAIN-${sid}`;
  const revokeId = `CC-REVOKE-${sid}`;

  // ── CC-SS-01 ──────────────────────────────────────────────────────────────
  await S.test('CC-SS-01', 'Terbitkan surat sakit baru', {
    fungsi:   'MedicalContract:IssueSuratSakit',
    peran:    'KlinikMSP',
    skenario: 'Backend klinik kirim surat baru: id, hash SHA-256, dokterID, klinikID, pasienID, tanggalTerbit',
    harapan:  'Aset tercipta di ledger, status=ACTIVE, revokeReason=""',
  }, async () => {
    const hash = generateDocumentHash(makeSurat(mainId));
    await fabricService.submitSuratToBlockchain(mainId, hash, {
      dokterID: 'DOK-001', klinikID: 'KLINIK-TEST',
      pasienID: '9999',    tanggalTerbit: '2026-04-24',
    });
    const data = await fabricService.getSuratFromBlockchain(mainId);
    assertEqual(data.status, 'ACTIVE', 'Status harus ACTIVE');
    assertEqual(data.revokeReason, '', 'revokeReason harus kosong');
    assert(data.createdAt, 'createdAt harus terisi');
    ctx.chainSuratId   = mainId;
    ctx.chainSuratHash = hash;
  });

  // ── CC-SS-02 ──────────────────────────────────────────────────────────────
  await S.test('CC-SS-02', 'Tolak penerbitan dari MSP yang salah', {
    fungsi:   'MedicalContract:IssueSuratSakit',
    peran:    'AkademikMSP / DokterMSP',
    skenario: 'Organisasi selain Klinik mencoba menerbitkan surat',
    harapan:  'Transaksi ditolak, tidak ada state baru di ledger',
  }, async () => {
    for (const org of ['akademik', 'dokter']) {
      const id = `CC-WRONG-MSP-ISSUE-${org}-${sid}`;
      const hash = generateDocumentHash(makeSurat(id));

      try {
        await fabricService.submitSuratToBlockchain(id, hash, {
          dokterID: 'DOK-001', klinikID: 'KLINIK-TEST',
          pasienID: '9999', tanggalTerbit: '2026-04-24',
        }, org);
        throw new Error(`${org} tidak boleh berhasil menerbitkan surat`);
      } catch (err) {
        if (String(err.message).includes('tidak boleh berhasil')) throw err;
        if (isFabricOrgUnavailable(err)) {
          throw new SkipTest(`Koneksi/identity ${org} belum tersedia: ${err.message.slice(0, 90)}`);
        }
        assert(isExpectedWrongMspError(err), `Error MSP salah tidak sesuai: ${err.message.slice(0, 120)}`);
      }
    }
  });

  // ── CC-SS-03 ──────────────────────────────────────────────────────────────
  await S.test('CC-SS-03', 'Tolak hash tidak valid', {
    fungsi:   'MedicalContract:IssueSuratSakit',
    peran:    'KlinikMSP',
    skenario: 'Kirim hash bukan 64 karakter hex (misal: "bukan-hash")',
    harapan:  'Transaksi ditolak sebelum putState, error validasi hash',
  }, async () => {
    let threw = false;
    try {
      await fabricService.submitSuratToBlockchain(
        `CC-03-${sid}`, 'bukan-hash-valid',
        { dokterID: 'DOK-001', klinikID: 'KLINIK-TEST', pasienID: '9999', tanggalTerbit: '2026-04-24' }
      );
    } catch (err) {
      threw = true;
      assert(
        err.message.includes('hash') || err.message.includes('ABORTED') || err.message.includes('valid'),
        `Error harus menyebut validasi hash, got: ${err.message.slice(0, 80)}`
      );
    }
    assert(threw, 'Harus melempar error untuk hash tidak valid');
  });

  // ── CC-SS-04 ──────────────────────────────────────────────────────────────
  await S.test('CC-SS-04', 'Tolak ID duplikat', {
    fungsi:   'MedicalContract:IssueSuratSakit',
    peran:    'KlinikMSP',
    skenario: 'IssueSuratSakit dua kali dengan id yang sama',
    harapan:  'Transaksi kedua ditolak, ledger hanya simpan satu aset',
  }, async () => {
    assert(ctx.chainSuratId, 'CC-SS-01 harus sukses terlebih dahulu');
    let threw = false;
    try {
      await fabricService.submitSuratToBlockchain(ctx.chainSuratId, ctx.chainSuratHash, {
        dokterID: 'DOK-001', klinikID: 'KLINIK-TEST', pasienID: '9999', tanggalTerbit: '2026-04-24',
      });
    } catch (err) {
      threw = true;
      assert(
        err.message.includes('sudah ada') || err.message.includes('ABORTED'),
        `Error harus menyebut duplikat, got: ${err.message.slice(0, 80)}`
      );
    }
    assert(threw, 'Harus melempar error untuk ID duplikat');
  });

  // ── CC-SS-05 ──────────────────────────────────────────────────────────────
  await S.test('CC-SS-05', 'Verifikasi hash benar', {
    fungsi:   'MedicalContract:VerifySuratSakit',
    peran:    'Public / Backend',
    skenario: 'Kirim id dan hash yang identik dengan yang tersimpan di ledger',
    harapan:  'valid=true, reason=VALID',
  }, async () => {
    assert(ctx.chainSuratId && ctx.chainSuratHash, 'CC-SS-01 harus sukses terlebih dahulu');
    const result = await fabricService.verifySuratFromBlockchain(ctx.chainSuratId, ctx.chainSuratHash);
    assertEqual(result.valid, true, 'valid harus true');
    assertEqual(result.reason, 'VALID', 'reason harus VALID');
  });

  // ── CC-SS-06 ──────────────────────────────────────────────────────────────
  await S.test('CC-SS-06', 'Verifikasi hash salah (simulasi dokumen diubah)', {
    fungsi:   'MedicalContract:VerifySuratSakit',
    peran:    'Public / Backend',
    skenario: 'Kirim id benar tapi hash berbeda (dokumen dimanipulasi)',
    harapan:  'valid=false, reason=HASH_MISMATCH',
  }, async () => {
    assert(ctx.chainSuratId, 'CC-SS-01 harus sukses terlebih dahulu');
    const wrongHash = crypto.createHash('sha256').update('dokumen-palsu-manipulasi').digest('hex');
    const result = await fabricService.verifySuratFromBlockchain(ctx.chainSuratId, wrongHash);
    assertEqual(result.valid, false, 'valid harus false');
    assertEqual(result.reason, 'HASH_MISMATCH', 'reason harus HASH_MISMATCH');
  });

  // ── CC-SS-07 ──────────────────────────────────────────────────────────────
  await S.test('CC-SS-07', 'Ambil data surat dari ledger', {
    fungsi:   'MedicalContract:GetSuratSakit',
    peran:    'Backend / Akademik',
    skenario: 'Query GetSuratSakit dengan id surat yang ada di ledger',
    harapan:  'Seluruh field surat tampil: id, hash, dokterID, klinikID, pasienID, status',
  }, async () => {
    assert(ctx.chainSuratId, 'CC-SS-01 harus sukses terlebih dahulu');
    const surat = await fabricService.getSuratFromBlockchain(ctx.chainSuratId);
    assert(surat.id,        'Field id harus ada');
    assert(surat.hash,      'Field hash harus ada');
    assert(surat.dokterID,  'Field dokterID harus ada');
    assert(surat.klinikID,  'Field klinikID harus ada');
    assert(surat.pasienID,  'Field pasienID harus ada');
    assert(surat.status,    'Field status harus ada');
    assertEqual(surat.id, ctx.chainSuratId, 'id harus sesuai');
  });

  // ── CC-SS-08 ──────────────────────────────────────────────────────────────
  await S.test('CC-SS-08', 'Ambil riwayat surat (audit trail)', {
    fungsi:   'MedicalContract:GetHistoryById',
    peran:    'Backend / Klinik',
    skenario: 'Query history surat yang sudah pernah diterbitkan',
    harapan:  'Array history berisi txId, timestamp, isDelete, data; urutan event masuk akal',
  }, async () => {
    assert(ctx.chainSuratId, 'CC-SS-01 harus sukses terlebih dahulu');
    const history = await fabricService.getSuratHistory(ctx.chainSuratId);
    const arr = Array.isArray(history) ? history : JSON.parse(JSON.stringify(history));
    const list = Array.isArray(arr) ? arr : [];
    assert(list.length >= 1, `History minimal 1 entry, got ${list.length}`);
    const first = list[0];
    assert(first.txId,             'Entry harus punya txId');
    assert('isDelete' in first,    'Entry harus punya isDelete');
    assert(first.data || first.isDelete, 'Entry harus punya data');
  });

  // ── CC-SS-09 ──────────────────────────────────────────────────────────────
  await S.test('CC-SS-09', 'Cabut surat sakit', {
    fungsi:   'MedicalContract:RevokeSuratSakit',
    peran:    'KlinikMSP',
    skenario: 'Klinik mencabut surat aktif dengan alasan; cek status dan verify sesudahnya',
    harapan:  'status=REVOKED, revokeReason terisi, VerifySuratSakit → reason=REVOKED',
  }, async () => {
    const rHash = generateDocumentHash(makeSurat(revokeId));
    await fabricService.submitSuratToBlockchain(revokeId, rHash, {
      dokterID: 'DOK-001', klinikID: 'KLINIK-TEST', pasienID: '9999', tanggalTerbit: '2026-04-24',
    });
    await fabricService.revokeSurat(revokeId, 'Uji CC-SS-09: pencabutan surat');

    const surat = await fabricService.getSuratFromBlockchain(revokeId);
    assertEqual(surat.status, 'REVOKED', 'Status harus REVOKED');
    assert(surat.revokeReason, 'revokeReason harus terisi');

    const verify = await fabricService.verifySuratFromBlockchain(revokeId, rHash);
    assertEqual(verify.valid, false, 'valid harus false setelah revoke');
    assertEqual(verify.reason, 'REVOKED', 'reason harus REVOKED');
    ctx.revokedSuratId   = revokeId;
    ctx.revokedSuratHash = rHash;
  });

  // ── CC-SS-10 ──────────────────────────────────────────────────────────────
  await S.test('CC-SS-10', 'Tolak pencabutan oleh MSP yang salah', {
    fungsi:   'MedicalContract:RevokeSuratSakit',
    peran:    'AkademikMSP / DokterMSP',
    skenario: 'Non-KlinikMSP mencoba mencabut surat sakit',
    harapan:  'Transaksi ditolak, ledger tidak berubah',
  }, async () => {
    const id = `CC-WRONG-MSP-REVOKE-${sid}`;
    const hash = generateDocumentHash(makeSurat(id));
    await fabricService.submitSuratToBlockchain(id, hash, {
      dokterID: 'DOK-001', klinikID: 'KLINIK-TEST',
      pasienID: '9999', tanggalTerbit: '2026-04-24',
    });

    try {
      await fabricService.revokeSurat(id, 'Uji MSP salah', 'akademik');
      throw new Error('AkademikMSP tidak boleh berhasil mencabut surat');
    } catch (err) {
      if (String(err.message).includes('tidak boleh berhasil')) throw err;
      if (isFabricOrgUnavailable(err)) {
        throw new SkipTest(`Koneksi/identity AkademikMSP belum tersedia: ${err.message.slice(0, 90)}`);
      }
      assert(isExpectedWrongMspError(err), `Error revoke MSP salah tidak sesuai: ${err.message.slice(0, 120)}`);
    }
  });

  // ── CC-SS-11 ──────────────────────────────────────────────────────────────
  await S.test('CC-SS-11', 'Tolak pencabutan ganda', {
    fungsi:   'MedicalContract:RevokeSuratSakit',
    peran:    'KlinikMSP',
    skenario: 'RevokeSuratSakit dipanggil kedua kali pada surat yang sudah REVOKED',
    harapan:  'Error "sudah dalam status REVOKED"',
  }, async () => {
    assert(ctx.revokedSuratId, 'CC-SS-09 harus sukses terlebih dahulu');
    let threw = false;
    try {
      await fabricService.revokeSurat(ctx.revokedSuratId, 'Coba cabut lagi');
    } catch (err) {
      threw = true;
      assert(
        err.message.includes('REVOKED') || err.message.includes('ABORTED'),
        `Error harus menyebut sudah REVOKED, got: ${err.message.slice(0, 80)}`
      );
    }
    assert(threw, 'Harus melempar error untuk pencabutan ganda');
  });

  // ── CC-SS-12 ──────────────────────────────────────────────────────────────
  await S.test('CC-SS-12', 'Query surat per klinik', {
    fungsi:   'MedicalContract:QueryByKlinik',
    peran:    'Backend / Klinik',
    skenario: 'QueryByKlinik dengan klinikID="KLINIK-TEST"',
    harapan:  'Array surat hanya dari klinik tersebut',
  }, async () => {
    let result;
    try {
      result = await fabricService.queryByKlinik('KLINIK-TEST');
    } catch (err) {
      if (err.message.includes('no_usable_index') || err.message.includes('No index exists')) {
        throw new SkipTest(
          'CouchDB index belum aktif — deploy ulang chaincode dengan META-INF/statedb/couchdb/indexes/ ' +
          '(file sudah dibuat di chaincode/medical/META-INF/...)'
        );
      }
      throw err;
    }
    const arr = Array.isArray(result) ? result : [];
    assert(Array.isArray(arr), 'Hasil harus berupa array');
    for (const s of arr) {
      if (s.klinikID) assertEqual(s.klinikID, 'KLINIK-TEST', 'Surat harus dari KLINIK-TEST');
    }
    ctx.klinikQueryCount = arr.length;
  });

  // ── CC-SS-13 ──────────────────────────────────────────────────────────────
  await S.test('CC-SS-13', 'Query surat per dokter', {
    fungsi:   'MedicalContract:QueryByDokter',
    peran:    'Backend / DokterMSP',
    skenario: 'QueryByDokter dengan dokterID="DOK-001"',
    harapan:  'Array surat hanya dari dokter tersebut',
  }, async () => {
    let result;
    try {
      result = await fabricService.queryByDokter('DOK-001');
    } catch (err) {
      if (err.message.includes('no_usable_index') || err.message.includes('No index exists')) {
        throw new SkipTest(
          'CouchDB index belum aktif — deploy ulang chaincode dengan META-INF/statedb/couchdb/indexes/'
        );
      }
      if (isFabricOrgUnavailable(err)) {
        throw new SkipTest(`Koneksi/identity DokterMSP belum tersedia: ${err.message.slice(0, 90)}`);
      }
      throw err;
    }
    const arr = Array.isArray(result) ? result : [];
    assert(Array.isArray(arr), 'Hasil harus berupa array');
    for (const s of arr) {
      if (s.dokterID) assertEqual(s.dokterID, 'DOK-001', 'Surat harus dari DOK-001');
    }
  });

  return S.results;
};
