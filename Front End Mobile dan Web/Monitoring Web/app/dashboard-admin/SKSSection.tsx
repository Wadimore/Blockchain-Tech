"use client";

import { useState, useEffect } from "react";
import { Users, FileText, UserRound, RefreshCw } from "lucide-react";

const TEAL   = "#4db6ac";
const BLUE   = "#3b82f6";
const ORANGE = "#f97316";
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function getToken(): string {
  if (typeof document === "undefined") return "";
  return document.cookie.split("; ").find((r) => r.startsWith("token="))?.split("=")[1] || "";
}

// ── TYPES ─────────────────────────────────────────────────────────────────────
interface SuratSakitItem {
  id: string;
  user_id?: number;
  tanggal_mulai: string;
  tanggal_selesai: string;
  status: "pending" | "terverifikasi" | "ditolak";
  created_at: string;
  nama_pasien: string;
  nim?: string;
}

interface RekamMedisItem {
  id: string;
  tanggal: string;
  tipe: "mahasiswa" | "umum";
}

interface StatsData {
  totalSuratSakit: number;
  totalMahasiswa: number;
  totalNonMahasiswa: number;
}

interface ChartData {
  bulan: string;
  suratSakit: number;
  dataMahasiswa: number;
  dataNonMahasiswa: number;
}

// ── CHART ─────────────────────────────────────────────────────────────────────
const chartHeight = 280;
const chartWidth  = 700;
const pLeft = 40, pRight = 20, pTop = 10, pBottom = 30;

function getX(i: number, total: number) {
  return pLeft + (i / Math.max(total - 1, 1)) * (chartWidth - pLeft - pRight);
}
function getY(value: number, maxVal: number) {
  if (maxVal === 0) return pTop + chartHeight;
  return pTop + chartHeight - (value / maxVal) * chartHeight;
}

function LineChartSVG({ data }: { data: ChartData[] }) {
  const maxVal = Math.max(
    ...data.map((d) => Math.max(d.suratSakit, d.dataMahasiswa, d.dataNonMahasiswa)),
    10
  );
  const total = data.length;
  const suratPoints = data.map((d, i) => `${getX(i, total)},${getY(d.suratSakit, maxVal)}`).join(" ");
  const mhsPoints   = data.map((d, i) => `${getX(i, total)},${getY(d.dataMahasiswa, maxVal)}`).join(" ");
  const umumPoints  = data.map((d, i) => `${getX(i, total)},${getY(d.dataNonMahasiswa, maxVal)}`).join(" ");
  const step   = maxVal <= 10 ? 2 : maxVal <= 50 ? 10 : 20;
  const yTicks = Array.from({ length: Math.floor(maxVal / step) + 1 }, (_, i) => i * step);

  return (
    <svg viewBox={`0 0 ${chartWidth} ${chartHeight + pTop + pBottom}`} style={{ width: "100%", height: "auto" }}>
      {yTicks.map((tick) => (
        <g key={tick}>
          <line x1={pLeft} y1={getY(tick, maxVal)} x2={chartWidth - pRight} y2={getY(tick, maxVal)} stroke="#e0e0e0" strokeWidth={1} />
          <text x={pLeft - 6} y={getY(tick, maxVal) + 4} textAnchor="end" fontSize={10} fill="#888">{tick}</text>
        </g>
      ))}
      {data.map((d, i) => (
        <text key={d.bulan} x={getX(i, total)} y={chartHeight + pTop + pBottom - 4} textAnchor="middle" fontSize={10} fill="#888">
          {d.bulan.substring(0, 3)}
        </text>
      ))}
      <polyline points={suratPoints} fill="none" stroke={TEAL} strokeWidth={2.5} />
      {data.map((d, i) => <circle key={`s-${i}`} cx={getX(i, total)} cy={getY(d.suratSakit, maxVal)} r={4} fill={TEAL} />)}
      <polyline points={mhsPoints} fill="none" stroke={BLUE} strokeWidth={2.5} />
      {data.map((d, i) => <circle key={`m-${i}`} cx={getX(i, total)} cy={getY(d.dataMahasiswa, maxVal)} r={4} fill={BLUE} />)}
      <polyline points={umumPoints} fill="none" stroke={ORANGE} strokeWidth={2.5} />
      {data.map((d, i) => <circle key={`u-${i}`} cx={getX(i, total)} cy={getY(d.dataNonMahasiswa, maxVal)} r={4} fill={ORANGE} />)}
    </svg>
  );
}

