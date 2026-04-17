const { connectToFabric } = require('../config/fabric');

let fabricConnection = null;

async function getContract(org = 'klinik') {
  if (!fabricConnection) {
    fabricConnection = await connectToFabric(org);
  }
  return fabricConnection.contract;
}

async function submitSuratToBlockchain(suratId, documentHash, metadata) {
  const contract = await getContract('klinik');

  try {
    const resultBytes = await contract.submitTransaction(
      'MedicalContract:IssueSuratSakit',
      suratId,
      documentHash,
      metadata.dokterID || 'DOK-001',
      metadata.klinikID || 'KLINIK-001',
      metadata.pasienID || String(metadata.mahasiswaId),
      metadata.tanggalTerbit || new Date().toISOString().split('T')[0]
    );

    let result = null;
    const resultStr = Buffer.from(resultBytes).toString('utf8').trim();
    if (resultStr && resultStr.length > 0) {
      try {
        result = JSON.parse(resultStr);
      } catch (e) {
        result = { raw: resultStr };
      }
    }

    console.log(`[Fabric] Surat ${suratId} berhasil disimpan ke blockchain`);
    return {
      success: true,
      data: result,
      hash: documentHash,
    };
  } catch (error) {
    console.error(`[Fabric] Error submit surat ${suratId}:`, error.message);
    throw error;
  }
}

async function verifySuratFromBlockchain(suratId, hash) {
  const contract = await getContract('klinik');

  try {
    const resultBytes = await contract.evaluateTransaction(
      'MedicalContract:VerifySuratSakit',
      suratId,
      hash
    );

    const resultStr = Buffer.from(resultBytes).toString('utf8').trim();
    const result = JSON.parse(resultStr);
    console.log(`[Fabric] Verify surat ${suratId}:`, result);
    return result;
  } catch (error) {
    console.error(`[Fabric] Error verify surat ${suratId}:`, error.message);
    throw error;
  }
}

async function getSuratFromBlockchain(suratId) {
  const contract = await getContract('klinik');

  try {
    const resultBytes = await contract.evaluateTransaction(
      'MedicalContract:GetSuratSakit',
      suratId
    );

    const resultStr = Buffer.from(resultBytes).toString('utf8').trim();
    return JSON.parse(resultStr);
  } catch (error) {
    console.error(`[Fabric] Error get surat ${suratId}:`, error.message);
    throw error;
  }
}

async function getSuratHistory(suratId) {
  const contract = await getContract('klinik');

  try {
    const resultBytes = await contract.evaluateTransaction(
      'MedicalContract:GetHistoryById',
      suratId
    );

    const resultStr = Buffer.from(resultBytes).toString('utf8').trim();
    return JSON.parse(resultStr);
  } catch (error) {
    console.error(`[Fabric] Error get history ${suratId}:`, error.message);
    throw error;
  }
}

async function revokeSurat(suratId, reason) {
  const contract = await getContract('klinik');

  try {
    const resultBytes = await contract.submitTransaction(
      'MedicalContract:RevokeSuratSakit',
      suratId,
      reason
    );

    let result = null;
    const resultStr = Buffer.from(resultBytes).toString('utf8').trim();
    if (resultStr && resultStr.length > 0) {
      try {
        result = JSON.parse(resultStr);
      } catch (e) {
        result = { raw: resultStr };
      }
    }

    console.log(`[Fabric] Surat ${suratId} dicabut: ${reason}`);
    return { success: true, data: result };
  } catch (error) {
    console.error(`[Fabric] Error revoke surat ${suratId}:`, error.message);
    throw error;
  }
}

async function disconnect() {
  if (fabricConnection) {
    fabricConnection.gateway.close();
    fabricConnection.grpcClient.close();
    fabricConnection = null;
    console.log('[Fabric] Disconnected');
  }
}

module.exports = {
  submitSuratToBlockchain,
  verifySuratFromBlockchain,
  getSuratFromBlockchain,
  getSuratHistory,
  revokeSurat,
  disconnect,
};