export interface JadwalAkademik {
  id: number;
  no: number;
  judul: string;
  keluhan: string;
  tanggal: string;
  waktu: string;
  dokter: string;
  status: "menunggu" | "selesai";
}

export interface PasienAkademik {
  id: number;
  nama: string;
  nim: string;
  alamat: string;
  fakultas: string;
  jurusan: string;
  telp: string;
  email: string;
  riwayat: string;
  statusAktif: "Menunggu" | "Selesai" | "-";
  hash: string;
  statusValidasi: "Terverifikasi" | "Menunggu";
  jadwalMenunggu: JadwalAkademik[];
  jadwalSelesai: JadwalAkademik[];
}

export const initialPasienAkademik: PasienAkademik[] = [
  {
    id: 1,
    nama: "Azriel Fawwaz",
    nim: "21120122140156",
    alamat: "Cirebon",
    fakultas: "Teknik",
    jurusan: "Teknik Geologi",
    telp: "085950518196",
    email: "AzrielFawwaz@gmail.com",
    riwayat: "14/10/2025",
    statusAktif: "Menunggu",
    hash: "3f5e2c0d927bc4a",
    statusValidasi: "Terverifikasi",
    jadwalMenunggu: [
      {
        id: 1,
        no: 1,
        judul: "Gerd",
        keluhan: "Sakit Dibagian Leher dan Sering Merasa Mual",
        tanggal: "Selasa, 14 Oktober 2025",
        waktu: "13 : 00",
        dokter: "Dr. Rina Mulyani",
        status: "menunggu",
      },
    ],
    jadwalSelesai: [
      {
        id: 11,
        no: 1,
        judul: "Pemeriksaan Umum",
        keluhan: "Badan Lemas dan Pusing",
        tanggal: "Senin, 06 Oktober 2025",
        waktu: "09 : 00",
        dokter: "Dr. Rina Mulyani",
        status: "selesai",
      },
      {
        id: 12,
        no: 2,
        judul: "Kontrol Lambung",
        keluhan: "Perut Terasa Penuh dan Sering Sendawa",
        tanggal: "Rabu, 08 Oktober 2025",
        waktu: "10 : 30",
        dokter: "Dr. Fitri Amalia",
        status: "selesai",
      },
    ],
  },
  {
    id: 2,
    nama: "Shulhan Aziz",
    nim: "21120122130123",
    alamat: "Bukit Tinggi",
    fakultas: "Teknik",
    jurusan: "Teknik Komputer",
    telp: "081234567890",
    email: "shulhan@gmail.com",
    riwayat: "14/10/2025",
    statusAktif: "Selesai",
    hash: "7f5e2c0d927bc4a",
    statusValidasi: "Terverifikasi",
    jadwalMenunggu: [],
    jadwalSelesai: [
      {
        id: 2,
        no: 1,
        judul: "Flu",
        keluhan: "Demam dan Pilek",
        tanggal: "Senin, 14 Oktober 2025",
        waktu: "10 : 00",
        dokter: "Dr. Fitri Amalia",
        status: "selesai",
      },
      {
        id: 21,
        no: 2,
        judul: "Kontrol Flu",
        keluhan: "Masih Pilek dan Batuk Ringan",
        tanggal: "Kamis, 09 Oktober 2025",
        waktu: "11 : 00",
        dokter: "Dr. Rina Mulyani",
        status: "selesai",
      },
    ],
  },
  {
    id: 3,
    nama: "Dhanu Satria",
    nim: "21120122140132",
    alamat: "Bogor",
    fakultas: "Teknik",
    jurusan: "Teknik Komputer",
    telp: "082345678901",
    email: "dhanu@gmail.com",
    riwayat: "13/10/2025",
    statusAktif: "Selesai",
    hash: "8f5e2c0d927bc4a",
    statusValidasi: "Terverifikasi",
    jadwalMenunggu: [],
    jadwalSelesai: [
      {
        id: 3,
        no: 1,
        judul: "Maag",
        keluhan: "Perut Sakit dan Mual",
        tanggal: "Minggu, 12 Oktober 2025",
        waktu: "09 : 00",
        dokter: "Dr. Shulhan Aziz",
        status: "selesai",
      },
      {
        id: 31,
        no: 2,
        judul: "Kontrol Maag",
        keluhan: "Nyeri Ulu Hati Berkurang",
        tanggal: "Selasa, 07 Oktober 2025",
        waktu: "08 : 30",
        dokter: "Dr. Rina Mulyani",
        status: "selesai",
      },
    ],
  },
  {
    id: 4,
    nama: "Fitri Amalia",
    nim: "21120122140144",
    alamat: "Bukit Tinggi",
    fakultas: "Saints Matematika",
    jurusan: "Kimia",
    telp: "083456789012",
    email: "fitri@gmail.com",
    riwayat: "13/10/2025",
    statusAktif: "Menunggu",
    hash: "8E0e2c0d927bc4a",
    statusValidasi: "Menunggu",
    jadwalMenunggu: [
      {
        id: 4,
        no: 1,
        judul: "Migrain",
        keluhan: "Kepala Pusing Sebelah",
        tanggal: "Jumat, 10 Oktober 2025",
        waktu: "14 : 00",
        dokter: "Dr. Dhanu Satria",
        status: "menunggu",
      },
    ],
    jadwalSelesai: [
      {
        id: 41,
        no: 1,
        judul: "Pemeriksaan Awal",
        keluhan: "Pusing dan Mata Berkunang",
        tanggal: "Rabu, 01 Oktober 2025",
        waktu: "13 : 00",
        dokter: "Dr. Rina Mulyani",
        status: "selesai",
      },
    ],
  },
];