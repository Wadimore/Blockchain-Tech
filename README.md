# DipoVerify - Blockchain Medical Letter Verification

DipoVerify adalah sistem rekam medis dan verifikasi surat sakit berbasis Hyperledger Fabric. Data operasional klinik disimpan off-chain di MySQL, sedangkan hash surat sakit dicatat on-chain agar keaslian dokumen dapat diverifikasi melalui QR code.

Project ini berisi backend Express, smart contract Fabric, website publik untuk landing dan reservasi, dashboard monitoring untuk admin/dokter/akademik, dan aplikasi mobile Expo untuk mahasiswa.

## Fitur Utama

- Login role admin, dokter, akademik, dan mahasiswa.
- Pengelolaan pasien mahasiswa dan non-mahasiswa.
- Rekam medis, reservasi, dan generate surat sakit.
- Approval dokter sebelum hash surat sakit dikirim ke blockchain.
- Verifikasi publik melalui QR code tanpa login.
- Aplikasi mobile mahasiswa untuk reservasi, notifikasi, dan melihat surat sakit.
- Reset data demo dan test workflow backend.

## Stack

| Layer | Teknologi |
|-------|-----------|
| Backend | Node.js, Express, MySQL |
| Blockchain | Hyperledger Fabric 2.5, chaincode Node.js |
| Web monitoring | Next.js, React, Tailwind CSS |
| Website public | Next.js, React |
| Mobile | Expo, React Native |
| Monitoring infra | Prometheus, Grafana |

## Struktur Project

```text
Capstone/
├── backend/                                      # Express API, MySQL, Fabric service
│   ├── controllers/                              # controller mobile dan website
│   ├── routes/                                   # route /api
│   ├── services/                                 # Fabric, hash, email, push notification
│   ├── scripts/                                  # sync schema, seed demo, clean demo
│   ├── tests/                                    # workflow, suite, throughput
│   └── schema.sql                                # skema MySQL
├── chaincode/medical/                            # smart contract Hyperledger Fabric
├── Front End Mobile dan Web/
│   ├── Website Public/                           # landing page dan reservasi publik
│   ├── Monitoring Web/                           # dashboard admin/dokter/akademik
│   └── Frontend Mobile/medical-blockchain-mobile/ # aplikasi Expo mahasiswa
├── monitoring/                                   # Prometheus dan Grafana provisioning
├── scripts/                                      # setup dan deploy Fabric
├── configtx.yaml                                 # konfigurasi channel Fabric
├── crypto-config.yaml                            # konfigurasi crypto material Fabric
├── docker-compose.yaml                           # jaringan Fabric + CouchDB + monitoring
├── databasewebsite_dipoverify.sql                # dump alternatif
└── README-DEMO.md                                # panduan demo end-to-end
```

## File yang Tidak Di-commit

File berikut sengaja di-ignore karena berisi secret, hasil build, dependency, atau artefak runtime:

- `.env`, `.env.local`, dan varian environment lokal.
- `node_modules/`, `.next/`, `.expo/`, `dist/`, `build/`, `coverage/`.
- `organizations/`, `channel-artifacts/`, `data/`, file `*.pem`, `*.key`, `*.block`, `*.tx`.
- `backend/uploads/`, `backend/backups/`, dan file kerja lokal.

Gunakan file contoh berikut untuk membuat konfigurasi lokal:

- `.env.example`
- `backend/.env.example`
- `Front End Mobile dan Web/Monitoring Web/.env.local.example`
- `Front End Mobile dan Web/Website Public/.env.local.example`
- `Front End Mobile dan Web/Frontend Mobile/medical-blockchain-mobile/.env.example`

## Port Default

Gunakan `localhost` jika semua layanan dibuka dari laptop yang sama. Jika diakses dari HP fisik, Expo Go, atau perangkat lain di Wi-Fi yang sama, gunakan IP lokal laptop, misalnya `http://<IP-LOKAL>:3001`.

| Layanan | Port | URL lokal |
|---------|------|-----------|
| Backend API | 3001 | `http://localhost:3001` |
| Website Public | 3002 | `http://localhost:3002` |
| Monitoring Web | 3003 | `http://localhost:3003` |
| Mobile API | 3001 | `http://<IP-LOKAL>:3001/api` |

Contoh konfigurasi saat memakai IP lokal:

```env
# backend/.env
BASE_URL=http://<IP-LOKAL>:3001
PUBLIC_WEB_URL=http://<IP-LOKAL>:3002
SERVER_IP=<IP-LOKAL>
CORS_ORIGIN=http://localhost:3002,http://localhost:3003,http://<IP-LOKAL>:3002,http://<IP-LOKAL>:3003,http://<IP-LOKAL>:8081

# Front End Mobile dan Web/Website Public/.env.local
NEXT_PUBLIC_API_URL=http://<IP-LOKAL>:3001
API_URL=http://<IP-LOKAL>:3001

# Front End Mobile dan Web/Monitoring Web/.env.local
NEXT_PUBLIC_API_URL=http://<IP-LOKAL>:3001
API_URL=http://<IP-LOKAL>:3001

# Front End Mobile dan Web/Frontend Mobile/medical-blockchain-mobile/.env
EXPO_PUBLIC_API_URL=http://<IP-LOKAL>:3001/api
```

## Prasyarat

- Node.js 20.x dan npm.
- Docker dan Docker Compose v2.
- MySQL 8.x.
- Hyperledger Fabric binaries 2.5.x: `cryptogen`, `configtxgen`, `peer`.
- Expo Go atau Android/iOS emulator untuk mobile.

## Setup Singkat

Clone repository:

```bash
git clone https://github.com/Wadimore/Blockchain-Tech.git
cd Blockchain-Tech
```

Install dependency backend:

```bash
cd backend
npm install
cp .env.example .env
cd ..
```

Install dependency chaincode:

```bash
cd chaincode/medical
npm install
cd ../..
```

Install dependency web monitoring:

```bash
cd "Front End Mobile dan Web/Monitoring Web"
npm install
cp .env.local.example .env.local
cd ../..
```

Install dependency website public:

```bash
cd "Front End Mobile dan Web/Website Public"
npm install
cp .env.local.example .env.local
cd ../..
```

Install dependency mobile:

```bash
cd "Front End Mobile dan Web/Frontend Mobile/medical-blockchain-mobile"
npm install
cp .env.example .env
cd ../../..
```

## Database

Buat database dan user MySQL:

```sql
CREATE DATABASE IF NOT EXISTS medical_blockchain;
CREATE USER IF NOT EXISTS 'dipoverify'@'localhost' IDENTIFIED BY 'change-me';
GRANT ALL PRIVILEGES ON medical_blockchain.* TO 'dipoverify'@'localhost';
FLUSH PRIVILEGES;
```

Import schema:

```bash
mysql -u dipoverify -p medical_blockchain < backend/schema.sql
cd backend
npm run db:sync
npm run db:clean-demo
```

## Menjalankan Project

Jalankan Fabric network:

```bash
chmod +x scripts/setup.sh scripts/deploy-chaincode.sh
./scripts/setup.sh
./scripts/deploy-chaincode.sh
```

Jalankan backend:

```bash
cd backend
npm start
```

Jalankan Website Public:

```bash
cd "Front End Mobile dan Web/Website Public"
npm run dev -- --hostname 0.0.0.0 --port 3002
```

Jalankan Monitoring Web:

```bash
cd "Front End Mobile dan Web/Monitoring Web"
npm run dev -- --hostname 0.0.0.0 --port 3003
```

Jalankan mobile:

```bash
cd "Front End Mobile dan Web/Frontend Mobile/medical-blockchain-mobile"
npx expo start --go --lan --clear
```

## Akun Demo

Setelah menjalankan `npm run db:clean-demo` dari folder `backend/`:

| Role | Username / NIM | Password |
|------|----------------|----------|
| Admin Klinik | `admin` | `Demo1234!` |
| Akademik | `akademik` | `Demo1234!` |
| Dokter | `budiman` | `Demo1234!` |
| Mahasiswa | `syafiq` atau NIM `21120122140107` | `Demo1234!` |

## Testing

Perintah berikut dijalankan dari folder `backend/`:

```bash
npm run test:workflow
npm run test:all
npm run smtp:test
```

Untuk web monitoring:

```bash
cd "Front End Mobile dan Web/Monitoring Web"
npm run lint
npx tsc --noEmit
```

Untuk website public:

```bash
cd "Front End Mobile dan Web/Website Public"
npm run lint
npx tsc --noEmit
```

## Dokumentasi Tambahan

- [README-DEMO.md](README-DEMO.md) - alur demo end-to-end.
- [Monitoring Web README](Front%20End%20Mobile%20dan%20Web/Monitoring%20Web/README.md)
- [Website Public README](Front%20End%20Mobile%20dan%20Web/Website%20Public/README.md)
- [Mobile README](Front%20End%20Mobile%20dan%20Web/Frontend%20Mobile/medical-blockchain-mobile/README.md)

## Catatan Keamanan

Jangan commit `.env`, crypto material Fabric, private key, token GitHub, app password email, atau hasil build. Semua konfigurasi lokal harus dibuat dari file `.example`.
