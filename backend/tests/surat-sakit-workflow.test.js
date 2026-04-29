'use strict';

const assert = require('assert');
const path = require('path');

const BACKEND_DIR = path.resolve(__dirname, '..');
const controllerPath = path.join(BACKEND_DIR, 'controllers/website/suratSakitController.js');
const dbPath = path.join(BACKEND_DIR, 'config/database.js');
const fabricPath = path.join(BACKEND_DIR, 'services/fabricService.js');
const fabricConfigPath = path.join(BACKEND_DIR, 'config/fabric.js');
const dbHelpersPath = path.join(BACKEND_DIR, 'utils/dbHelpers.js');
const hashServicePath = path.join(BACKEND_DIR, 'services/hashService.js');

const realDbHelpers = require(dbHelpersPath);
const { generateDocumentHash } = require(hashServicePath);

const baseSurat = {
  id: 'surat-test-001',
  user_id: 42,
  rekam_medis_id: 'rm-test-001',
  tanggal_mulai: '2026-04-24',
  tanggal_selesai: '2026-04-25',
  keterangan: 'Surat sakit pengujian workflow',
  status: 'menunggu_approval_dokter',
  hash_blockchain: null,
  dokter_id: 7,
  nama_pasien: 'Pasien Test',
};

function normalizeSql(sql) {
  return String(sql).replace(/\s+/g, ' ').trim();
}

function clearModule(modulePath) {
  delete require.cache[require.resolve(modulePath)];
}

function mockModule(modulePath, exports) {
  const filename = require.resolve(modulePath);
  require.cache[filename] = {
    id: filename,
    filename,
    loaded: true,
    exports,
  };
}

function createResponse() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

function loadControllerWithMocks(options = {}) {
  const state = {
    surat: { ...baseSurat, ...(options.surat || {}) },
    dbQueries: [],
    connectionQueries: [],
    fabricCalls: [],
    transactionLog: [],
    connectionCreated: false,
    optionalColumns: new Set(options.optionalColumns || ['blockchain_status', 'blockchain_error']),
  };

  const connection = {
    async beginTransaction() {
      state.transactionLog.push('begin');
    },
    async commit() {
      state.transactionLog.push('commit');
    },
    async rollback() {
      state.transactionLog.push('rollback');
    },
    release() {
      state.transactionLog.push('release');
    },
    async query(sql, params = []) {
      const entry = { sql: normalizeSql(sql), params };
      state.connectionQueries.push(entry);

      if (entry.sql.includes('SET status = ?') && entry.sql.includes('hash_blockchain = ?')) {
        state.surat.status = params[0];
        state.surat.hash_blockchain = params[1];
      }

      if (entry.sql.includes('blockchain_status = ?')) {
        state.surat.blockchain_status = params[0];
        state.surat.blockchain_error = params[1];
      }

      return [{ affectedRows: 1 }];
    },
  };

  const dbMock = {
    async getConnection() {
      state.connectionCreated = true;
      return connection;
    },
    async query(sql, params = []) {
      const entry = { sql: normalizeSql(sql), params };
      state.dbQueries.push(entry);

      if (entry.sql.includes("FROM users WHERE id = ? AND role = 'mahasiswa'")) {
        return [[{ id: params[0] }]];
      }

      if (entry.sql.includes('FROM rekam_medis WHERE id = ? AND user_id = ?')) {
        return [[{ id: params[0] }]];
      }

      if (entry.sql.includes('INSERT INTO surat_sakit')) {
        state.surat = {
          ...state.surat,
          id: params[0],
          user_id: params[1],
          rekam_medis_id: params[2],
          tanggal_mulai: params[3],
          tanggal_selesai: params[4],
          keterangan: params[5],
          status: params[6],
          hash_blockchain: null,
        };
        return [{ affectedRows: 1 }];
      }

      if (entry.sql.includes('FROM surat_sakit')) {
        return [[state.surat]];
      }

      if (entry.sql.includes('SET status = ?')) {
        state.surat.status = params[0];
        return [{ affectedRows: 1 }];
      }

      return [[]];
    },
  };

  const fabricMock = {
    getReadOrgForUser(user, fallback = 'klinik') {
      const role = String(user?.role || '').toLowerCase();
      if (role === 'dokter') return 'dokter';
      if (role === 'akademik') return 'akademik';
      return fallback;
    },
    async submitSuratToBlockchain(...args) {
      state.fabricCalls.push({ method: 'submitSuratToBlockchain', args });
      if (options.submitError) throw options.submitError;
      return options.submitResult || {
        success: true,
        data: {
          suratId: args[0],
          documentHash: args[1],
          status: 'ACTIVE',
        },
      };
    },
    async verifySuratFromBlockchain(...args) {
      state.fabricCalls.push({ method: 'verifySuratFromBlockchain', args });
      if (options.verifyError) throw options.verifyError;
      return options.verifyResult || {
        data: {
          suratId: args[0],
          documentHash: args[1],
          status: 'ACTIVE',
        },
      };
    },
    async getSuratFromBlockchain(...args) {
      state.fabricCalls.push({ method: 'getSuratFromBlockchain', args });
      if (options.getSuratError) throw options.getSuratError;
      return options.getSuratResult || {
        id: args[0],
        hash: generateDocumentHash(state.surat),
        status: 'ACTIVE',
      };
    },
    async getSuratHistory(...args) {
      state.fabricCalls.push({ method: 'getSuratHistory', args });
      return options.historyResult || [];
    },
    async revokeSurat() {
      return { success: true, data: { status: 'REVOKED' } };
    },
  };

  const dbHelpersMock = {
    ...realDbHelpers,
    async tableHasColumn(_db, _tableName, columnName) {
      return state.optionalColumns.has(columnName);
    },
  };

  clearModule(controllerPath);
  mockModule(dbPath, dbMock);
  mockModule(fabricPath, fabricMock);
  mockModule(dbHelpersPath, dbHelpersMock);

  return {
    controller: require(controllerPath),
    state,
    cleanup() {
      clearModule(controllerPath);
      clearModule(dbPath);
      clearModule(fabricPath);
      clearModule(dbHelpersPath);
    },
  };
}

