const crypto = require('crypto');

function normalizeDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

function generateDocumentHash(suratData) {
  const dataToHash = JSON.stringify({
    suratId: suratData.id,
    userId: suratData.user_id,
    pasienUmumId: suratData.pasien_umum_id,
    rekamMedisId: suratData.rekam_medis_id,
    tanggalMulai: normalizeDate(suratData.tanggal_mulai),
    tanggalSelesai: normalizeDate(suratData.tanggal_selesai),
    keterangan: suratData.keterangan || '',
  });

  return crypto.createHash('sha256').update(dataToHash).digest('hex');
}

function verifyHash(suratData, existingHash) {
  const recomputedHash = generateDocumentHash(suratData);
  return recomputedHash === existingHash;
}

module.exports = { generateDocumentHash, verifyHash };
