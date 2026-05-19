# DipoVerify - Panduan Demo

Panduan ini menjelaskan alur demo end-to-end untuk sistem DipoVerify: mobile mahasiswa, dashboard web, backend API, MySQL, dan Hyperledger Fabric.

## Mode Demo

Gunakan `localhost` jika semua berjalan di laptop yang sama. Gunakan IP lokal laptop jika mobile Expo atau scan QR dilakukan dari HP fisik.

Contoh format IP lokal:

```text
Backend: http://<IP-LOKAL>:3001
Website Public: http://<IP-LOKAL>:3002
Monitoring Web: http://<IP-LOKAL>:3003
Mobile API: http://<IP-LOKAL>:3001/api
```

File yang perlu disesuaikan:

```env
# backend/.env
BASE_URL=http://<IP-LOKAL>:3001
PUBLIC_WEB_URL=http://<IP-LOKAL>:3002
SERVER_IP=<IP-LOKAL>
CORS_ORIGIN=http://localhost:3002,http://<IP-LOKAL>:3002,http://localhost:3003,http://<IP-LOKAL>:3003,http://<IP-LOKAL>:8081

# Front End Mobile dan Web/Website Public/.env.local
NEXT_PUBLIC_API_URL=http://<IP-LOKAL>:3001
API_URL=http://<IP-LOKAL>:3001

# Front End Mobile dan Web/Monitoring Web/.env.local
NEXT_PUBLIC_API_URL=http://<IP-LOKAL>:3001
API_URL=http://<IP-LOKAL>:3001

# Front End Mobile dan Web/Frontend Mobile/medical-blockchain-mobile/.env
EXPO_PUBLIC_API_URL=http://<IP-LOKAL>:3001/api
```

## Urutan Start

Jalankan dari root project:

```bash
cd ~/Capstone
```

### 1. Fabric Network

Pertama kali setup:

```bash
chmod +x scripts/setup.sh scripts/deploy-chaincode.sh
./scripts/setup.sh
./scripts/deploy-chaincode.sh
```

Start ulang jaringan yang sudah pernah dibuat:

```bash
docker compose up -d
docker ps --format "table {{.Names}}\t{{.Status}}"
```

Stop jaringan:

```bash
docker compose down
```

### 2. Backend API

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env`, lalu siapkan database:

```bash
mysql -u root -p
```

```sql
CREATE DATABASE IF NOT EXISTS medical_blockchain;
CREATE USER IF NOT EXISTS 'dipoverify'@'localhost' IDENTIFIED BY 'change-me';
GRANT ALL PRIVILEGES ON medical_blockchain.* TO 'dipoverify'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

Import dan sinkronkan schema:

```bash
mysql -u dipoverify -p medical_blockchain < schema.sql
npm run db:sync
npm run db:clean-demo
npm start
```

Health check:

```bash
curl http://localhost:3001/api/health
npm run test:workflow
```

### 3. Website Public

```bash
cd "Front End Mobile dan Web/Website Public"
npm install
cp .env.local.example .env.local
npm run dev -- --hostname 0.0.0.0 --port 3002
```

Akses:

```text
http://localhost:3002
http://<IP-LOKAL>:3002
```

Halaman verify publik dari QR memakai base URL website public:

```text
http://<IP-LOKAL>:3002/verify/<id-surat>?tipe=mahasiswa
http://<IP-LOKAL>:3002/verify/<id-surat>?tipe=umum
```

### 4. Monitoring Web

```bash
cd "Front End Mobile dan Web/Monitoring Web"
npm install
cp .env.local.example .env.local
npm run dev -- --hostname 0.0.0.0 --port 3003
```

Akses dashboard:

```text
http://localhost:3003
http://<IP-LOKAL>:3003
```

### 5. Mobile Expo

```bash
cd "Front End Mobile dan Web/Frontend Mobile/medical-blockchain-mobile"
npm install
cp .env.example .env
npx expo start --go --lan --clear
```

Catatan:

- HP dan laptop harus berada di jaringan Wi-Fi yang sama.
- Untuk HP fisik, jangan pakai `localhost`; pakai IP lokal laptop.
- Jika LAN bermasalah, gunakan `npx expo start --go --tunnel --clear`.

## Akun Demo

| Role | Username / NIM | Password |
|------|----------------|----------|
| Admin Klinik | `admin` | `Demo1234!` |
| Akademik | `akademik` | `Demo1234!` |
| Dokter | `budiman` | `Demo1234!` |
| Mahasiswa Mobile | `syafiq` atau NIM `21120122140107` | `Demo1234!` |