async function runVerifikasi(controller, body = {}) {
  const req = {
    params: { id: baseSurat.id },
    body,
    user: { id: 99, role: 'admin' },
  };
  const res = createResponse();
  await controller.verifikasi(req, res);
  return res;
}

async function runApprovalDokter(controller, body = {}) {
  const req = {
    params: { id: baseSurat.id },
    body,
    user: { id: 7, role: 'dokter' },
  };
  const res = createResponse();
  await controller.approvalDokter(req, res);
  return res;
}

const tests = [];
function test(name, fn) {
  tests.push({ name, fn });
}

test('draft surat sakit dibuat dengan status menunggu approval dokter', async () => {
  const { controller, state, cleanup } = loadControllerWithMocks();
  try {
    const req = {
      body: {
        user_id: baseSurat.user_id,
        rekam_medis_id: baseSurat.rekam_medis_id,
        tanggal_mulai: baseSurat.tanggal_mulai,
        tanggal_selesai: baseSurat.tanggal_selesai,
        keterangan: baseSurat.keterangan,
      },
    };
    const res = createResponse();
    await controller.create(req, res);

    const insertCall = state.dbQueries.find((q) => q.sql.includes('INSERT INTO surat_sakit'));
    assert.strictEqual(res.statusCode, 201);
    assert.strictEqual(res.body.success, true);
    assert(insertCall, 'INSERT surat_sakit harus dipanggil');
    assert.strictEqual(insertCall.params[6], 'menunggu_approval_dokter');
    assert.strictEqual(state.surat.status, 'menunggu_approval_dokter');
  } finally {
    cleanup();
  }
});

