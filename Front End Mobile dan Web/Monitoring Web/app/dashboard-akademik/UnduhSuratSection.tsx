"use client";

import { useEffect, useMemo, useState } from "react";
import { Eye, RefreshCw, Loader2, Search, FileText, GraduationCap } from "lucide-react";
import { useSocket } from "../hooks/useSocket";

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const TEAL = "#4db6ac";

interface RekamMedisItem {
  id: string;
  user_id?: number;
  nama?: string;
  nim?: string;
  alamat?: string;
  alamat_domisili?: string;
  fakultas?: string;
  jurusan?: string;
  tanggal: string;
  keluhan: string;
  diagnosa: string;
  tindakan: string;
  catatan: string;
  nama_dokter?: string;
  dokter_id?: number;

  surat_id?: string;
  surat_status?: "pending" | "terverifikasi" | "ditolak";
  hash_blockchain?: string;
  verified_at?: string;
  nama_verifikator?: string;
  signature_verifikator?: string;
  tanggal_mulai?: string;
  tanggal_selesai?: string;
}

interface MahasiswaProfileItem {
  id?: number;
  user_id?: number;
  nama?: string;
  name?: string;
  nim?: string;
  alamat?: string;
  alamat_domisili?: string;
  fakultas?: string;
  jurusan?: string;
  angkatan?: string;
  semester?: string;
}

interface SuratInfo {
  id: string;
  rekam_medis_id?: string;
  status: "pending" | "terverifikasi" | "ditolak";
  hash_blockchain?: string;
  verified_at?: string;
  nama_verifikator?: string;
  signature_verifikator?: string;
  tanggal_mulai?: string;
  tanggal_selesai?: string;
}

function getToken(): string {
  if (typeof document === "undefined") return "";
  return (
    document.cookie
      .split("; ")
      .find((r) => r.startsWith("token="))
      ?.split("=")[1] || ""
  );
}

function formatTgl(value?: string | null) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
}

