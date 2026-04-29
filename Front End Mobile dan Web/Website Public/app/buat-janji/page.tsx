"use client";

import Image from "next/image";
import { useMemo, useState } from "react";

type ActiveTab = "mahasiswa" | "nonMahasiswa";

type FormDataType = {
  nama: string;
  tanggalLahir: string;
  nim: string;
  jenisKelamin: string;
  alamat: string;
  email: string;
  tanggalReservasi: string;
  waktuReservasi: string;
  keluhan: string;
};

type ReservasiResult = {
  idReservasi: number;
  nomorAntrian: number;
  nama: string;
  tanggalReservasi: string;
  waktuReservasi: string;
  keluhan: string;
};

type ReservasiApiResult = Partial<ReservasiResult> & {
  id?: number;
  no?: number;
};

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const initialFormData: FormDataType = {
  nama: "",
  tanggalLahir: "",
  nim: "",
  jenisKelamin: "",
  alamat: "",
  email: "",
  tanggalReservasi: "",
  waktuReservasi: "",
  keluhan: "",
};

function formatDateForBackend(value: string) {
  return value || "-";
}

function getTipePasien(activeTab: ActiveTab): "Mahasiswa" | "Non Mahasiswa" {
  return activeTab === "mahasiswa" ? "Mahasiswa" : "Non Mahasiswa";
}

function normalizeReservasiResult(data: ReservasiApiResult): ReservasiResult {
  return {
    idReservasi: Number(data.idReservasi ?? data.id ?? 0),
    nomorAntrian: Number(data.nomorAntrian ?? data.no ?? 0),
    nama: data.nama || "-",
    tanggalReservasi: data.tanggalReservasi || "-",
    waktuReservasi: data.waktuReservasi || "-",
    keluhan: data.keluhan || "-",
  };
}

function handleDownloadPDF(result: ReservasiResult) {
  const nomorTampil = String(result.nomorAntrian).padStart(4, "0");
  const content = `
KLINIK MEDIKA PRATAMA - DIPOVERIFY
=====================================
BUKTI RESERVASI PASIEN

No. Antrian    : #${nomorTampil}
Nama Pasien    : ${result.nama}
Tanggal        : ${result.tanggalReservasi}
Waktu          : ${result.waktuReservasi}
Keluhan        : ${result.keluhan}
Status         : Menunggu Konfirmasi

=====================================
Harap simpan bukti ini dan tunjukkan
kepada petugas saat tiba di klinik.
Nomor antrian direset setiap hari.
=====================================
Dicetak pada: ${new Date().toLocaleString("id-ID")}
  `.trim();

  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `reservasi-${String(result.idReservasi).padStart(4, "0")}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

function handlePrint(result: ReservasiResult) {
  const nomorTampil = String(result.nomorAntrian).padStart(4, "0");
  const printWindow = window.open("", "_blank");
  if (!printWindow) return;

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Bukti Reservasi #${nomorTampil}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 40px; max-width: 500px; margin: 0 auto; }
        .header { text-align: center; border-bottom: 2px solid #0d9488; padding-bottom: 16px; margin-bottom: 24px; }
        .header h1 { color: #0d9488; font-size: 18px; margin: 0; }
        .header p  { color: #6b7280; font-size: 13px; margin: 4px 0 0; }
        .nomor { text-align: center; background: #f0fdfa; border: 2px dashed #0d9488; border-radius: 12px; padding: 16px; margin-bottom: 24px; }
        .nomor .label { font-size: 12px; color: #6b7280; }
        .nomor .value { font-size: 48px; font-weight: bold; color: #0d9488; }
        .nomor .sub   { font-size: 12px; color: #9ca3af; margin-top: 4px; }
        table { width: 100%; border-collapse: collapse; }
        td { padding: 8px 0; font-size: 13px; vertical-align: top; }
        td:first-child { color: #6b7280; width: 140px; }
        td:last-child  { color: #111827; font-weight: 500; }
        .footer { margin-top: 24px; padding-top: 16px; border-top: 1px solid #e5e7eb; text-align: center; font-size: 11px; color: #9ca3af; }
        .status { display: inline-block; background: #fef9c3; color: #854d0e; padding: 4px 12px; border-radius: 999px; font-size: 12px; font-weight: 600; }
        @media print { button { display: none; } }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>🩺 Klinik Medika Pratama</h1>
        <p>DipoVerify — Sistem Reservasi Digital</p>
      </div>
      <div class="nomor">
        <div class="label">Nomor Antrian Hari Ini</div>
        <div class="value">#${nomorTampil}</div>
        <div class="sub">Nomor antrian direset setiap hari</div>
      </div>
      <table>
        <tr><td>Nama Pasien</td><td>${result.nama}</td></tr>
        <tr><td>Tanggal</td><td>${result.tanggalReservasi}</td></tr>
        <tr><td>Waktu</td><td>${result.waktuReservasi}</td></tr>
        <tr><td>Keluhan</td><td>${result.keluhan}</td></tr>
        <tr><td>Status</td><td><span class="status">Menunggu Konfirmasi</span></td></tr>
      </table>
      <div class="footer">
        <p>Harap tunjukkan bukti ini kepada petugas saat tiba di klinik.</p>
        <p>Dicetak pada: ${new Date().toLocaleString("id-ID")}</p>
      </div>
      <script>window.onload = () => window.print();<\/script>
    </body>
    </html>
  `);
  printWindow.document.close();
}

