"use client";

import { useState, useEffect } from "react";
import {
  X, FileDown, Eye, UserRound, Users,
  Shield, CheckCircle, Loader2, Database,
  ChevronRight, ClipboardEdit, RefreshCw,
} from "lucide-react";

const TEAL    = "#4db6ac";
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function getToken(): string {
  if (typeof document === "undefined") return "";
  return document.cookie.split("; ").find((r) => r.startsWith("token="))?.split("=")[1] || "";
}

// ── TYPES ─────────────────────────────────────────────────────────────────────
interface RekamMedisItem {
  id: string;
  user_id?: number;
  pasien_umum_id?: number;
  nama: string;
  nim?: string;
  alamat?: string;
  fakultas?: string;
  jurusan?: string;
  tanggal: string;
  keluhan: string;
  diagnosa: string;
  tindakan: string;
  catatan: string;
  nama_dokter?: string;
  dokter_id?: number;
  tipe: "mahasiswa" | "umum";
  surat_id?: string;
  surat_status?: "pending" | "menunggu_approval_dokter" | "terverifikasi" | "ditolak";
  hash_blockchain?: string;
  verified_at?: string;
  nama_verifikator?: string;
  tanggal_mulai?: string;
  tanggal_selesai?: string;
}

type RekamMedisApiRow = Partial<RekamMedisItem> & {
  id?: string | number;
  nama_pasien?: string;
  name?: string;
  pasien_id?: string | number;
  riwayat?: string;
};
type SuratDetailApiRow = Partial<RekamMedisItem> & {
  nama_pasien?: string;
  tanggal_periksa?: string;
  hash_blockchain?: string;
};

const safeText = (value: unknown): string => (value === null || value === undefined ? "" : String(value));
const displayName = (row: RekamMedisApiRow): string =>
  safeText(row.nama) || safeText(row.nama_pasien) || safeText(row.name) || "-";
const formatDateId = (value?: string): string => {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleDateString("id-ID");
};
const formatLongDateId = (value?: string): string => {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "-"
    : date.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
};

function mergeSuratDetailForPrint(rm: RekamMedisItem, surat?: SuratDetailApiRow): RekamMedisItem {
  if (!surat) return rm;

  return {
    ...rm,
    nama: safeText(surat.nama_pasien) || rm.nama,
    nim: safeText(surat.nim) || rm.nim,
    alamat: safeText(surat.alamat) || rm.alamat,
    fakultas: safeText(surat.fakultas) || rm.fakultas,
    jurusan: safeText(surat.jurusan) || rm.jurusan,
    tanggal: safeText(surat.tanggal_periksa) || rm.tanggal,
    keluhan: safeText(surat.keluhan) || rm.keluhan,
    diagnosa: safeText(surat.diagnosa) || rm.diagnosa,
    tindakan: safeText(surat.tindakan) || rm.tindakan,
    catatan: safeText(surat.catatan) || rm.catatan,
    nama_dokter: safeText(surat.nama_dokter) || rm.nama_dokter,
    hash_blockchain: safeText(surat.hash_blockchain) || rm.hash_blockchain,
    verified_at: safeText(surat.verified_at) || rm.verified_at,
    nama_verifikator: safeText(surat.nama_verifikator) || rm.nama_verifikator,
    tanggal_mulai: safeText(surat.tanggal_mulai) || rm.tanggal_mulai,
    tanggal_selesai: safeText(surat.tanggal_selesai) || rm.tanggal_selesai,
  };
}

// ── STYLES ────────────────────────────────────────────────────────────────────
const overlayStyle: React.CSSProperties = {
  position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.45)",
  display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999,
};
const inputStyle: React.CSSProperties = {
  width: "100%", padding: "8px 10px", border: "1px solid #d0d0d0", borderRadius: 6,
  fontSize: 13, outline: "none", boxSizing: "border-box", backgroundColor: "#f9f9f9",
};
const labelStyle: React.CSSProperties = {
  fontSize: 12, color: "#555", marginBottom: 4, display: "block", fontWeight: 500,
};

// ── STATUS BADGE ──────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status?: string }) {
  if (!status || status === "pending") {
    return <span style={{ backgroundColor: "#fef3c7", color: "#b45309", borderRadius: 999, padding: "3px 12px", fontSize: 11, fontWeight: 600 }}>Menunggu Verifikasi</span>;
  }
  if (status === "menunggu_approval_dokter") {
    return <span style={{ backgroundColor: "#fef3c7", color: "#b45309", borderRadius: 999, padding: "3px 12px", fontSize: 11, fontWeight: 600 }}>Menunggu Approval</span>;
  }
  if (status === "terverifikasi") {
    return <span style={{ backgroundColor: "#d1fae5", color: "#065f46", borderRadius: 999, padding: "3px 12px", fontSize: 11, fontWeight: 600 }}>✓ Terverifikasi</span>;
  }
  return <span style={{ backgroundColor: "#fee2e2", color: "#b91c1c", borderRadius: 999, padding: "3px 12px", fontSize: 11, fontWeight: 600 }}>Ditolak</span>;
}