// ── MAIN COMPONENT ────────────────────────────────────────────────────────────
export default function SKSSection() {
  const [suratList,    setSuratList]    = useState<SuratSakitItem[]>([]);
  const [rekamMhsList, setRekamMhsList] = useState<RekamMedisItem[]>([]);
  const [rekamUmumList,setRekamUmumList]= useState<RekamMedisItem[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [showFilter,   setShowFilter]   = useState(false);
  const [filterStats,  setFilterStats]  = useState("Semua");

  const today     = new Date();
  const thisMonth = today.getMonth();
  const thisYear  = today.getFullYear();
  const todayStr  = today.toLocaleDateString("id-ID");

  const fetchAll = async () => {
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${getToken()}` };
      const [resSurat, resMhs, resUmum] = await Promise.all([
        fetch(`${API_URL}/api/web/surat-sakit`,      { headers }),
        fetch(`${API_URL}/api/web/rekam-medis`,      { headers }),
        fetch(`${API_URL}/api/web/rekam-medis-umum`, { headers }),
      ]);
      const [dataSurat, dataMhs, dataUmum] = await Promise.all([
        resSurat.json(), resMhs.json(), resUmum.json(),
      ]);
      setSuratList(dataSurat.data ?? []);
      setRekamMhsList((dataMhs.data ?? []).map((r: RekamMedisItem) => ({ ...r, tipe: "mahasiswa" as const })));
      setRekamUmumList((dataUmum.data ?? []).map((r: RekamMedisItem) => ({ ...r, tipe: "umum" as const })));
    } catch (err) {
      console.error("SKSSection fetchAll error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  // ── Filter helper ──────────────────────────────────────────────────────────
  const isInFilter = (tanggal: string): boolean => {
    if (filterStats === "Semua") return true;
    const date = new Date(tanggal);
    if (isNaN(date.getTime())) return false;
    if (filterStats === "Hari Ini")  return date.toLocaleDateString("id-ID") === todayStr;
    if (filterStats === "Bulan Ini") return date.getMonth() === thisMonth && date.getFullYear() === thisYear;
    return true;
  };

  // ── Stats ──────────────────────────────────────────────────────────────────
  // Total surat sakit = surat yang sudah terverifikasi sesuai filter tanggal
  const totalSuratSakit = suratList.filter((s) =>
    s.status === "terverifikasi" && isInFilter(s.tanggal_mulai)
  ).length;

  // Total mahasiswa unik yang punya rekam medis sesuai filter
  const mhsUserIds = new Set(
    rekamMhsList
      .filter((r) => isInFilter(r.tanggal))
      .map((r) => r.id)
  );
  const totalMahasiswa = filterStats === "Semua"
    ? new Set(rekamMhsList.map((r) => r.id)).size
    : mhsUserIds.size;

  // Total non mahasiswa unik
  const totalNonMahasiswa = filterStats === "Semua"
    ? new Set(rekamUmumList.map((r) => r.id)).size
    : new Set(rekamUmumList.filter((r) => isInFilter(r.tanggal)).map((r) => r.id)).size;

  // ── Chart data per bulan ───────────────────────────────────────────────────
  const namaBulan = [
    "Januari","Februari","Maret","April","Mei","Juni",
    "Juli","Agustus","September","Oktober","November","Desember",
  ];

  const chartData: ChartData[] = namaBulan.map((bulan, idx) => {
    const inMonth = (tanggal: string) => {
      const d = new Date(tanggal);
      return !isNaN(d.getTime()) && d.getMonth() === idx && d.getFullYear() === thisYear;
    };

    const suratBulan = suratList.filter((s) => s.status === "terverifikasi" && inMonth(s.tanggal_mulai)).length;
    const mhsBulan   = new Set(rekamMhsList.filter((r) => inMonth(r.tanggal)).map((r) => r.id)).size;
    const umumBulan  = new Set(rekamUmumList.filter((r) => inMonth(r.tanggal)).map((r) => r.id)).size;

    return { bulan, suratSakit: suratBulan, dataMahasiswa: mhsBulan, dataNonMahasiswa: umumBulan };
  });

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: "60px", color: "#aaa", fontSize: 14 }}>
        Memuat data statistik...
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 }}>
        <div>
          <h2 style={{ fontWeight: 700, fontSize: 22, margin: "0 0 4px", color: "#111" }}>
            Statistik Surat Keterangan Sakit (SKS)
          </h2>
          <p style={{ color: "#888", fontSize: 13, marginBottom: 24 }}>
            Menampilkan statistik surat sakit dari database.
          </p>
        </div>
        <button onClick={fetchAll}
          style={{ padding: "8px 14px", border: "1px solid #d0d0d0", borderRadius: 8, backgroundColor: "#fff", cursor: "pointer", fontSize: 13, display: "flex", alignItems: "center", gap: 6 }}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Cards */}
      <div style={{ display: "flex", gap: 16, marginBottom: 24, flexWrap: "wrap" }}>
        {[
          { label: "Total Surat Sakit (Terverifikasi)", value: totalSuratSakit,    bg: TEAL,   icon: <FileText size={36} color="rgba(255,255,255,0.8)" /> },
          { label: "Total Rekam Medis Mahasiswa",       value: totalMahasiswa,     bg: BLUE,   icon: <Users size={36} color="rgba(255,255,255,0.8)" /> },
          { label: "Total Rekam Medis Non Mahasiswa",   value: totalNonMahasiswa,  bg: ORANGE, icon: <UserRound size={36} color="rgba(255,255,255,0.8)" /> },
        ].map(({ label, value, bg, icon }) => (
          <div key={label} style={{ backgroundColor: bg, borderRadius: 12, padding: "20px 28px", minWidth: 200, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 24 }}>
            <div>
              <div style={{ fontSize: 12, color: "rgba(255,255,255,0.85)", marginBottom: 8 }}>{label}</div>
              <div style={{ fontWeight: 700, fontSize: 32, color: "#fff" }}>{value}</div>
            </div>
            {icon}
          </div>
        ))}
      </div>

      {/* Filter */}
      <div style={{ position: "relative", display: "inline-block", marginBottom: 24 }}>
        <button onClick={() => setShowFilter(!showFilter)}
          style={{ padding: "8px 12px", border: "1px solid #d0d0d0", borderRadius: 8, backgroundColor: "#fff", cursor: "pointer", display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="4" y1="6" x2="20" y2="6"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="11" y1="18" x2="13" y2="18"/>
          </svg>
          {filterStats}
        </button>
        {showFilter && (
          <div style={{ position: "absolute", top: "110%", left: 0, backgroundColor: "#fff", border: "1px solid #e0e0e0", borderRadius: 8, boxShadow: "0 4px 12px rgba(0,0,0,0.1)", zIndex: 100, minWidth: 140, overflow: "hidden" }}>
            {["Hari Ini", "Bulan Ini", "Semua"].map((f, i) => (
              <div key={f} onClick={() => { setFilterStats(f); setShowFilter(false); }}
                style={{ padding: "11px 16px", fontSize: 13, cursor: "pointer", backgroundColor: filterStats === f ? TEAL : "#fff", color: filterStats === f ? "#fff" : "#333", fontWeight: filterStats === f ? 600 : 400, borderBottom: i < 2 ? "1px solid #f0f0f0" : "none" }}
                onMouseEnter={(e) => { if (filterStats !== f) e.currentTarget.style.backgroundColor = "#f5f5f5"; }}
                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = filterStats === f ? TEAL : "#fff"; }}>
                {f}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Chart */}
      <div style={{ backgroundColor: "#fff", border: "1px solid #e0e0e0", borderRadius: 12, padding: "24px 16px" }}>
        <LineChartSVG data={chartData} />
        <div style={{ display: "flex", gap: 24, justifyContent: "center", marginTop: 16, flexWrap: "wrap" }}>
          {[
            { label: "Total Surat Sakit",    color: TEAL },
            { label: "Total Data Mahasiswa", color: BLUE },
            { label: "Total Non Mahasiswa",  color: ORANGE },
          ].map(({ label, color }) => (
            <div key={label} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#555" }}>
              <div style={{ width: 24, height: 3, backgroundColor: color, borderRadius: 2 }} />
              {label}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}