test('approval dokter membuat hash, submit via KlinikMSP, lalu DB dikomit', async () => {
  const { controller, state, cleanup } = loadControllerWithMocks();
  try {
    const res = await runApprovalDokter(controller, { status: 'disetujui' });
    const expectedHash = generateDocumentHash(baseSurat);
    const submitCall = state.fabricCalls.find((call) => call.method === 'submitSuratToBlockchain');

    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.data.hash_blockchain, expectedHash);
    assert.deepStrictEqual(state.transactionLog, ['begin', 'commit', 'release']);
    assert(submitCall, 'submitSuratToBlockchain harus dipanggil');
    assert.strictEqual(submitCall.args[0], baseSurat.id);
    assert.strictEqual(submitCall.args[1], expectedHash);
    assert.strictEqual(submitCall.args[2].dokterID, '7');
    assert.strictEqual(submitCall.args[2].pasienID, '42');
    assert.strictEqual(submitCall.args[2].tanggalTerbit, '2026-04-24');
    assert.strictEqual(submitCall.args[3], 'klinik');
    assert(
      state.connectionQueries.some((q) => q.params.includes('terverifikasi')),
      'DB harus di-update menjadi terverifikasi'
    );
    assert(
      state.connectionQueries.some((q) => q.params.includes('issued')),
      'blockchain_status harus ditandai issued'
    );
  } finally {
    cleanup();
  }
});

test('konflik commit Fabric dipulihkan jika ledger sudah punya hash yang sama', async () => {
  const expectedHash = generateDocumentHash(baseSurat);
  const conflictError = new Error(
    'Transaction failed to commit with status code 11 (MVCC_READ_CONFLICT)'
  );
  const { controller, state, cleanup } = loadControllerWithMocks({
    submitError: conflictError,
    getSuratResult: {
      id: baseSurat.id,
      hash: expectedHash,
      status: 'ACTIVE',
    },
  });
  const originalConsoleWarn = console.warn;
  console.warn = () => {};
  try {
    const res = await runApprovalDokter(controller, { status: 'disetujui' });

    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.data.hash_blockchain, expectedHash);
    assert.deepStrictEqual(
      state.fabricCalls.map((call) => call.method),
      ['submitSuratToBlockchain', 'getSuratFromBlockchain']
    );
    assert.deepStrictEqual(state.transactionLog, ['begin', 'commit', 'release']);
    assert(
      state.connectionQueries.some((q) => q.params.includes('issued')),
      'blockchain_status harus tetap issued saat konflik bisa dipulihkan'
    );
  } finally {
    console.warn = originalConsoleWarn;
    cleanup();
  }
});

test('surat yang sudah punya hash diverifikasi via KlinikMSP tanpa submit ulang', async () => {
  const hash = 'a'.repeat(64);
  const { controller, state, cleanup } = loadControllerWithMocks({
    surat: { hash_blockchain: hash },
  });
  try {
    const res = await runApprovalDokter(controller, { status: 'disetujui' });

    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.data.hash_blockchain, hash);
    assert.deepStrictEqual(
      state.fabricCalls.map((call) => call.method),
      ['verifySuratFromBlockchain']
    );
    assert.deepStrictEqual(state.fabricCalls[0].args, [baseSurat.id, hash, 'klinik']);
    assert.deepStrictEqual(state.transactionLog, ['begin', 'commit', 'release']);
  } finally {
    cleanup();
  }
});

test('surat yang hash-nya ada tetapi belum ditemukan di ledger akan disubmit ulang', async () => {
  const hash = 'b'.repeat(64);
  const { controller, state, cleanup } = loadControllerWithMocks({
    surat: { hash_blockchain: hash },
    verifyError: new Error('surat tidak ditemukan di ledger'),
  });
  try {
    const res = await runApprovalDokter(controller, { status: 'disetujui' });

    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.data.hash_blockchain, hash);
    assert.deepStrictEqual(
      state.fabricCalls.map((call) => call.method),
      ['verifySuratFromBlockchain', 'submitSuratToBlockchain']
    );
    assert.strictEqual(state.fabricCalls[1].args[0], baseSurat.id);
    assert.strictEqual(state.fabricCalls[1].args[1], hash);
    assert.strictEqual(state.fabricCalls[1].args[3], 'klinik');
    assert.deepStrictEqual(state.transactionLog, ['begin', 'commit', 'release']);
  } finally {
    cleanup();
  }
});

test('gagal submit ke Fabric membuat transaksi DB rollback dan status blockchain failed', async () => {
  const { controller, state, cleanup } = loadControllerWithMocks({
    submitError: new Error('submit timeout expired while broadcasting to ordering service'),
  });
  const originalConsoleError = console.error;
  console.error = () => {};
  try {
    const res = await runApprovalDokter(controller, { status: 'disetujui' });

    assert.strictEqual(res.statusCode, 502);
    assert.strictEqual(res.body.success, false);
    assert.match(res.body.detail, /submit timeout expired/);
    assert.deepStrictEqual(state.transactionLog, ['begin', 'rollback', 'release']);
    assert(
      state.connectionQueries.some((q) => q.params.includes('failed')),
      'blockchain_status harus ditandai failed'
    );
  } finally {
    console.error = originalConsoleError;
    cleanup();
  }
});

