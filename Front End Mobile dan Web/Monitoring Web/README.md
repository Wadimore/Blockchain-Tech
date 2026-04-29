# DipoVerify Monitoring Web

Monitoring Web adalah aplikasi Next.js untuk dashboard admin klinik, dokter, akademik, landing publik, login, dan halaman verifikasi QR surat sakit.

## Fitur

- Dashboard admin untuk pasien, reservasi, rekam medis, surat sakit, dan riwayat.
- Dashboard dokter untuk approval surat sakit.
- Dashboard akademik untuk melihat dan mengunduh surat terverifikasi.
- Halaman publik `/verify/<id>` untuk validasi QR tanpa login.
- Integrasi ke backend melalui `NEXT_PUBLIC_API_URL`.

## Setup

```bash
cd "Front End Mobile dan Web/Monitoring Web"
npm install
cp .env.local.example .env.local
```

Isi `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

Untuk akses dari HP, ganti `localhost` dengan IP lokal laptop.

## Menjalankan

```bash
npm run dev -- --hostname 0.0.0.0 --port 3002
```

Akses:

```text
http://localhost:3002
http://<IP-LOKAL>:3002
```

## Validasi

```bash
npm run lint
npx tsc --noEmit
```

## Catatan

Jangan commit `.env.local`, `.next/`, `node_modules/`, atau `tsconfig.tsbuildinfo`.