function formatTglLong(value?: string | null) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function escapeHtml(value?: string | null) {
  if (!value) return "-";
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttr(value?: string | null) {
  return escapeHtml(value).replaceAll("`", "&#096;");
}

function normalizeUploadUrl(filename?: string | null) {
  if (!filename) return "";
  if (filename.startsWith("http://") || filename.startsWith("https://") || filename.startsWith("data:")) return filename;
  return `${BACKEND_URL.replace(/\/+$/, "")}/uploads/${filename.replace(/^\/+/, "")}`;
}

async function fetchQRCode(suratId: string) {
  const res = await fetch(`${BACKEND_URL}/api/web/surat-sakit/${suratId}/qrcode`, {
    headers: { Authorization: `Bearer ${getToken()}` },
    cache: "no-store",
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.success) {
    throw new Error(data?.message || "Gagal membuat QR Code surat.");
  }
  return data.data?.qrcode as string | undefined;
}

function buildPrintHTML(rm: RekamMedisItem, qrcode?: string): string {
  const suratId = rm.surat_id ?? "UNKNOWN";
  const hashBlockchain = rm.hash_blockchain ?? "-";
  const tanggalMulai = rm.tanggal_mulai ?? rm.tanggal ?? "";
  const tanggalSelesai = rm.tanggal_selesai ?? rm.tanggal ?? "";
  const nomorSKS = `SKS/${new Date().getFullYear()}/${suratId.slice(-6).toUpperCase()}`;

  const alamat = rm.alamat_domisili || rm.alamat || "-";
  const nama = escapeHtml(rm.nama || "-");
  const nim = escapeHtml(rm.nim || "-");
  const fakultas = escapeHtml(rm.fakultas || "-");
  const jurusan = escapeHtml(rm.jurusan || "-");
  const dokter = escapeHtml(rm.nama_dokter || "-");
  const verifikator = escapeHtml(
    rm.nama_verifikator || rm.nama_dokter || "Dokter Pemeriksa"
  );
  const keluhan = escapeHtml(rm.keluhan || "-");
  const diagnosa = escapeHtml(rm.diagnosa || "-");
  const tindakan = escapeHtml(rm.tindakan || "-");
  const catatan = escapeHtml(rm.catatan || "-");
  const signatureUrl = normalizeUploadUrl(rm.signature_verifikator);
  const signatureHtml = signatureUrl
    ? `<img class="ttd-img" src="${escapeAttr(signatureUrl)}" alt="Tanda tangan dokter"/>`
    : `<div class="ttd-spacer"></div>`;
  const qrHtml = qrcode
    ? `<div class="qr-box"><img src="${escapeAttr(qrcode)}" alt="QR Code verifikasi"/><div>Scan untuk verifikasi</div></div>`
    : "";

  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8"/>
<title>SKS — ${nama}</title>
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
.bc-content{display:flex;gap:14px;align-items:flex-start}
table.bc-table td{padding:2px 4px;font-size:9pt;vertical-align:top}
table.bc-table .bc-lbl{width:180px;font-weight:600;color:#333}
table.bc-table .mono{font-family:'Courier New',monospace;font-size:8pt;word-break:break-all}
.qr-box{width:96px;text-align:center;font-size:7.5pt;color:#065f46;font-weight:bold;line-height:1.2;flex:0 0 auto}
.qr-box img{display:block;width:96px;height:96px;margin:0 auto 4px}
.ttd-wrap{display:flex;justify-content:flex-end;margin-top:20px}
.ttd{text-align:center;min-width:200px}
.ttd .kota{font-size:11pt;margin-bottom:4px}
.ttd-img{display:block;width:155px;height:64px;object-fit:contain;margin:0 auto}
.ttd-spacer{height:64px}
.ttd .nama{font-size:12pt;font-weight:bold;text-decoration:underline}
.footer{border-top:1px solid #ccc;margin-top:24px;padding-top:8px;text-align:center;font-size:8pt;color:#999}
@media print{@page{margin:0}body{padding:1.5cm 2cm}}
</style>
</head>
<body>
<div class="kop">
  <h1>Klinik Universitas Diponegoro</h1>
  <h2>Unit Pelayanan Kesehatan Mahasiswa</h2>
  <p>Jl. Prof. H. Soedarto, S.H., Tembalang, Semarang 50275 | Telp. (024) 7460058</p>
</div>

<div class="judul"><h3>Surat Keterangan Sakit</h3></div>
<div class="nomor">Nomor: ${nomorSKS}</div>

<p style="margin-bottom:14px;font-size:11pt">Yang bertanda tangan di bawah ini menerangkan bahwa:</p>

<table class="data">
  <tr><td class="lbl">Nama Lengkap</td><td>:</td><td><strong>${nama}</strong></td></tr>
  <tr><td class="lbl">NIM</td><td>:</td><td>${nim}</td></tr>
  <tr><td class="lbl">Fakultas / Jurusan</td><td>:</td><td>${fakultas} / ${jurusan}</td></tr>
  <tr><td class="lbl">Alamat</td><td>:</td><td>${escapeHtml(alamat)}</td></tr>
  <tr><td class="lbl">Tanggal Pemeriksaan</td><td>:</td><td>${formatTglLong(rm.tanggal)}</td></tr>
  <tr><td class="lbl">Dokter Pemeriksa</td><td>:</td><td>${dokter}</td></tr>
</table>

<div class="section-title">Hasil Pemeriksaan</div>
<table class="data">
  <tr><td class="lbl">Keluhan</td><td>:</td><td>${keluhan}</td></tr>
  <tr><td class="lbl">Diagnosa</td><td>:</td><td>${diagnosa}</td></tr>
  <tr><td class="lbl">Tindakan</td><td>:</td><td>${tindakan}</td></tr>
  <tr><td class="lbl">Catatan</td><td>:</td><td>${catatan}</td></tr>
  <tr><td class="lbl">Istirahat Mulai</td><td>:</td><td>${formatTglLong(tanggalMulai)}</td></tr>
  <tr><td class="lbl">Istirahat Selesai</td><td>:</td><td>${formatTglLong(tanggalSelesai)}</td></tr>
</table>

<div class="ttd-wrap">
  <div class="ttd">
    <p class="kota">Semarang, ${formatTglLong(rm.verified_at || new Date().toISOString())}</p>
    ${signatureHtml}
    <p class="nama">${verifikator}</p>
    <p style="font-size:10pt;color:#555">Dokter Pemeriksa</p>
  </div>
</div>

<div class="bc-box">
  <div class="bc-title">✅ TERVERIFIKASI — Hyperledger Fabric</div>
  <div class="bc-content">
  ${qrHtml}
  <table class="bc-table">
    <tr><td class="bc-lbl">Nomor SKS</td><td>:</td><td>${nomorSKS}</td></tr>
    <tr><td class="bc-lbl">Document Hash (SHA-256)</td><td>:</td><td class="mono">${escapeHtml(hashBlockchain)}</td></tr>
    <tr><td class="bc-lbl">Tipe Pasien</td><td>:</td><td>Mahasiswa</td></tr>
    <tr><td class="bc-lbl">Diverifikasi oleh</td><td>:</td><td>${escapeHtml(rm.nama_verifikator || "-")}</td></tr>
    <tr><td class="bc-lbl">Waktu Verifikasi</td><td>:</td><td>${rm.verified_at ? new Date(rm.verified_at).toLocaleString("id-ID") : "-"}</td></tr>
  </table>
  </div>
</div>

<div class="footer">Dokumen diterbitkan oleh Klinik Universitas Diponegoro — DipoVerify • ${nomorSKS}</div>
<script>window.onload=function(){window.print();}<\/script>
</body>
</html>`;
}

function openPrint(html: string) {
  const w = window.open("", "_blank", "width=900,height=700");
  if (!w) {
    alert("Pop-up diblokir. Izinkan pop-up untuk mencetak.");
    return;
  }
  w.document.write(html);
  w.document.close();
}

export default function UnduhSuratSection() {
  const [data, setData] = useState<RekamMedisItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [printingId, setPrintingId] = useState<string | null>(null);

  const fetchAll = async () => {
    setLoading(true);
    setError("");

    try {
      const headers = { Authorization: `Bearer ${getToken()}` };

      const [resRekamMedis, resSurat, resMahasiswa] = await Promise.all([
        fetch(`${BACKEND_URL}/api/web/rekam-medis`, { headers, cache: "no-store" }),
        fetch(`${BACKEND_URL}/api/web/surat-sakit`, { headers, cache: "no-store" }),
        fetch(`${BACKEND_URL}/api/web/mahasiswa`, { headers, cache: "no-store" }),
      ]);

      const dataRekamMedis = await resRekamMedis.json().catch(() => null);
      const dataSurat = await resSurat.json().catch(() => null);
      const dataMahasiswa = await resMahasiswa.json().catch(() => null);

      const rekamMedisList: RekamMedisItem[] = Array.isArray(dataRekamMedis?.data)
        ? dataRekamMedis.data
        : [];

      const suratList: SuratInfo[] = Array.isArray(dataSurat?.data)
        ? dataSurat.data
        : [];

      const mahasiswaList: MahasiswaProfileItem[] = Array.isArray(dataMahasiswa?.data)
        ? dataMahasiswa.data
        : [];

      const suratMap: Record<string, SuratInfo> = {};
      for (const surat of suratList) {
        if (surat.rekam_medis_id && surat.status === "terverifikasi") {
          suratMap[surat.rekam_medis_id] = surat;
        }
      }

      const mahasiswaByUserId: Record<number, MahasiswaProfileItem> = {};
      for (const mhs of mahasiswaList) {
        if (typeof mhs.user_id === "number") {
          mahasiswaByUserId[mhs.user_id] = mhs;
        }
      }

      const finalRows: RekamMedisItem[] = rekamMedisList
        .filter((rm) => !!suratMap[rm.id])
        .map((rm) => {
          const mhsProfile =
            typeof rm.user_id === "number" ? mahasiswaByUserId[rm.user_id] : undefined;
          const surat = suratMap[rm.id];

          return {
            ...rm,
            nama: rm.nama || mhsProfile?.nama || mhsProfile?.name || "-",
            nim: rm.nim || mhsProfile?.nim || "-",
            alamat:
              rm.alamat ||
              rm.alamat_domisili ||
              mhsProfile?.alamat ||
              mhsProfile?.alamat_domisili ||
              "-",
            alamat_domisili:
              rm.alamat_domisili ||
              mhsProfile?.alamat_domisili ||
              mhsProfile?.alamat ||
              rm.alamat ||
              "-",
            fakultas: rm.fakultas || mhsProfile?.fakultas || "-",
            jurusan: rm.jurusan || mhsProfile?.jurusan || "-",
            surat_id: surat.id,
            surat_status: "terverifikasi",
            hash_blockchain: surat.hash_blockchain,
            verified_at: surat.verified_at,
            nama_verifikator: surat.nama_verifikator,
            signature_verifikator: surat.signature_verifikator,
            tanggal_mulai: surat.tanggal_mulai,
            tanggal_selesai: surat.tanggal_selesai,
          };
        });

      setData(finalRows);
    } catch (err) {
      console.error("UnduhSuratSection fetchAll error:", err);
      setError("Gagal memuat data surat sakit.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  useSocket({
    "rekam_medis:baru": () => {
      console.log("[UnduhSuratSection] rekam_medis:baru");
      fetchAll();
    },
    "surat_sakit:baru": () => {
      console.log("[UnduhSuratSection] surat_sakit:baru");
      fetchAll();
    },
    "surat_sakit:update": () => {
      console.log("[UnduhSuratSection] surat_sakit:update");
      fetchAll();
    },
  });

  const filteredData = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return data;

    return data.filter((item) => {
      const nama = (item.nama || "").toLowerCase();
      const nim = (item.nim || "").toLowerCase();
      const fakultas = (item.fakultas || "").toLowerCase();
      const jurusan = (item.jurusan || "").toLowerCase();

      return (
        nama.includes(keyword) ||
        nim.includes(keyword) ||
        fakultas.includes(keyword) ||
        jurusan.includes(keyword)
      );
    });
  }, [data, search]);

  const handlePrint = async (item: RekamMedisItem) => {
    if (!item.surat_id) {
      alert("ID surat tidak tersedia.");
      return;
    }

    setPrintingId(item.surat_id);
    try {
      const qrcode = await fetchQRCode(item.surat_id);
      openPrint(buildPrintHTML(item, qrcode));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Gagal menyiapkan PDF.");
    } finally {
      setPrintingId(null);
    }
  };

  return (
    <div>
      <div
        style={{
          background: "linear-gradient(135deg, #eff6ff 0%, #f8fbff 100%)",
          border: "1px solid #dbeafe",
          borderRadius: 16,
          padding: "22px 24px",
          marginBottom: 22,
        }}
      >
        <h2 style={{ fontWeight: 700, fontSize: 22, margin: "0 0 4px", color: "#111827" }}>
          Unduh Surat Sakit
        </h2>
        <p style={{ color: "#6b7280", fontSize: 13, margin: 0 }}>
          Menampilkan surat sakit mahasiswa yang sudah terverifikasi dan siap dicetak.
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 14,
          marginBottom: 20,
        }}
      >
        <div
          style={{
            backgroundColor: "#ffffff",
            border: "1px solid #e5e7eb",
            borderRadius: 14,
            padding: "18px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div style={{ fontSize: 13, color: "#6b7280", marginBottom: 6 }}>
              Total Surat Terverifikasi
            </div>
            <div style={{ fontSize: 30, fontWeight: 700, color: "#111827" }}>
              {data.length}
            </div>
          </div>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              backgroundColor: "#ecfdf5",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <FileText size={24} color="#059669" />
          </div>
        </div>

        <div
          style={{
            backgroundColor: "#ffffff",
            border: "1px solid #e5e7eb",
            borderRadius: 14,
            padding: "18px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div style={{ fontSize: 13, color: "#6b7280", marginBottom: 6 }}>
              Total Mahasiswa Terdata
            </div>
            <div style={{ fontSize: 30, fontWeight: 700, color: "#111827" }}>
              {filteredData.length}
            </div>
          </div>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              backgroundColor: "#eff6ff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <GraduationCap size={24} color="#2563eb" />
          </div>
        </div>
      </div>

      <div
        style={{
          backgroundColor: "#fff",
          border: "1px solid #e5e7eb",
          borderRadius: 14,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            padding: "16px 18px",
            borderBottom: "1px solid #f3f4f6",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "8px 14px",
              borderRadius: 999,
              backgroundColor: "#eff6ff",
              color: "#1d4ed8",
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            Mahasiswa
            <span
              style={{
                backgroundColor: "#bfdbfe",
                borderRadius: 999,
                padding: "2px 8px",
                fontSize: 11,
                fontWeight: 700,
              }}
            >
              {filteredData.length}
            </span>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <div style={{ position: "relative" }}>
              <Search
                size={14}
                style={{
                  position: "absolute",
                  left: 10,
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "#888",
                }}
              />
              <input
                placeholder="Cari nama / NIM / fakultas..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{
                  padding: "9px 14px 9px 32px",
                  border: "1px solid #d1d5db",
                  borderRadius: 10,
                  fontSize: 13,
                  outline: "none",
                  width: 260,
                }}
              />
            </div>

            <button
              onClick={fetchAll}
              style={{
                padding: "9px 14px",
                border: "1px solid #d1d5db",
                borderRadius: 10,
                backgroundColor: "#fff",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 6,
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              <RefreshCw size={14} /> Refresh
            </button>
          </div>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr
                style={{
                  borderBottom: "1px solid #e5e7eb",
                  backgroundColor: "#fafafa",
                }}
              >
                {[
                  "Mahasiswa",
                  "Fakultas / Jurusan",
                  "Tanggal Periksa",
                  "Diagnosa",
                  "Dokter",
                  "Periode Istirahat",
                  "Hash Blockchain",
                  "Status",
                  "Aksi",
                ].map((h) => (
                  <th
                    key={h}
                    style={{
                      textAlign: "left",
                      padding: "13px 16px",
                      color: "#374151",
                      fontWeight: 700,
                      fontSize: 12,
                      whiteSpace: "nowrap",
                      textTransform: "uppercase",
                      letterSpacing: "0.3px",
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={9}
                    style={{
                      textAlign: "center",
                      padding: "44px",
                      color: "#9ca3af",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 8,
                      }}
                    >
                      <Loader2 size={18} style={{ animation: "spin 1s linear infinite" }} />
                      Memuat data surat sakit...
                    </div>
                    <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td
                    colSpan={9}
                    style={{
                      textAlign: "center",
                      padding: "32px",
                      color: "#ef4444",
                    }}
                  >
                    {error}
                  </td>
                </tr>
              ) : filteredData.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    style={{
                      textAlign: "center",
                      padding: "40px",
                      color: "#9ca3af",
                    }}
                  >
                    Tidak ada surat sakit mahasiswa yang terverifikasi
                  </td>
                </tr>
              ) : (
                filteredData.map((item) => (
                  <tr
                    key={item.id}
                    style={{ borderBottom: "1px solid #f3f4f6" }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = "#fcfcfd";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = "transparent";
                    }}
                  >
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ fontWeight: 700, color: "#111827", marginBottom: 4 }}>
                        {item.nama || "-"}
                      </div>
                      <div style={{ fontSize: 12, color: "#6b7280" }}>
                        NIM: {item.nim || "-"}
                      </div>
                      <div style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}>
                        {item.alamat_domisili || item.alamat || "-"}
                      </div>
                    </td>

                    <td style={{ padding: "14px 16px", color: "#4b5563" }}>
                      {item.fakultas && item.jurusan
                        ? `${item.fakultas} / ${item.jurusan}`
                        : item.fakultas || item.jurusan || "-"}
                    </td>

                    <td
                      style={{
                        padding: "14px 16px",
                        color: "#4b5563",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {formatTgl(item.tanggal)}
                    </td>

                    <td
                      style={{
                        padding: "14px 16px",
                        color: "#4b5563",
                        maxWidth: 180,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                      title={item.diagnosa || "-"}
                    >
                      {item.diagnosa || "-"}
                    </td>

                    <td style={{ padding: "14px 16px", color: "#4b5563" }}>
                      {item.nama_dokter || "-"}
                    </td>

                    <td
                      style={{
                        padding: "14px 16px",
                        color: "#4b5563",
                        whiteSpace: "nowrap",
                        fontSize: 12,
                      }}
                    >
                      {formatTgl(item.tanggal_mulai)} – {formatTgl(item.tanggal_selesai)}
                    </td>

                    <td
                      style={{
                        padding: "14px 16px",
                        color: "#6b7280",
                        fontSize: 11,
                        fontFamily: "monospace",
                        maxWidth: 150,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                      title={item.hash_blockchain ?? ""}
                    >
                      {item.hash_blockchain ? `${item.hash_blockchain.slice(0, 14)}…` : "-"}
                    </td>

                    <td style={{ padding: "14px 16px" }}>
                      <span
                        style={{
                          backgroundColor: "#d1fae5",
                          color: "#065f46",
                          borderRadius: 999,
                          padding: "4px 12px",
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        ✓ Terverifikasi
                      </span>
                    </td>

                    <td style={{ padding: "14px 16px" }}>
                      <button
                        onClick={() => handlePrint(item)}
                        disabled={printingId === item.surat_id}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          backgroundColor: "#ecfdf5",
                          color: "#065f46",
                          border: "1px solid #bbf7d0",
                          borderRadius: 8,
                          padding: "7px 12px",
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: "pointer",
                          whiteSpace: "nowrap",
                        }}
                      >
                        <Eye size={13} /> {printingId === item.surat_id ? "Menyiapkan..." : "Lihat PDF"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
