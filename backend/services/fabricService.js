const { connectToFabric } = require('../config/fabric');

const connections = new Map();
const VALID_ORGS = new Set(['klinik', 'akademik', 'dokter']);

async function getConnection(org = 'klinik') {
  const fabricOrg = normalizeFabricOrg(org);
  if (!connections.has(fabricOrg)) {
    const conn = await connectToFabric(fabricOrg);
    connections.set(fabricOrg, conn);
  }
  return connections.get(fabricOrg);
}

async function getContract(org = 'klinik') {
  const conn = await getConnection(org);
  return conn.contract;
}

function normalizeFabricOrg(org = 'klinik') {
  const fabricOrg = String(org || 'klinik').toLowerCase();
  if (!VALID_ORGS.has(fabricOrg)) {
    throw new Error(`Org Fabric tidak dikenali: ${org}`);
  }
  return fabricOrg;
}

function getReadOrgForUser(user, fallback = 'klinik') {
  const role = String(user?.role || '').toLowerCase();
  if (role === 'dokter') return 'dokter';
  if (role === 'akademik') return 'akademik';
  return normalizeFabricOrg(fallback);
}

function parseFabricResult(resultBytes) {
  const resultStr = Buffer.from(resultBytes || '').toString('utf8').trim();
  if (!resultStr) return null;

  try {
    return JSON.parse(resultStr);
  } catch {
    return { raw: resultStr };
  }
}

// Submit surat sakit ke blockchain
async function submitSuratToBlockchain(suratId, documentHash, metadata, org = 'klinik') {
  const contract = await getContract(org);

  try {
    const resultBytes = await contract.submitTransaction(
      'MedicalContract:IssueSuratSakit',
      suratId,
      documentHash,
      metadata.dokterID || 'DOK-001',
      metadata.klinikID || 'KLINIK-001',
      metadata.pasienID,
      metadata.tanggalTerbit
    );

    const result = parseFabricResult(resultBytes);

    console.log(`[Fabric] Surat ${suratId} berhasil disimpan ke blockchain via ${org}`);
    return {
      success: true,
      data: result,
      hash: documentHash,
    };
  } catch (error) {
    console.error(`[Fabric] Error submit surat ${suratId} via ${org}:`, error.message);
    throw error;
  }
}

// Verifikasi hash surat sakit di blockchain
async function verifySuratFromBlockchain(suratId, hashValue, org = 'klinik') {
  const contract = await getContract(org);

  try {
    const resultBytes = await contract.evaluateTransaction(
      'MedicalContract:VerifySuratSakit',
      suratId,
      hashValue
    );

    const result = parseFabricResult(resultBytes);
    console.log(`[Fabric] Verify surat ${suratId} via ${org}:`, result);
    return result;
  } catch (error) {
    console.error(`[Fabric] Error verify surat ${suratId} via ${org}:`, error.message);
    throw error;
  }
}

// Ambil data surat sakit dari blockchain
async function getSuratFromBlockchain(suratId, org = 'klinik') {
  const contract = await getContract(org);

  try {
    const resultBytes = await contract.evaluateTransaction(
      'MedicalContract:GetSuratSakit',
      suratId
    );

    return parseFabricResult(resultBytes);
  } catch (error) {
    console.error(`[Fabric] Error get surat ${suratId} via ${org}:`, error.message);
    throw error;
  }
}

// Ambil history surat sakit dari blockchain
async function getSuratHistory(suratId, org = 'klinik') {
  const contract = await getContract(org);

  try {
    const resultBytes = await contract.evaluateTransaction(
      'MedicalContract:GetHistoryById',
      suratId
    );

    return parseFabricResult(resultBytes);
  } catch (error) {
    console.error(`[Fabric] Error get history ${suratId} via ${org}:`, error.message);
    throw error;
  }
}

// Revoke surat sakit di blockchain
async function revokeSurat(suratId, reason, org = 'klinik') {
  const contract = await getContract(org);

  try {
    const resultBytes = await contract.submitTransaction(
      'MedicalContract:RevokeSuratSakit',
      suratId,
      reason
    );

    const result = parseFabricResult(resultBytes);

    console.log(`[Fabric] Surat ${suratId} dicabut via ${org}: ${reason}`);
    return { success: true, data: result };
  } catch (error) {
    console.error(`[Fabric] Error revoke surat ${suratId} via ${org}:`, error.message);
    throw error;
  }
}

async function queryByKlinik(klinikID, org = 'klinik') {
  const contract = await getContract(org);
  try {
    const resultBytes = await contract.evaluateTransaction(
      'MedicalContract:QueryByKlinik', klinikID
    );
    return parseFabricResult(resultBytes);
  } catch (error) {
    console.error(`[Fabric] Error QueryByKlinik ${klinikID}:`, error.message);
    throw error;
  }
}

async function queryByDokter(dokterID, org = 'dokter') {
  const contract = await getContract(org);
  try {
    const resultBytes = await contract.evaluateTransaction(
      'MedicalContract:QueryByDokter', dokterID
    );
    return parseFabricResult(resultBytes);
  } catch (error) {
    console.error(`[Fabric] Error QueryByDokter ${dokterID}:`, error.message);
    throw error;
  }
}

async function disconnect() {
  for (const [, conn] of connections.entries()) {
    conn.gateway.close();
    conn.grpcClient.close();
  }
  connections.clear();
  console.log('[Fabric] Disconnected all connections');
}

module.exports = {
  getReadOrgForUser,
  normalizeFabricOrg,
  submitSuratToBlockchain,
  verifySuratFromBlockchain,
  getSuratFromBlockchain,
  getSuratHistory,
  revokeSurat,
  queryByKlinik,
  queryByDokter,
  disconnect,
};