test('approval dokter dengan status ditolak memakai jalur tolak dan tidak menyentuh Fabric', async () => {
  const { controller, state, cleanup } = loadControllerWithMocks();
  try {
    const res = await runApprovalDokter(controller, { status: 'ditolak' });

    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(state.surat.status, 'ditolak');
    assert.strictEqual(state.connectionCreated, false);
    assert.deepStrictEqual(state.fabricCalls, []);
    assert(
      state.dbQueries.some((q) => q.params.includes('ditolak')),
      'DB harus di-update menjadi ditolak'
    );
  } finally {
    cleanup();
  }
});

test('admin tidak bisa bypass approval dokter lewat endpoint verifikasi lama', async () => {
  const { controller, state, cleanup } = loadControllerWithMocks();
  try {
    const res = await runVerifikasi(controller, { status: 'terverifikasi' });

    assert.strictEqual(res.statusCode, 400);
    assert.strictEqual(res.body.success, false);
    assert.match(res.body.message, /approval dokter/);
    assert.strictEqual(state.connectionCreated, false);
    assert.deepStrictEqual(state.fabricCalls, []);
  } finally {
    cleanup();
  }
});

test('dokter membaca status blockchain memakai DokterMSP untuk verify dan history', async () => {
  const hash = 'c'.repeat(64);
  const { controller, state, cleanup } = loadControllerWithMocks({
    surat: { hash_blockchain: hash },
  });
  try {
    const req = {
      params: { id: baseSurat.id },
      user: { id: 7, role: 'dokter' },
    };
    const res = createResponse();
    await controller.getBlockchainStatus(req, res);

    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.data.fabric_org, 'dokter');
    assert.deepStrictEqual(
      state.fabricCalls.map((call) => call.method),
      ['verifySuratFromBlockchain', 'getSuratHistory']
    );
    assert.deepStrictEqual(state.fabricCalls[0].args, [baseSurat.id, hash, 'dokter']);
    assert.deepStrictEqual(state.fabricCalls[1].args, [baseSurat.id, 'dokter']);
  } finally {
    cleanup();
  }
});

test('queryByDokter default memakai koneksi DokterMSP', async () => {
  const orgs = [];

  clearModule(fabricPath);
  clearModule(fabricConfigPath);
  mockModule(fabricConfigPath, {
    async connectToFabric(org) {
      orgs.push(org);
      return {
        contract: {
          async evaluateTransaction(fn, dokterID) {
            assert.strictEqual(fn, 'MedicalContract:QueryByDokter');
            assert.strictEqual(dokterID, '7');
            return Buffer.from(JSON.stringify([{ id: 'surat-test-001', dokterID }]));
          },
        },
        gateway: { close() {} },
        grpcClient: { close() {} },
      };
    },
  });

  try {
    const fabricService = require(fabricPath);
    const result = await fabricService.queryByDokter('7');

    assert.deepStrictEqual(orgs, ['dokter']);
    assert.deepStrictEqual(result, [{ id: 'surat-test-001', dokterID: '7' }]);
    await fabricService.disconnect();
  } finally {
    clearModule(fabricPath);
    clearModule(fabricConfigPath);
  }
});

(async () => {
  let failed = 0;
  console.log('\nSurat Sakit Verification Workflow Tests');
  console.log('='.repeat(48));

  for (const { name, fn } of tests) {
    const start = Date.now();
    try {
      await fn();
      console.log(`✓ ${name} (${Date.now() - start}ms)`);
    } catch (error) {
      failed += 1;
      console.error(`✗ ${name}`);
      console.error(`  ${error.stack || error.message}`);
    }
  }

  console.log('='.repeat(48));
  console.log(`Total: ${tests.length}, Lulus: ${tests.length - failed}, Gagal: ${failed}`);

  if (failed > 0) {
    process.exitCode = 1;
  }
})();