## Alur Demo Utama

### 1. Reservasi Mahasiswa dari Mobile

1. Login sebagai mahasiswa di Expo.
2. Buka menu Reservasi, lalu buat reservasi baru.
3. Reservasi tersimpan di backend dan muncul di riwayat mobile.
4. Login sebagai admin di Monitoring Web.
5. Buka tab Reservasi.
6. Ubah status reservasi menjadi disetujui, ditolak, atau selesai.
7. Notifikasi in-app dan push notification dikirim ke mahasiswa.

### 2. Admin Membuat Surat Sakit

1. Login `admin / Demo1234!` di Monitoring Web.
2. Buka Generate Surat Sakit.
3. Pilih Mahasiswa atau Non Mahasiswa.
4. Pilih rekam medis dan isi periode istirahat.
5. Submit surat sakit.
6. Status surat menjadi menunggu approval dokter.

### 3. Dokter Approval Surat

1. Login `budiman / Demo1234!`.
2. Buka dashboard dokter.
3. Setujui surat yang pending.

Yang terjadi di backend:

- Data surat dibuat menjadi hash SHA-256.
- Backend submit transaksi `IssueSuratSakit` ke Hyperledger Fabric.
- Ledger menyimpan hash dan status surat.
- MySQL mengubah status menjadi `terverifikasi` dan menyimpan `hash_blockchain`.

### 4. Admin Cetak PDF dan QR

1. Login kembali sebagai admin.
2. Buka Generate Surat Sakit.
3. Klik refresh atau cek status.
4. Jika sudah terverifikasi, cetak PDF.

QR code mengarah ke:

```text
http://<IP-LOKAL>:3002/verify/<id>?tipe=mahasiswa
http://<IP-LOKAL>:3002/verify/<id>?tipe=umum
```

### 5. Verifikasi Publik

1. Scan QR dari PDF.
2. Browser membuka halaman publik DipoVerify.
3. Sistem membaca data surat dan status blockchain.
4. Hasil dapat berupa terverifikasi, kadaluarsa, dicabut, atau tidak valid.

Endpoint publik tanpa login:

```text
GET /api/surat-sakit/:id/verify
GET /api/surat-sakit-umum/:id/verify
```

## Testing dan Health Check

Jalankan dari folder `backend/`:

| Perintah | Keterangan |
|----------|------------|
| `npm run test:workflow` | End-to-end workflow surat sakit |
| `npm run test:all` | Semua test suite |
| `npm run smtp:test` | Cek koneksi SMTP |
| `npm run db:sync` | Sinkronisasi tabel/kolom |
| `npm run db:clean-demo` | Reset dan isi ulang data demo |

## Troubleshooting

| Masalah | Solusi |
|---------|--------|
| Port 3001/3002/3003 dipakai | `fuser -k 3001/tcp`, `fuser -k 3002/tcp`, atau `fuser -k 3003/tcp` |
| Login web dari IP gagal | Tambahkan origin ke `CORS_ORIGIN`, lalu restart backend |
| QR dari HP error | Pastikan backend dan web dapat diakses dari IP lokal |
| Mobile tidak connect | Pastikan `EXPO_PUBLIC_API_URL` memakai IP lokal, bukan localhost |
| Email tidak terkirim | Gunakan Gmail App Password di `EMAIL_PASS` |
| Surat belum bisa dicetak | Pastikan dokter sudah approve surat |
| Fabric error | Cek `docker compose logs peer0.klinik.medchain.id` |
| Database kurang tabel/kolom | Jalankan `npm run db:sync` |

## Endpoint Penting

```text
# Auth Mobile
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/verify-email?token=...
POST /api/auth/resend-verification

# Surat Sakit Web
GET   /api/web/surat-sakit
POST  /api/web/surat-sakit
PATCH /api/web/surat-sakit/:id/verifikasi
GET   /api/web/surat-sakit/:id/qrcode
GET   /api/web/surat-sakit/:id/blockchain

# Verify Publik
GET /api/surat-sakit/:id/verify
GET /api/surat-sakit-umum/:id/verify

# Reservasi
GET   /api/web/reservasi
PATCH /api/web/reservasi/:id/status
POST  /api/reservasi

# Notifikasi Mobile
GET   /api/notifikasi
PATCH /api/notifikasi/:id/baca
```

## Catatan Keamanan

Jangan upload `.env`, private key, crypto material Fabric di `organizations/`, token GitHub, atau app password email. File tersebut dibuat lokal dari file `.example`.
