# DipoVerify Website Public

Website Public adalah aplikasi Next.js opsional untuk halaman publik atau alur reservasi publik. Aplikasi ini terhubung ke backend DipoVerify melalui environment `NEXT_PUBLIC_API_URL` dan `API_URL`.

## Setup

```bash
cd "Front End Mobile dan Web/Website Public"
npm install
cp .env.local.example .env.local
```

Isi `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001
API_URL=http://localhost:3001
```

Untuk demo dari perangkat lain, gunakan IP lokal laptop.

## Menjalankan

```bash
npm run dev -- --hostname 0.0.0.0 --port 3003
```

Akses:

```text
http://localhost:3003
http://<IP-LOKAL>:3003
```

## Validasi

```bash
npm run lint
npm run build
```

## Catatan

Jangan commit `.env.local`, `.next/`, `node_modules/`, atau hasil build.
