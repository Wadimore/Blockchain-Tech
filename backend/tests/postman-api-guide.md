# Panduan Postman API Surat Sakit Blockchain

Gunakan panduan ini untuk demo manual dan dokumentasi laporan.

## 1. Environment Postman

Buat environment baru, misalnya `Klinik Blockchain Local`.

| Variable | Initial value |
| --- | --- |
| `base_url` | `http://localhost:3001` |
| `token` | kosong |
| `mahasiswa_id` | kosong |
| `surat_id` | kosong |
| `hash_blockchain` | kosong |

Jalankan backend:

```bash
cd /home/capstone/Capstone/backend
npm start
```

## 2. Health Check

**GET** `{{base_url}}/`

Ekspektasi:

```json
{
  "success": true,
  "message": "Medical Blockchain API berjalan"
}
```

## 3. Login Admin

**POST** `{{base_url}}/api/web/auth/login`

Body `raw JSON`:

```json
{
  "username": "admin",
  "password": "Demo1234!"
}
```

Tab **Tests**:

```javascript
const json = pm.response.json();
pm.environment.set("token", json.token || json.data?.token);
```

Ekspektasi: status `200`, response punya `token`.

Untuk request yang butuh login, buka tab **Authorization**:

- Type: `Bearer Token`
- Token: `{{token}}`

## 4. Ambil Data Mahasiswa

**GET** `{{base_url}}/api/web/mahasiswa`

Authorization: Bearer `{{token}}`

Tab **Tests**:

```javascript
const json = pm.response.json();
const first = (json.data || [])[0];
pm.environment.set("mahasiswa_id", first?.id);
```

Ekspektasi: status `200`, `data` berisi daftar mahasiswa.

## 5. Buat Surat Sakit Pending

**POST** `{{base_url}}/api/web/surat-sakit`

Authorization: Bearer `{{token}}`

Body `raw JSON`:

```json
{
  "user_id": "{{mahasiswa_id}}",
  "tanggal_mulai": "2026-04-25",
  "tanggal_selesai": "2026-04-26",
  "keterangan": "Surat sakit demo Postman untuk pengujian blockchain"
}
```

Tab **Tests**:

```javascript
const json = pm.response.json();
pm.environment.set("surat_id", json.data?.id || json.id);
```

Ekspektasi: status `201`, surat tersimpan dengan status awal `pending`.

## 6. Verifikasi Surat dan Submit ke Blockchain

**PATCH** `{{base_url}}/api/web/surat-sakit/{{surat_id}}/approval-dokter`

Authorization: Bearer token dokter, misalnya `budiman / Demo1234!`

Body `raw JSON`:

```json
{
  "status": "disetujui"
}
```

Tab **Tests**:

```javascript
const json = pm.response.json();
pm.environment.set("hash_blockchain", json.data?.hash_blockchain);
```

Ekspektasi:

- status `200`
- `hash_blockchain` terisi
- response memuat data blockchain

## 7. Verifikasi Publik Lewat Blockchain

**GET** `{{base_url}}/api/blockchain/verify/{{surat_id}}`

Tidak perlu Authorization.

Ekspektasi:

```json
{
  "verified": true,
  "status": "VALID"
}
```

## 8. Ambil Data Surat On-Chain

**GET** `{{base_url}}/api/blockchain/data/{{surat_id}}`

Authorization: Bearer `{{token}}`

Ekspektasi: status `200`, response berisi data ledger seperti `id`, `hash`, `dokterID`, `klinikID`, `pasienID`, `status`.

## 9. Ambil Riwayat / Audit Trail

**GET** `{{base_url}}/api/blockchain/history/{{surat_id}}`

Authorization: Bearer `{{token}}`

Ekspektasi: status `200`, response punya array `history`.

## 10. Buat QR Code Surat

**GET** `{{base_url}}/api/surat-sakit/{{surat_id}}/qrcode`

Authorization: Bearer `{{token}}`

Ekspektasi: status `200`, response berisi payload QR dengan `suratId`, `hash`, dan `verifyUrl`.

## 11. Simulasi Scan QR

**POST** `{{base_url}}/api/blockchain/verify-qr`

Body `raw JSON`:

```json
{
  "suratId": "{{surat_id}}",
  "hash": "{{hash_blockchain}}"
}
```

Ekspektasi:

```json
{
  "verified": true,
  "status": "VALID"
}
```

## 12. Cabut / Revoke Surat

**POST** `{{base_url}}/api/blockchain/revoke/{{surat_id}}`

Authorization: Bearer `{{token}}`

Body `raw JSON`:

```json
{
  "reason": "Demo pencabutan surat via Postman"
}
```

Ekspektasi: status `200`, ledger berubah menjadi `REVOKED`.

## 13. Verifikasi Setelah Revoke

**POST** `{{base_url}}/api/blockchain/verify-qr`

Body `raw JSON`:

```json
{
  "suratId": "{{surat_id}}",
  "hash": "{{hash_blockchain}}"
}
```

Ekspektasi:

```json
{
  "verified": false,
  "status": "REVOKED"
}
```

## 14. Pengujian Keamanan Manual

### Tanpa token

**GET** `{{base_url}}/api/blockchain/history/{{surat_id}}`

Tanpa Authorization.

Ekspektasi: status `401`.

### Token palsu

Authorization: Bearer Token

```text
TOKEN_PALSU
```

Ekspektasi: status `401`.

### SQL Injection Login

**POST** `{{base_url}}/api/web/auth/login`

Body:

```json
{
  "username": "' OR '1'='1",
  "password": "' OR '1'='1"
}
```

Ekspektasi: status `400` atau `401`, tidak ada token.

## Catatan Dokumentasi

- Endpoint publik: `/api/blockchain/verify/:id` dan `/api/blockchain/verify-qr`.
- Endpoint admin/internal memakai Bearer token.
- Chaincode query per klinik/dokter (`QueryByKlinik`, `QueryByDokter`) diuji lewat automated test runner, bukan endpoint Postman.
- Untuk bukti performa dan keamanan, gunakan file CSV/HTML report dari folder `backend/tests`.