export default function BuatJanjiPage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("mahasiswa");
  const [formData, setFormData] = useState<FormDataType>(initialFormData);

  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpAttempts, setOtpAttempts] = useState(0);

  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [reservasiResult, setReservasiResult] = useState<ReservasiResult | null>(null);

  const maxOtpAttempts = 3;

  const resetOtpState = () => {
    setOtp("");
    setOtpSent(false);
    setOtpVerified(false);
    setOtpAttempts(0);
  };

  const resetAllState = () => {
    setFormData(initialFormData);
    resetOtpState();
    setMessage("");
    setError("");
    setReservasiResult(null);
  };

  const handleTabChange = (tab: ActiveTab) => {
    setActiveTab(tab);
    resetAllState();
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError("");
    setMessage("");

    if (name === "email") {
      resetOtpState();
    }
  };

  const validateEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const requiredFields = useMemo(() => {
    return [
      "nama",
      "tanggalLahir",
      "alamat",
      "email",
      "tanggalReservasi",
      "waktuReservasi",
      "keluhan",
    ] as (keyof FormDataType)[];
  }, []);

  const getMissingFields = () =>
    requiredFields.filter((field) => !String(formData[field]).trim());

  const canSendOtp = useMemo(() => {
    return (
      validateEmail(formData.email.trim()) &&
      otpAttempts < maxOtpAttempts &&
      !otpVerified &&
      !isSendingOtp
    );
  }, [formData.email, otpAttempts, otpVerified, isSendingOtp]);

  const handleSendOtp = async () => {
    setError("");
    setMessage("");

    const cleanEmail = formData.email.trim().toLowerCase();

    if (!validateEmail(cleanEmail)) {
      setError("Masukkan email yang valid.");
      return;
    }

    if (otpAttempts >= maxOtpAttempts) {
      setError("Batas pengiriman OTP sudah mencapai 3 kali.");
      return;
    }

    try {
      setIsSendingOtp(true);

      const res = await fetch(`${API_BASE_URL}/api/web/otp/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Gagal mengirim OTP.");

      setOtpSent(true);
      setOtpVerified(false);
      setOtp("");
      setOtpAttempts((prev) => prev + 1);
      setMessage(
        data?.data?.otp
          ? `OTP berhasil dibuat untuk ${cleanEmail}. Kode demo: ${data.data.otp}`
          : `OTP berhasil dikirim ke ${cleanEmail}. Silakan cek email Anda.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan saat mengirim OTP.");
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    setError("");
    setMessage("");

    const cleanEmail = formData.email.trim().toLowerCase();
    const cleanOtp = otp.trim();

    if (!validateEmail(cleanEmail)) {
      setError("Masukkan email yang valid terlebih dahulu.");
      return;
    }

    if (!otpSent) {
      setError("Silakan kirim OTP terlebih dahulu.");
      return;
    }

    if (!cleanOtp) {
      setError("Masukkan kode OTP terlebih dahulu.");
      return;
    }

    if (cleanOtp.length !== 6) {
      setError("Kode OTP harus 6 digit.");
      return;
    }

    try {
      setIsVerifyingOtp(true);

      const res = await fetch(`${API_BASE_URL}/api/web/otp/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, otp: cleanOtp }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "OTP tidak valid.");

      setOtpVerified(true);
      setMessage("OTP sesuai. Email berhasil diverifikasi.");
    } catch (err) {
      setOtpVerified(false);
      setError(err instanceof Error ? err.message : "Gagal memverifikasi OTP.");
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");

    const missing = getMissingFields();
    if (missing.length > 0) {
      setError(`Harap lengkapi data: ${missing.join(", ")}.`);
      return;
    }

    const cleanEmail = formData.email.trim().toLowerCase();
    if (!validateEmail(cleanEmail)) {
      setError("Masukkan email yang valid.");
      return;
    }

    if (!otpVerified) {
      setError("Silakan verifikasi email dengan OTP terlebih dahulu.");
      return;
    }

    const payload = {
      tipe: getTipePasien(activeTab),
      nama: formData.nama.trim(),
      nim: activeTab === "mahasiswa" ? formData.nim.trim() || "-" : "-",
      tanggalLahir: formatDateForBackend(formData.tanggalLahir),
      jenisKelamin: activeTab === "mahasiswa" ? formData.jenisKelamin || "-" : "-",
      alamat: formData.alamat.trim() || "-",
      email: cleanEmail,
      tanggalReservasi: formatDateForBackend(formData.tanggalReservasi),
      waktuReservasi: formData.waktuReservasi,
      keluhan: formData.keluhan.trim(),
    };

    try {
      setIsSubmitting(true);

      const res = await fetch(`${API_BASE_URL}/api/web/reservasi`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Gagal membuat reservasi.");

      setReservasiResult(normalizeReservasiResult(data.data || {}));
      setFormData(initialFormData);
      resetOtpState();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan saat mengirim reservasi."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (reservasiResult) {
    const nomorTampil = String(reservasiResult.nomorAntrian).padStart(4, "0");

    return (
      <main className="min-h-screen flex items-center justify-center px-4 py-8 relative overflow-hidden">
        <div className="absolute inset-0">
          <Image src="/reservasi.png" alt="Background" fill className="object-cover object-center" priority />
          <div className="absolute inset-0 bg-white/10" />
        </div>

        <div className="w-full max-w-lg bg-white/80 backdrop-blur-md rounded-3xl shadow-2xl border border-white/60 p-8 relative z-10 animate-[fadeUp_0.6s_ease_both]">
          <div className="flex flex-col items-center mb-6">
            <div className="w-16 h-16 bg-teal-50 rounded-full flex items-center justify-center mb-3 border-2 border-teal-200">
              <span className="text-3xl">✅</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Reservasi Berhasil!</h1>
            <p className="text-sm text-gray-500 mt-1 text-center">
              Simpan nomor antrian Anda di bawah ini
            </p>
          </div>

          <div className="bg-teal-50 border-2 border-dashed border-teal-300 rounded-2xl p-6 text-center mb-6">
            <p className="text-xs font-semibold text-teal-600 uppercase tracking-widest mb-1">
              Nomor Antrian Hari Ini
            </p>
            <p className="text-5xl font-bold text-teal-600 mb-2">#{nomorTampil}</p>
            <p className="text-xs text-gray-400 mt-1">Nomor antrian direset setiap hari</p>
          </div>

          <div className="bg-gray-50 rounded-2xl p-4 mb-6 space-y-2">
            {[
              { label: "Nama Pasien", value: reservasiResult.nama },
              { label: "Tanggal", value: reservasiResult.tanggalReservasi },
              { label: "Waktu", value: reservasiResult.waktuReservasi },
              { label: "Keluhan", value: reservasiResult.keluhan },
            ].map(({ label, value }) => (
              <div key={label} className="flex justify-between text-sm">
                <span className="text-gray-500">{label}</span>
                <span className="font-semibold text-gray-800 text-right max-w-[60%]">
                  {value}
                </span>
              </div>
            ))}
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Status</span>
              <span className="bg-yellow-100 text-yellow-700 text-xs font-semibold px-3 py-1 rounded-full">
                Menunggu Konfirmasi
              </span>
            </div>
          </div>

          <p className="text-center text-xs text-gray-400 mb-3">
            Nomor antrian wajib disimpan atau diunduh sebagai bukti
          </p>

          <div className="grid grid-cols-2 gap-3 mb-4">
            <button
              onClick={() => handlePrint(reservasiResult)}
              className="flex items-center justify-center gap-2 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl text-sm transition-all"
            >
              🖨️ Cetak
            </button>
            <button
              onClick={() => handleDownloadPDF(reservasiResult)}
              className="flex items-center justify-center gap-2 py-3 bg-teal-500 hover:bg-teal-600 text-white font-semibold rounded-xl text-sm transition-all"
            >
              ⬇️ Unduh
            </button>
          </div>

          <button
            onClick={resetAllState}
            className="w-full py-3 border border-gray-200 hover:bg-gray-50 text-gray-600 font-semibold rounded-xl text-sm transition-all"
          >
            Buat Reservasi Baru
          </button>
        </div>

        <style>{`
          @keyframes fadeUp {
            from { opacity: 0; transform: translateY(24px); }
            to   { opacity: 1; transform: translateY(0); }
          }
        `}</style>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-8 relative overflow-hidden">
      <div className="absolute inset-0">
        <Image src="/reservasi.png" alt="Background Buat Janji" fill className="object-cover object-center" priority />
        <div className="absolute inset-0 bg-white/10" />
      </div>

      <div className="w-full max-w-2xl bg-white/70 backdrop-blur-md rounded-3xl shadow-2xl border border-white/60 p-6 md:p-8 relative z-10 animate-[fadeUp_0.6s_ease_both]">
        <div className="flex flex-col items-center mb-6">
          <div className="w-14 h-14 bg-teal-50 rounded-2xl flex items-center justify-center mb-3 border border-teal-100">
            <span className="text-teal-600 text-xl font-bold">🩺</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Buat Janji</h1>
          <p className="text-sm text-teal-500 font-medium mt-1 text-center">
            Form reservasi pasien dengan verifikasi email OTP
          </p>
        </div>

        <div className="h-px bg-gray-100 mb-6" />

        <div className="mb-6 grid grid-cols-2 rounded-2xl bg-gray-100 p-1">
          <button
            type="button"
            onClick={() => handleTabChange("mahasiswa")}
            className={`rounded-xl px-4 py-3 text-sm font-semibold transition-all ${
              activeTab === "mahasiswa"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-600 hover:text-gray-800"
            }`}
          >
            Mahasiswa
          </button>
          <button
            type="button"
            onClick={() => handleTabChange("nonMahasiswa")}
            className={`rounded-xl px-4 py-3 text-sm font-semibold transition-all ${
              activeTab === "nonMahasiswa"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-600 hover:text-gray-800"
            }`}
          >
            Non Mahasiswa
          </button>
        </div>

        <div
          className={`mb-4 px-4 py-2 rounded-xl text-xs font-semibold text-center ${
            activeTab === "mahasiswa"
              ? "bg-teal-50 text-teal-700"
              : "bg-orange-50 text-orange-700"
          }`}
        >
          {activeTab === "mahasiswa"
            ? "🎓 Form untuk Mahasiswa — NIM opsional, jenis kelamin tersedia"
            : "👤 Form untuk Pasien Umum / Non Mahasiswa"}
        </div>

        {message && (
          <div className="mb-4 px-4 py-3 bg-green-50 border border-green-100 rounded-xl text-sm text-green-700">
            {message}
          </div>
        )}

        {error && (
          <div className="mb-4 px-4 py-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {activeTab === "mahasiswa" && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-gray-500 block mb-1.5">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    name="nama"
                    value={formData.nama}
                    onChange={handleInputChange}
                    placeholder="Masukkan nama lengkap"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm outline-none bg-gray-50 focus:border-teal-400 focus:bg-white transition-all"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 block mb-1.5">
                    Tanggal Lahir
                  </label>
                  <input
                    type="date"
                    name="tanggalLahir"
                    value={formData.tanggalLahir}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm outline-none bg-gray-50 focus:border-teal-400 focus:bg-white transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-500 block mb-1.5">
                  NIM <span className="text-gray-400">(opsional)</span>
                </label>
                <input
                  type="text"
                  name="nim"
                  value={formData.nim}
                  onChange={handleInputChange}
                  placeholder="Masukkan NIM"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm outline-none bg-gray-50 focus:border-teal-400 focus:bg-white transition-all"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-500 block mb-1.5">
                  Jenis Kelamin
                </label>
                <select
                  name="jenisKelamin"
                  value={formData.jenisKelamin}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm outline-none bg-gray-50 focus:border-teal-400 focus:bg-white transition-all"
                >
                  <option value="">Pilih Jenis Kelamin</option>
                  <option value="Laki-laki">Laki-laki</option>
                  <option value="Perempuan">Perempuan</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-500 block mb-1.5">
                  Alamat
                </label>
                <textarea
                  name="alamat"
                  value={formData.alamat}
                  onChange={handleInputChange}
                  rows={3}
                  placeholder="Masukkan alamat"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm outline-none bg-gray-50 focus:border-teal-400 focus:bg-white transition-all resize-none"
                />
              </div>
            </>
          )}

          {activeTab === "nonMahasiswa" && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-gray-500 block mb-1.5">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    name="nama"
                    value={formData.nama}
                    onChange={handleInputChange}
                    placeholder="Masukkan nama lengkap"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm outline-none bg-gray-50 focus:border-teal-400 focus:bg-white transition-all"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 block mb-1.5">
                    Tanggal Lahir
                  </label>
                  <input
                    type="date"
                    name="tanggalLahir"
                    value={formData.tanggalLahir}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm outline-none bg-gray-50 focus:border-teal-400 focus:bg-white transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-500 block mb-1.5">
                  Alamat
                </label>
                <textarea
                  name="alamat"
                  value={formData.alamat}
                  onChange={handleInputChange}
                  rows={3}
                  placeholder="Masukkan alamat"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm outline-none bg-gray-50 focus:border-teal-400 focus:bg-white transition-all resize-none"
                />
              </div>
            </>
          )}

          <div className="rounded-2xl border border-gray-200 bg-white/60 p-4">
            <label className="text-xs font-semibold text-gray-500 block mb-1.5">
              Email
            </label>
            <div className="flex flex-col md:flex-row gap-3">
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="contoh@email.com"
                autoComplete="email"
                className="flex-1 px-4 py-3 border border-gray-200 rounded-xl text-sm outline-none bg-gray-50 focus:border-teal-400 focus:bg-white transition-all"
              />
              <button
                type="button"
                onClick={handleSendOtp}
                disabled={!canSendOtp || isSendingOtp}
                className="rounded-xl px-5 py-3 bg-teal-500 hover:bg-teal-600 disabled:bg-teal-300 text-white text-sm font-semibold transition-all"
              >
                {isSendingOtp ? "Mengirim..." : otpSent ? "Kirim Ulang OTP" : "Kirim OTP"}
              </button>
            </div>

            <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
              <span>Maksimal kirim OTP: {maxOtpAttempts} kali</span>
              <span>Terkirim: {otpAttempts}/{maxOtpAttempts}</span>
            </div>

            <div className="mt-4 px-4 py-4 bg-amber-50 border border-amber-100 rounded-xl">
              <p className="mb-3 text-sm text-amber-800">
                {otpSent ? (
                  <>
                    Kode OTP sudah dikirim ke{" "}
                    <span className="font-semibold">{formData.email.trim()}</span>.
                    Silakan cek email lalu masukkan kode OTP di bawah ini.
                  </>
                ) : (
                  <>Setelah klik Kirim OTP, masukkan 6 digit kode OTP di kolom bawah ini.</>
                )}
              </p>

              <label className="text-xs font-semibold text-gray-500 block mb-1.5">
                Masukkan Kode OTP
              </label>
              <div className="flex flex-col md:flex-row gap-3">
                <input
                  type="text"
                  name="otp"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="______"
                  className="flex-1 px-4 py-3 border border-gray-200 rounded-xl text-sm text-center outline-none bg-gray-50 focus:border-teal-400 focus:bg-white tracking-[0.35em] transition-all"
                />
                <button
                  type="button"
                  onClick={handleVerifyOtp}
                  disabled={isVerifyingOtp || otpVerified || !otpSent}
                  className="rounded-xl px-5 py-3 bg-teal-500 hover:bg-teal-600 disabled:bg-teal-300 text-white text-sm font-semibold transition-all"
                >
                  {otpVerified
                    ? "Terverifikasi"
                    : isVerifyingOtp
                    ? "Memverifikasi..."
                    : "Verifikasi OTP"}
                </button>
              </div>

              {otpVerified ? (
                <p className="mt-3 text-sm font-medium text-emerald-700">
                  OTP sesuai. Sekarang Anda bisa mengirim reservasi.
                </p>
              ) : (
                <p className="mt-2 text-xs text-gray-500">
                  OTP dimasukkan di kolom ini, bukan di kolom email.
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-gray-500 block mb-1.5">
                Tanggal Reservasi
              </label>
              <input
                type="date"
                name="tanggalReservasi"
                value={formData.tanggalReservasi}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm outline-none bg-gray-50 focus:border-teal-400 focus:bg-white transition-all"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 block mb-1.5">
                Waktu Reservasi
              </label>
              <input
                type="time"
                name="waktuReservasi"
                value={formData.waktuReservasi}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm outline-none bg-gray-50 focus:border-teal-400 focus:bg-white transition-all"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-500 block mb-1.5">
              Keluhan
            </label>
            <textarea
              name="keluhan"
              value={formData.keluhan}
              onChange={handleInputChange}
              rows={4}
              placeholder="Tuliskan keluhan Anda"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm outline-none bg-gray-50 focus:border-teal-400 focus:bg-white transition-all resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !otpVerified}
            className="w-full py-3 bg-teal-500 hover:bg-teal-600 disabled:bg-teal-300 text-white font-semibold rounded-xl text-sm transition-all duration-200 hover:-translate-y-0.5 shadow-lg shadow-teal-200"
          >
            {isSubmitting ? "Mengirim Reservasi..." : "Kirim Reservasi"}
          </button>
        </form>

        <p className="text-center text-xs text-gray-400 mt-6">
          Reservasi hanya dapat dikirim setelah email berhasil diverifikasi
        </p>
      </div>

      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(24px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </main>
  );
}
