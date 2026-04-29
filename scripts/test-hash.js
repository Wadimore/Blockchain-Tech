const { generateDocumentHash, verifyHash } = require('../services/hashService');

const surat = {
  id: 'SS-001',
  user_id: 9,
  rekam_medis_id: 'RM-001',
  tanggal_mulai: '2026-04-24 03:35:42',
  tanggal_selesai: '2026-04-27 03:35:42',
  keterangan: 'Istirahat 3 hari',
  created_at: '2026-04-24 03:35:42',
};

const hash1 = generateDocumentHash(surat);
const hash2 = generateDocumentHash(surat);

console.log('HASH 1:', hash1);
console.log('HASH 2:', hash2);
console.log('SAMA:', hash1 === hash2);
console.log('VERIFY:', verifyHash(surat, hash1));