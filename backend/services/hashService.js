const crypto = require('crypto');

/**
 * Generate SHA-256 hash dari data surat sakit.
 * Data yang di-hash adalah gabungan field kunci yang membuat surat unik.
 * 
 * @param {Object} suratData
 * @returns {string} hex hash
 */
function generateDocumentHash(suratData) {
  const dataToHash = JSON.stringify({
    suratId: suratData.id,
    mahasiswaId: suratData.mahasiswa_id,
    rekamMedisId: suratData.rekam_medis_id,
    tanggalMulai: suratData.tanggal_mulai,
    tanggalSelesai: suratData.tanggal_selesai,
    keterangan: suratData.keterangan,
    createdAt: suratData.created_at,
  });

  return crypto.createHash('sha256').update(dataToHash).digest('hex');
}

/**
 * Verify hash — bandingkan hash yang di-generate ulang dengan hash yang ada
 */
function verifyHash(suratData, existingHash) {
  const recomputedHash = generateDocumentHash(suratData);
  return recomputedHash === existingHash;
}

module.exports = { generateDocumentHash, verifyHash };
