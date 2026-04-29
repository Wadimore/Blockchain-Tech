// ── Shared Types ──────────────────────────────────────────────────────────────
export interface Jadwal {
  id: number;
  no: number;
  judul: string;
  keluhan: string;
  tanggal: string;
  waktu: string;
  dokter: string;
  status: "menunggu" | "selesai";
}

export interface Pasien {
  id: number;
  nama: string;
  nim: string;
  alamat: string;
  fakultas: string;
  jurusan: string;
  telp: string;
  email: string;
  riwayat: string;
  // Status dihitung otomatis dari jadwal:
  // - tidak ada jadwal = "-"
  // - ada jadwal menunggu = "Menunggu"
  // - semua jadwal selesai = "Selesai"
  statusAktif: "Menunggu" | "Selesai" | "-";
  jadwalMenunggu: Jadwal[];
  jadwalSelesai: Jadwal[];
}

// ── Helper: hitung status otomatis dari jadwal ────────────────────────────────
export function hitungStatus(p: Pasien): "Menunggu" | "Selesai" | "-" {
  if (p.jadwalMenunggu.length > 0) return "Menunggu";
  if (p.jadwalSelesai.length > 0) return "Selesai";
  return "-";
}

// ── Data dummy ────────────────────────────────────────────────────────────────
export const initialPasienData: Pasien[] = [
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
    jadwalMenunggu: [
      { id: 1, no: 1, judul: "Gerd", keluhan: "Sakit Dibagian Leher dan Sering Merasa Mual", tanggal: "Selasa, 14 Oktober 2025", waktu: "13 : 00", dokter: "Dr Rina Mulyani", status: "menunggu" },
    ],
    jadwalSelesai: [],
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
    jadwalMenunggu: [],
    jadwalSelesai: [
      { id: 2, no: 1, judul: "Flu", keluhan: "Demam dan Pilek", tanggal: "Senin, 14 Oktober 2025", waktu: "10 : 00", dokter: "Dr Fitri Amalia", status: "selesai" },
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
    jadwalMenunggu: [],
    jadwalSelesai: [
      { id: 3, no: 1, judul: "Maag", keluhan: "Perut Sakit dan Mual", tanggal: "Minggu, 12 Oktober 2025", waktu: "09 : 00", dokter: "Dr Shulhan Aziz", status: "selesai" },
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
    statusAktif: "-",
    jadwalMenunggu: [],
    jadwalSelesai: [],
  },
];

export default initialPasienData;