// ── PRINT HTML ────────────────────────────────────────────────────────────────
function buildPrintHTML(
  rm: RekamMedisItem,
  suratId: string,
  hashBlockchain: string | undefined,
  tanggalMulai: string,
  tanggalSelesai: string,
  qrDataUri?: string,
): string {
  const nomorSKS = `SKS/${new Date().getFullYear()}/${suratId.slice(-6).toUpperCase()}`;
  const isBlockchainLetter = Boolean(hashBlockchain);
  return `<!DOCTYPE html>
<html lang="id"><head><meta charset="UTF-8"/>
<title>SKS — ${rm.nama}</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Times New Roman',Times,serif;font-size:12pt;color:#000;padding:2cm 2.5cm;line-height:1.6}
.kop{text-align:center;padding-bottom:10px;border-bottom:3px double #000;margin-bottom:20px}
.kop h1{font-size:15pt;font-weight:bold;text-transform:uppercase}
.kop h2{font-size:11pt;font-weight:normal;margin-top:3px}
.kop p{font-size:9pt;color:#555;margin-top:3px}
.judul{text-align:center;margin-bottom:4px}
.judul h3{font-size:13pt;font-weight:bold;text-transform:uppercase;text-decoration:underline}
.nomor{text-align:center;font-size:10pt;color:#555;margin-bottom:20px}
table.data{width:100%;border-collapse:collapse;margin-bottom:18px}
table.data td{padding:2px 6px;vertical-align:top;font-size:11pt}
table.data .lbl{width:200px;font-weight:600}
.section-title{font-size:11pt;font-weight:700;margin:14px 0 6px;border-bottom:1px solid #ccc;padding-bottom:3px}
.bc-box{margin-top:10px;border:1.5px solid #0f766e;border-radius:6px;padding:12px 16px;background:#f0fdf4}
.bc-title{font-size:10pt;font-weight:bold;color:#065f46;margin-bottom:8px}
table.bc-table td{padding:2px 4px;font-size:9pt;vertical-align:top}
table.bc-table .bc-lbl{width:180px;font-weight:600;color:#333}
table.bc-table .mono{font-family:'Courier New',monospace;font-size:8pt;word-break:break-all}
.issued-note{margin-top:18px;text-align:right;font-size:10.5pt;color:#333}
.issued-note .date{font-weight:600}
.footer{border-top:1px solid #ccc;margin-top:24px;padding-top:8px;text-align:center;font-size:8pt;color:#999}
@media print{@page{margin:0}body{padding:1.5cm 2cm}}
</style></head><body>
<div class="kop">
  <h1>Klinik Universitas Diponegoro</h1>
  <h2>Unit Pelayanan Kesehatan Mahasiswa</h2>
  <p>Jl. Prof. H. Soedarto, S.H., Tembalang, Semarang 50275 | Telp. (024) 7460058</p>
</div>
<div class="judul"><h3>Surat Keterangan Sakit</h3></div>
<div class="nomor">Nomor: ${nomorSKS}</div>
<p style="margin-bottom:14px;font-size:11pt">Yang bertanda tangan di bawah ini menerangkan bahwa:</p>
<table class="data">
  <tr><td class="lbl">Nama Lengkap</td><td>:</td><td><strong>${rm.nama}</strong></td></tr>
  ${rm.nim ? `<tr><td class="lbl">NIM</td><td>:</td><td>${rm.nim}</td></tr>` : ""}
  ${rm.fakultas ? `<tr><td class="lbl">Fakultas / Jurusan</td><td>:</td><td>${rm.fakultas} / ${rm.jurusan}</td></tr>` : ""}
  ${rm.alamat ? `<tr><td class="lbl">Alamat</td><td>:</td><td>${rm.alamat}</td></tr>` : ""}
  <tr><td class="lbl">Tanggal Pemeriksaan</td><td>:</td><td>${formatLongDateId(rm.tanggal)}</td></tr>
  <tr><td class="lbl">Dokter Pemeriksa</td><td>:</td><td>${rm.nama_dokter || "-"}</td></tr>
</table>
<div class="section-title">Hasil Pemeriksaan</div>
<table class="data">
  <tr><td class="lbl">Keluhan</td><td>:</td><td>${rm.keluhan || "-"}</td></tr>
  <tr><td class="lbl">Diagnosa</td><td>:</td><td>${rm.diagnosa || "-"}</td></tr>
  <tr><td class="lbl">Tindakan</td><td>:</td><td>${rm.tindakan || "-"}</td></tr>
  <tr><td class="lbl">Catatan</td><td>:</td><td>${rm.catatan || "-"}</td></tr>
  <tr><td class="lbl">Istirahat Mulai</td><td>:</td><td>${formatDateId(tanggalMulai || rm.tanggal_mulai)}</td></tr>
  <tr><td class="lbl">Istirahat Selesai</td><td>:</td><td>${formatDateId(tanggalSelesai || rm.tanggal_selesai)}</td></tr>
</table>
<div class="issued-note">
  <div>Semarang, <span class="date">${formatLongDateId(rm.verified_at || new Date().toISOString())}</span></div>
  <div>Dokumen diterbitkan dan diverifikasi secara digital melalui DipoVerify.</div>
</div>
<div class="bc-box">
  <div style="display:flex;align-items:flex-start;gap:20px">
    <div style="flex:1">
      <div class="bc-title">${isBlockchainLetter ? "✅ TERVERIFIKASI — Hyperledger Fabric" : "✅ TERVERIFIKASI OLEH DOKTER"}</div>
      <table class="bc-table">
        <tr><td class="bc-lbl">Nomor SKS</td><td>:</td><td>${nomorSKS}</td></tr>
        ${isBlockchainLetter ? `<tr><td class="bc-lbl">Document Hash (SHA-256)</td><td>:</td><td class="mono">${hashBlockchain}</td></tr>` : ""}
        <tr><td class="bc-lbl">Tipe Pasien</td><td>:</td><td>${rm.tipe === "mahasiswa" ? "Mahasiswa" : "Non Mahasiswa"}</td></tr>
        <tr><td class="bc-lbl">Diverifikasi oleh</td><td>:</td><td>${rm.nama_verifikator || "-"}</td></tr>
        <tr><td class="bc-lbl">Waktu Verifikasi</td><td>:</td><td>${rm.verified_at ? new Date(rm.verified_at).toLocaleString("id-ID") : "-"}</td></tr>
      </table>
    </div>
    ${qrDataUri ? `<div style="text-align:center;flex-shrink:0">
      <img src="${qrDataUri}" style="width:110px;height:110px;display:block" />
      <p style="font-size:8pt;color:#555;margin-top:4px">Scan untuk verifikasi</p>
    </div>` : ""}
  </div>
</div>
<div class="footer">Dokumen diterbitkan oleh Klinik Universitas Diponegoro — DipoVerify • ${nomorSKS}</div>
<script>window.onload=function(){window.print();}<\/script>
</body></html>`;
}

