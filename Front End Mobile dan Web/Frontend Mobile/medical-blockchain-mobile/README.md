# DipoVerify Mobile

Aplikasi mobile Expo untuk mahasiswa. Mahasiswa dapat registrasi, verifikasi email, login, membuat reservasi, melihat notifikasi, dan melihat surat sakit beserta QR/hash blockchain.

## Setup

```bash
cd "Front End Mobile dan Web/Frontend Mobile/medical-blockchain-mobile"
npm install
cp .env.example .env
```

Isi `.env`:

```env
EXPO_PUBLIC_API_URL=http://localhost:3001/api
```

Jika memakai Expo Go di HP fisik, gunakan IP lokal laptop:

```env
EXPO_PUBLIC_API_URL=http://<IP-LOKAL>:3001/api
```

## Menjalankan

```bash
npx expo start --go --lan --clear
```

Jika LAN bermasalah:

```bash
npx expo start --go --tunnel --clear
```

## Akun Demo

Setelah backend menjalankan `npm run db:clean-demo`:

```text
NIM: 21120122140107
Username: syafiq
Password: Demo1234!
```

## Catatan

Jangan commit `.env`, `.expo/`, `node_modules/`, `android/`, `ios/`, atau file credential mobile.