function openPrint(html: string) {
  const w = window.open("", "_blank", "width=900,height=700");
  if (!w) { alert("Pop-up diblokir. Izinkan pop-up untuk mencetak."); return; }
  w.document.write(html);
  w.document.close();
}

async function handlePrint(
  rm: RekamMedisItem,
  suratId: string,
  hashBlockchain: string | undefined,
  tanggalMulai: string,
  tanggalSelesai: string,
) {
  let qrDataUri: string | undefined;
  let printRm = rm;
  let finalHash = hashBlockchain || rm.hash_blockchain;
  let finalTanggalMulai = tanggalMulai || rm.tanggal_mulai || "";
  let finalTanggalSelesai = tanggalSelesai || rm.tanggal_selesai || "";

  try {
    const detailEndpoint = rm.tipe === "umum"
      ? `${API_URL}/api/web/surat-sakit-umum/${suratId}`
      : `${API_URL}/api/web/surat-sakit/${suratId}`;
    const detailRes = await fetch(detailEndpoint, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    const detailJson = await detailRes.json();
    if (detailRes.ok && detailJson.success) {
      const surat = detailJson.data as SuratDetailApiRow;
      printRm = mergeSuratDetailForPrint(rm, surat);
      finalHash = safeText(surat.hash_blockchain) || finalHash;
      finalTanggalMulai = safeText(surat.tanggal_mulai) || finalTanggalMulai;
      finalTanggalSelesai = safeText(surat.tanggal_selesai) || finalTanggalSelesai;
    }
  } catch {
    // Detail gagal diambil: tetap cetak memakai data yang sudah ada di tabel.
  }

  if (finalHash) {
    try {
      const qrEndpoint = rm.tipe === "umum"
        ? `${API_URL}/api/web/surat-sakit-umum/${suratId}/qrcode`
        : `${API_URL}/api/web/surat-sakit/${suratId}/qrcode`;
      const res = await fetch(qrEndpoint, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const json = await res.json();
      if (res.ok && json.data?.qrcode) qrDataUri = json.data.qrcode;
    } catch { /* QR gagal — cetak tanpa QR */ }
  }
  openPrint(buildPrintHTML(printRm, suratId, finalHash, finalTanggalMulai, finalTanggalSelesai, qrDataUri));
}

// ── MODAL GENERATE SKS ────────────────────────────────────────────────────────
function ModalGenerateSKS({
  rm, onClose, onDone,
}: {
  rm: RekamMedisItem;
  onClose: () => void;
  onDone: () => void;
}) {
  type Step = "form" | "saving" | "waiting" | "done";
  const [step,           setStep]           = useState<Step>(rm.surat_id ? "waiting" : "form");
  const [tanggalMulai,   setTanggalMulai]   = useState("");
  const [tanggalSelesai, setTanggalSelesai] = useState("");
  const [keterangan,     setKeterangan]     = useState("");
  const [suratId,        setSuratId]        = useState(rm.surat_id || "");
  const [hashBc,         setHashBc]         = useState(rm.hash_blockchain || "");
  const [suratStatus,    setSuratStatus]    = useState<"pending" | "menunggu_approval_dokter" | "terverifikasi" | "ditolak">(rm.surat_status || "pending");
  const [error,          setError]          = useState("");
  const [checking,       setChecking]       = useState(false);

  // Tentukan endpoint berdasarkan tipe
  const endpoint      = rm.tipe === "umum" ? `${API_URL}/api/web/surat-sakit-umum` : `${API_URL}/api/web/surat-sakit`;
  const endpointById  = (id: string) => rm.tipe === "umum"
    ? `${API_URL}/api/web/surat-sakit-umum/${id}`
    : `${API_URL}/api/web/surat-sakit/${id}`;

  // Step 1: Buat surat sakit
  const handleBuat = async () => {
    if (!tanggalMulai || !tanggalSelesai) { setError("Tanggal mulai dan selesai wajib diisi"); return; }
    setError(""); setStep("saving");
    try {
      const body = rm.tipe === "umum"
        ? { pasien_umum_id: rm.pasien_umum_id, rekam_medis_id: rm.id, tanggal_mulai: tanggalMulai, tanggal_selesai: tanggalSelesai, keterangan }
        : { user_id: rm.user_id, rekam_medis_id: rm.id, tanggal_mulai: tanggalMulai, tanggal_selesai: tanggalSelesai, keterangan };

      const res  = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSuratId(data.data.id);
        setSuratStatus(data.data.status || "pending");
        setHashBc(data.data.hash_blockchain || "");
        setStep("waiting");
      } else {
        setError(data.message || "Gagal membuat surat sakit");
        setStep("form");
      }
    } catch {
      setError("Tidak dapat terhubung ke server");
      setStep("form");
    }
  };

  // Step 2: Cek status verifikasi
  const handleCekStatus = async () => {
    if (!suratId) return;
    setChecking(true);
    try {
      const res  = await fetch(endpointById(suratId), { headers: { Authorization: `Bearer ${getToken()}` } });
      const data = await res.json();
      if (res.ok && data.success) {
        setSuratStatus(data.data.status);
        if (data.data.hash_blockchain) setHashBc(data.data.hash_blockchain);
      }
    } catch { /* ignore */ }
    finally { setChecking(false); }
  };

  // Step 3: Cetak PDF — gunakan hash_blockchain dari server (di-set saat handleCekStatus)
  const handleGenerate = () => {
    if (suratStatus !== "terverifikasi") {
      setError("Surat belum disetujui dokter. Cetak PDF tidak tersedia.");
      return;
    }
    if (!hashBc) {
      setError("Surat belum memiliki hash blockchain. Klik Cek Status lagi setelah approval dokter selesai.");
      return;
    }
    setStep("done");
    onDone();
  };

  return (
    <div style={overlayStyle}>
      <div style={{ backgroundColor: "#fff", borderRadius: 14, padding: "28px 32px", width: 600, maxHeight: "92vh", overflowY: "auto", position: "relative", boxShadow: "0 12px 48px rgba(0,0,0,0.22)" }}>
        <button onClick={onClose} style={{ position: "absolute", top: 14, right: 14, background: "none", border: "none", cursor: "pointer" }}>
          <X size={18} />
        </button>

        <h3 style={{ fontWeight: 700, fontSize: 17, margin: "0 0 4px" }}>Generate Surat Keterangan Sakit</h3>
        <p style={{ fontSize: 12, color: "#888", marginBottom: 20 }}>
          <strong>{rm.nama}</strong> &bull; {rm.diagnosa}
          <span style={{ marginLeft: 8, backgroundColor: rm.tipe === "umum" ? "#fff7ed" : "#eff6ff", color: rm.tipe === "umum" ? "#f97316" : "#3b82f6", borderRadius: 999, padding: "2px 8px", fontSize: 11, fontWeight: 600 }}>
            {rm.tipe === "umum" ? "Non Mahasiswa" : "Mahasiswa"}
          </span>
        </p>

        {/* STEP: FORM */}
        {step === "form" && (
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
              <div style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: "#dbeafe", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <ClipboardEdit size={16} color="#3b82f6" />
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 13 }}>Isi Data Surat Sakit</div>
                <div style={{ fontSize: 11, color: "#888" }}>Surat akan dikirim ke dokter untuk diverifikasi</div>
              </div>
            </div>

            <div style={{ backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: "12px 16px", marginBottom: 18, fontSize: 12 }}>
              <div style={{ fontWeight: 600, color: "#555", marginBottom: 8, textTransform: "uppercase", fontSize: 11 }}>Data Rekam Medis</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 20px" }}>
                <div><span style={{ color: "#888" }}>Pasien:</span> <strong>{rm.nama}</strong></div>
                {rm.nim && <div><span style={{ color: "#888" }}>NIM:</span> {rm.nim}</div>}
                <div><span style={{ color: "#888" }}>Tanggal Periksa:</span> {new Date(rm.tanggal).toLocaleDateString("id-ID")}</div>
                <div><span style={{ color: "#888" }}>Diagnosa:</span> {rm.diagnosa}</div>
                <div><span style={{ color: "#888" }}>Dokter:</span> {rm.nama_dokter || "-"}</div>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px 20px", marginBottom: 18 }}>
              <div>
                <label style={labelStyle}>Tanggal Mulai Istirahat <span style={{ color: "#dc2626" }}>*</span></label>
                <input type="date" style={inputStyle} value={tanggalMulai} onChange={(e) => setTanggalMulai(e.target.value)} />
              </div>
              <div>
                <label style={labelStyle}>Tanggal Selesai Istirahat <span style={{ color: "#dc2626" }}>*</span></label>
                <input type="date" style={inputStyle} value={tanggalSelesai} onChange={(e) => setTanggalSelesai(e.target.value)} />
              </div>
              <div style={{ gridColumn: "1 / -1" }}>
                <label style={labelStyle}>Keterangan Tambahan</label>
                <input style={inputStyle} value={keterangan} onChange={(e) => setKeterangan(e.target.value)} placeholder="Keterangan tambahan (opsional)..." />
              </div>
            </div>

            {error && (
              <div style={{ backgroundColor: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: "8px 14px", marginBottom: 14, fontSize: 12, color: "#dc2626" }}>{error}</div>
            )}

            <div style={{ backgroundColor: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: 8, padding: "10px 14px", marginBottom: 18, fontSize: 12, color: "#1e40af" }}>
              Surat akan dibuat dengan status <strong>Menunggu Verifikasi</strong>. Dokter harus menyetujui sebelum surat dapat dicetak.
            </div>

            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <button onClick={onClose} style={{ padding: "9px 20px", borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: "pointer", border: "1px solid #d0d0d0", backgroundColor: "#fff", color: "#555" }}>Batal</button>
              <button onClick={handleBuat} style={{ backgroundColor: TEAL, color: "#fff", border: "none", borderRadius: 8, padding: "9px 24px", fontWeight: 600, fontSize: 13, cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                Kirim ke Dokter <ChevronRight size={15} />
              </button>
            </div>
          </div>
        )}

        {/* STEP: SAVING */}
        {step === "saving" && (
          <div style={{ textAlign: "center", padding: "40px 0" }}>
            <Loader2 size={36} color={TEAL} style={{ animation: "spin 1s linear infinite", margin: "0 auto 12px" }} />
            <div style={{ fontWeight: 600, fontSize: 14, color: "#333" }}>Memproses...</div>
            <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
          </div>
        )}

        {/* STEP: WAITING */}
        {step === "waiting" && (
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
              <div style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: "#fef3c7", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Shield size={16} color="#d97706" />
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 13 }}>Menunggu Verifikasi Dokter</div>
                <div style={{ fontSize: 11, color: "#888" }}>Surat sudah dikirim ke dashboard dokter</div>
              </div>
            </div>

            <div style={{ backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: "14px 18px", marginBottom: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontSize: 11, color: "#888" }}>ID Surat</div>
                  <div style={{ fontWeight: 600, fontSize: 13, fontFamily: "monospace" }}>{suratId}</div>
                </div>
                <StatusBadge status={suratStatus} />
              </div>
            </div>

            <div style={{ backgroundColor: "#fffbeb", border: "1px solid #fde68a", borderRadius: 10, padding: "12px 16px", marginBottom: 18, fontSize: 12, color: "#92400e" }}>
              Buka <strong>Dashboard Dokter → Verifikasi Dokter</strong> untuk menyetujui, lalu klik <strong>Cek Status</strong>.
            </div>

            {suratStatus === "terverifikasi" && (
              <div style={{ backgroundColor: "#ecfdf5", border: "1px solid #bbf7d0", borderRadius: 10, padding: "12px 16px", marginBottom: 18, fontSize: 12, color: "#065f46" }}>
                ✅ Surat telah diverifikasi! Klik <strong>Generate & Cetak PDF</strong>.
              </div>
            )}
            {suratStatus === "ditolak" && (
              <div style={{ backgroundColor: "#fef2f2", border: "1px solid #fecaca", borderRadius: 10, padding: "12px 16px", marginBottom: 18, fontSize: 12, color: "#b91c1c" }}>
                ❌ Surat ditolak oleh dokter. Silakan buat surat baru.
              </div>
            )}
            {error && (
              <div style={{ backgroundColor: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: "8px 14px", marginBottom: 14, fontSize: 12, color: "#dc2626" }}>{error}</div>
            )}

            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", flexWrap: "wrap" }}>
              <button onClick={onClose} style={{ padding: "9px 20px", borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: "pointer", border: "1px solid #d0d0d0", backgroundColor: "#fff", color: "#555" }}>Tutup</button>
              <button onClick={handleCekStatus} disabled={checking} style={{ padding: "9px 20px", borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: checking ? "not-allowed" : "pointer", border: "1px solid #d0d0d0", backgroundColor: "#fff", color: "#333", display: "flex", alignItems: "center", gap: 6 }}>
                <RefreshCw size={14} /> {checking ? "Mengecek..." : "Cek Status"}
              </button>
              {suratStatus === "terverifikasi" && (
                <button onClick={handleGenerate} style={{ backgroundColor: TEAL, color: "#fff", border: "none", borderRadius: 8, padding: "9px 24px", fontWeight: 600, fontSize: 13, cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                  <FileDown size={15} /> Generate & Cetak PDF
                </button>
              )}
            </div>
          </div>
        )}

        {/* STEP: DONE */}
        {step === "done" && (
          <div>
            <div style={{ textAlign: "center", padding: "16px 0 24px" }}>
              <div style={{ width: 56, height: 56, borderRadius: "50%", backgroundColor: "#d1fae5", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}>
                <CheckCircle size={28} color="#059669" />
              </div>
              <div style={{ fontWeight: 700, fontSize: 17, color: "#111" }}>Surat Berhasil Dibuat!</div>
              <div style={{ fontSize: 12, color: "#888", marginTop: 4 }}>
                Surat telah diverifikasi dan hash disimpan
              </div>
            </div>

            <div style={{ backgroundColor: "#f0fdfc", border: "1px solid #99f6e4", borderRadius: 10, padding: "14px 18px", marginBottom: 20 }}>
              <div style={{ fontWeight: 700, fontSize: 12, color: "#065f46", marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
                <Database size={13} /> Hash Tersimpan
              </div>
              <div style={{ fontSize: 11, fontFamily: "monospace", wordBreak: "break-all", color: "#111" }}>{hashBc}</div>
            </div>

            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <button onClick={onClose} style={{ padding: "9px 20px", borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: "pointer", border: "1px solid #d0d0d0", backgroundColor: "#fff", color: "#555" }}>Tutup</button>
              <button onClick={() => handlePrint(rm, suratId, hashBc, tanggalMulai, tanggalSelesai)}
                style={{ backgroundColor: TEAL, color: "#fff", border: "none", borderRadius: 8, padding: "9px 24px", fontWeight: 600, fontSize: 13, cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                <FileDown size={15} /> Cetak PDF
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── MAIN COMPONENT ────────────────────────────────────────────────────────────
export default function GenerateSuratSection() {
  const [rekamMedisList, setRekamMedisList] = useState<RekamMedisItem[]>([]);
  const [loading,        setLoading]        = useState(true);
  const [activeTab,      setActiveTab]      = useState<"mahasiswa" | "umum">("mahasiswa");
  const [search,         setSearch]         = useState("");
  const [selectedRm,     setSelectedRm]     = useState<RekamMedisItem | null>(null);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${getToken()}` };

      const [resMhs, resUmum, resSuratMhs, resSuratUmum] = await Promise.all([
        fetch(`${API_URL}/api/web/rekam-medis`,       { headers }),
        fetch(`${API_URL}/api/web/rekam-medis-umum`,  { headers }),
        fetch(`${API_URL}/api/web/surat-sakit`,       { headers }),
        fetch(`${API_URL}/api/web/surat-sakit-umum`,  { headers }),
      ]);

      const [dataMhs, dataUmum, dataSurat, dataSuratUmum] = await Promise.all([
        resMhs.json(), resUmum.json(), resSuratMhs.json(), resSuratUmum.json(),
      ]);

      // Map surat mahasiswa (by rekam_medis_id)
      const suratMapMhs: Record<string, { id: string; status: string; hash_blockchain?: string; verified_at?: string; nama_verifikator?: string; tanggal_mulai?: string; tanggal_selesai?: string }> = {};
      for (const s of (dataSurat.data ?? [])) {
        if (s.rekam_medis_id && !suratMapMhs[s.rekam_medis_id]) suratMapMhs[s.rekam_medis_id] = {
          id: s.id, status: s.status, hash_blockchain: s.hash_blockchain,
          verified_at: s.verified_at, nama_verifikator: s.nama_verifikator,
          tanggal_mulai: s.tanggal_mulai, tanggal_selesai: s.tanggal_selesai,
        };
      }

      // Map surat umum (by rekam_medis_id)
      const suratMapUmum: Record<string, { id: string; status: string; hash_blockchain?: string; verified_at?: string; nama_verifikator?: string; tanggal_mulai?: string; tanggal_selesai?: string }> = {};
      for (const s of (dataSuratUmum.data ?? [])) {
        if (s.rekam_medis_id && !suratMapUmum[s.rekam_medis_id]) suratMapUmum[s.rekam_medis_id] = {
          id: s.id, status: s.status, hash_blockchain: s.hash_blockchain,
          verified_at: s.verified_at, nama_verifikator: s.nama_verifikator,
          tanggal_mulai: s.tanggal_mulai, tanggal_selesai: s.tanggal_selesai,
        };
      }

      const mhsRows: RekamMedisItem[] = (dataMhs.data ?? []).map((r: RekamMedisApiRow) => {
        const id = safeText(r.id);
        const surat = suratMapMhs[id];
        return {
          ...(r as RekamMedisItem),
          id,
          nama: displayName(r),
          keluhan: safeText(r.keluhan),
          diagnosa: safeText(r.diagnosa),
          tindakan: safeText(r.tindakan),
          catatan: safeText(r.catatan),
          tanggal: safeText(r.tanggal),
          tipe: "mahasiswa" as const,
          surat_id: surat?.id,
          surat_status: surat?.status as "pending" | "menunggu_approval_dokter" | "terverifikasi" | "ditolak" | undefined,
          hash_blockchain: surat?.hash_blockchain,
          verified_at: surat?.verified_at,
          nama_verifikator: surat?.nama_verifikator,
          tanggal_mulai: surat?.tanggal_mulai,
          tanggal_selesai: surat?.tanggal_selesai,
        };
      });

      const umumRows: RekamMedisItem[] = (dataUmum.data ?? []).map((r: RekamMedisApiRow) => {
        const id = safeText(r.id || r.pasien_id);
        const surat = suratMapUmum[id];
        return {
          ...(r as RekamMedisItem),
          id,
          pasien_umum_id: Number(r.pasien_umum_id || r.pasien_id || r.id) || undefined,
          nama: displayName(r),
          keluhan: safeText(r.keluhan),
          diagnosa: safeText(r.diagnosa || r.riwayat),
          tindakan: safeText(r.tindakan),
          catatan: safeText(r.catatan),
          tanggal: safeText(r.tanggal),
          tipe: "umum" as const,
          surat_id: surat?.id,
          surat_status: surat?.status as "pending" | "menunggu_approval_dokter" | "terverifikasi" | "ditolak" | undefined,
          hash_blockchain: surat?.hash_blockchain,
          verified_at: surat?.verified_at,
          nama_verifikator: surat?.nama_verifikator,
          tanggal_mulai: surat?.tanggal_mulai,
          tanggal_selesai: surat?.tanggal_selesai,
        };
      });

      setRekamMedisList([...mhsRows, ...umumRows]);
    } catch (err) {
      console.error("fetchAll GenerateSurat error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const query = search.toLowerCase();
  const filteredMhs  = rekamMedisList.filter((r) => r.tipe === "mahasiswa" && (safeText(r.nama).toLowerCase().includes(query) || safeText(r.nim).toLowerCase().includes(query)));
  const filteredUmum = rekamMedisList.filter((r) => r.tipe === "umum" && safeText(r.nama).toLowerCase().includes(query));
  const activeList   = activeTab === "mahasiswa" ? filteredMhs : filteredUmum;

  return (
    <div>
      <h2 style={{ fontWeight: 700, fontSize: 22, margin: "0 0 4px", color: "#111" }}>Generate Surat Sakit</h2>
      <p style={{ color: "#888", fontSize: 13, marginBottom: 20 }}>Pilih rekam medis → buat surat → verifikasi dokter → cetak PDF.</p>

      {/* Alur */}
      <div style={{ backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: "10px 16px", marginBottom: 20, display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", fontSize: 12 }}>
        <span style={{ color: "#475569", fontWeight: 500 }}>Alur:</span>
        {[
          { label: "① Pilih Rekam Medis",       color: "#64748b" },
          { label: "② Isi Tanggal Istirahat",    color: "#2563eb" },
          { label: "③ Verifikasi Dokter",        color: "#0f766e" },
          { label: "④ Generate Hash & Cetak PDF",color: "#0f766e" },
        ].map((s, i) => (
          <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 4, color: s.color, fontWeight: 500 }}>
            {i > 0 && <ChevronRight size={12} color="#cbd5e1" />}
            {s.label}
          </span>
        ))}
      </div>

      {/* Tab + Search */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => setActiveTab("mahasiswa")}
            style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "8px 20px", borderRadius: 999, fontSize: 13, fontWeight: 600, cursor: "pointer", border: "none", backgroundColor: activeTab === "mahasiswa" ? "#3b82f6" : "#f0f0f0", color: activeTab === "mahasiswa" ? "#fff" : "#555" }}>
            <Users size={15} /> Mahasiswa
            <span style={{ backgroundColor: activeTab === "mahasiswa" ? "rgba(255,255,255,0.25)" : "#ddd", borderRadius: 999, padding: "1px 8px", fontSize: 11, fontWeight: 700 }}>{filteredMhs.length}</span>
          </button>
          <button onClick={() => setActiveTab("umum")}
            style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "8px 20px", borderRadius: 999, fontSize: 13, fontWeight: 600, cursor: "pointer", border: "none", backgroundColor: activeTab === "umum" ? "#f97316" : "#f0f0f0", color: activeTab === "umum" ? "#fff" : "#555" }}>
            <UserRound size={15} /> Non Mahasiswa
            <span style={{ backgroundColor: activeTab === "umum" ? "rgba(255,255,255,0.25)" : "#ddd", borderRadius: 999, padding: "1px 8px", fontSize: 11, fontWeight: 700 }}>{filteredUmum.length}</span>
          </button>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <input placeholder="Cari nama / NIM..." value={search} onChange={(e) => setSearch(e.target.value)}
            style={{ padding: "8px 14px", border: "1px solid #d0d0d0", borderRadius: 8, fontSize: 13, outline: "none", width: 200 }} />
          <button onClick={fetchAll} style={{ padding: "8px 12px", border: "1px solid #d0d0d0", borderRadius: 8, backgroundColor: "#fff", cursor: "pointer", display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {/* Tabel */}
      <div style={{ backgroundColor: "#fff", border: "1px solid #e0e0e0", borderRadius: 12, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: "2px solid #e0e0e0", backgroundColor: "#fafafa" }}>
                {["Nama",
                  ...(activeTab === "mahasiswa" ? ["NIM", "Fakultas / Jurusan"] : ["Alamat"]),
                  "Tanggal Periksa", "Diagnosa", "Dokter", "Status Surat", "Aksi"
                ].map((h) => (
                  <th key={h} style={{ textAlign: "left", padding: "12px 16px", color: "#333", fontWeight: 600, fontSize: 13, whiteSpace: "nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} style={{ textAlign: "center", padding: "40px", color: "#aaa" }}>Memuat data...</td></tr>
              ) : activeList.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: "center", padding: "40px", color: "#aaa" }}>Tidak ada data rekam medis</td></tr>
              ) : activeList.map((rm) => (
                <tr key={`${rm.tipe}-${rm.id}`} style={{ borderBottom: "1px solid #f0f0f0" }}
                  onMouseEnter={(e) => ((e.currentTarget as HTMLTableRowElement).style.backgroundColor = "#fafffe")}
                  onMouseLeave={(e) => ((e.currentTarget as HTMLTableRowElement).style.backgroundColor = "transparent")}>
                  <td style={{ padding: "12px 16px", fontWeight: 500 }}>{rm.nama}</td>
                  {activeTab === "mahasiswa" ? (
                    <>
                      <td style={{ padding: "12px 16px", color: "#555", fontSize: 12 }}>{rm.nim || "-"}</td>
                      <td style={{ padding: "12px 16px", color: "#555" }}>{rm.fakultas && rm.jurusan ? `${rm.fakultas} / ${rm.jurusan}` : "-"}</td>
                    </>
                  ) : (
                    <td style={{ padding: "12px 16px", color: "#555" }}>{rm.alamat || "-"}</td>
                  )}
                  <td style={{ padding: "12px 16px", color: "#555", whiteSpace: "nowrap" }}>
                    {rm.tanggal ? new Date(rm.tanggal).toLocaleDateString("id-ID") : "-"}
                  </td>
                  <td style={{ padding: "12px 16px", color: "#555", maxWidth: 140, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{rm.diagnosa || "-"}</td>
                  <td style={{ padding: "12px 16px", color: "#555" }}>{rm.nama_dokter || "-"}</td>
                  <td style={{ padding: "12px 16px" }}><StatusBadge status={rm.surat_status} /></td>
                  <td style={{ padding: "12px 16px" }}>
                    {rm.surat_status === "terverifikasi" ? (
                      <button onClick={() => handlePrint(rm, rm.surat_id!, rm.hash_blockchain, rm.tanggal_mulai || "", rm.tanggal_selesai || "")}
                        style={{ display: "inline-flex", alignItems: "center", gap: 5, backgroundColor: "#d1fae5", color: "#065f46", border: "1px solid #bbf7d0", borderRadius: 6, padding: "5px 12px", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                        <Eye size={13} /> Lihat PDF
                      </button>
                    ) : (
                      <button onClick={() => setSelectedRm(rm)}
                        style={{ display: "inline-flex", alignItems: "center", gap: 5, backgroundColor: TEAL, color: "#fff", border: "none", borderRadius: 6, padding: "5px 12px", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                        <FileDown size={13} /> {rm.surat_status === "pending" ? "Cek Status" : "Generate SKS"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedRm && (
        <ModalGenerateSKS
          rm={selectedRm}
          onClose={() => setSelectedRm(null)}
          onDone={fetchAll}
        />
      )}
    </div>
  );
}
