"use client";

import { useState, useEffect } from "react";
import { Eye, X, Users, RefreshCw } from "lucide-react";

const TEAL = "#4db6ac";
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function getToken(): string {
  if (typeof document === "undefined") return "";
  return (
    document.cookie
      .split("; ")
      .find((r) => r.startsWith("token="))
      ?.split("=")[1] || ""
  );
}

// ── TYPES ────────────────────────────────────────────────────────────────────
interface MahasiswaRow {
  // dari tabel users
  id: number;
  nama: string;
  username: string;
  email: string;
  phone: string;
  role: string;
  is_verified: number;
  created_at: string;
  // dari tabel mahasiswa_profiles
  nim: string;
  fakultas: string;
  jurusan: string;
  angkatan: string;
  semester: string;
  alamat: string;
  riwayat: string;
  status_aktif: number | null;
}

// ── HELPERS ──────────────────────────────────────────────────────────────────
function getInisial(nama: string): string {
  const parts = nama.trim().split(" ");
  return parts.length >= 2
    ? (parts[0][0] + parts[1][0]).toUpperCase()
    : nama.substring(0, 2).toUpperCase();
}

const AVATAR_COLORS = ["#7a9e6b", "#4db6ac", "#5b8dd9", "#e07b5a", "#9b6db5"];
function avatarColor(id: number) {
  return AVATAR_COLORS[id % AVATAR_COLORS.length];
}

// ── STYLES ───────────────────────────────────────────────────────────────────
const overlayStyle: React.CSSProperties = {
  position: "fixed",
  inset: 0,
  backgroundColor: "rgba(0,0,0,0.35)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 9999,
};
const modalBoxStyle: React.CSSProperties = {
  backgroundColor: "#fff",
  borderRadius: 12,
  boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
  position: "relative",
};

// ── STATUS BADGE ─────────────────────────────────────────────────────────────
function StatusBadge({ aktif }: { aktif: number | null }) {
  if (aktif === null || aktif === undefined) {
    return (
      <span
        style={{
          backgroundColor: "#e0e0e0",
          color: "#666",
          borderRadius: 999,
          padding: "4px 14px",
          fontSize: 12,
          fontWeight: 600,
        }}
      >
        -
      </span>
    );
  }
  return (
    <span
      style={{
        backgroundColor: aktif === 1 ? TEAL : "#f87171",
        color: "#fff",
        borderRadius: 999,
        padding: "4px 14px",
        fontSize: 12,
        fontWeight: 600,
      }}
    >
      {aktif === 1 ? "Aktif" : "Tidak Aktif"}
    </span>
  );
}

// ── DETAIL MODAL ─────────────────────────────────────────────────────────────
function ModalDetail({
  mhs,
  onClose,
}: {
  mhs: MahasiswaRow;
  onClose: () => void;
}) {
  const fields: { label: string; value: string }[] = [
    { label: "Nama Lengkap",             value: mhs.nama || "-" },
    { label: "Username",                 value: mhs.username || "-" },
    { label: "NIM",                      value: mhs.nim || "-" },
    { label: "Email",                    value: mhs.email || "-" },
    { label: "Nomor Telepon",            value: mhs.phone || "-" },
    {
      label: "Fakultas / Jurusan",
      value:
        mhs.fakultas && mhs.jurusan
          ? `${mhs.fakultas} / ${mhs.jurusan}`
          : mhs.fakultas || mhs.jurusan || "-",
    },
    { label: "Angkatan",                 value: mhs.angkatan || "-" },
    { label: "Semester",                 value: mhs.semester || "-" },
    { label: "Alamat Domisili",          value: mhs.alamat || "-" },
    { label: "Riwayat Berobat Terakhir", value: mhs.riwayat || "-" },
    {
      label: "Terdaftar Sejak",
      value: mhs.created_at
        ? new Date(mhs.created_at).toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })
        : "-",
    },
    {
      label: "Verifikasi Email",
      value: mhs.is_verified === 1 ? "✓ Terverifikasi" : "✗ Belum Terverifikasi",
    },
  ];

  return (
    <div style={overlayStyle}>
      <div
        style={{
          ...modalBoxStyle,
          width: 580,
          maxHeight: "90vh",
          overflowY: "auto",
          padding: "28px 32px",
        }}
      >
        <button
          onClick={onClose}
          style={{
            position: "absolute",
            top: 14,
            right: 14,
            background: "none",
            border: "none",
            cursor: "pointer",
            color: "#666",
          }}
        >
          <X size={18} />
        </button>

        {/* Avatar + nama */}
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 24 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: "50%",
              backgroundColor: avatarColor(mhs.id),
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#fff",
              fontWeight: 700,
              fontSize: 22,
              flexShrink: 0,
            }}
          >
            {getInisial(mhs.nama)}
          </div>
          <div>
            <h3 style={{ fontWeight: 700, fontSize: 18, margin: "0 0 6px", color: "#111" }}>
              {mhs.nama}
            </h3>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <span
                style={{
                  backgroundColor: "#e8f5f3",
                  color: TEAL,
                  borderRadius: 999,
                  padding: "2px 10px",
                  fontSize: 11,
                  fontWeight: 600,
                }}
              >
                ID: {mhs.id}
              </span>
              <StatusBadge aktif={mhs.status_aktif} />
            </div>
          </div>
        </div>

        {/* Fields grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "16px 24px",
            border: "1px solid #e8f5f3",
            borderRadius: 10,
            padding: "20px",
            backgroundColor: "#fafefe",
          }}
        >
          {fields.map(({ label, value }) => (
            <div key={label}>
              <div
                style={{
                  fontSize: 11,
                  color: "#888",
                  fontWeight: 600,
                  marginBottom: 3,
                  textTransform: "uppercase",
                  letterSpacing: "0.4px",
                }}
              >
                {label}
              </div>
              <div style={{ fontSize: 13, color: "#222", fontWeight: 500 }}>{value}</div>
            </div>
          ))}
        </div>

        <button
          onClick={onClose}
          style={{
            marginTop: 20,
            backgroundColor: TEAL,
            color: "#fff",
            border: "none",
            borderRadius: 8,
            padding: "9px 24px",
            fontWeight: 600,
            fontSize: 14,
            cursor: "pointer",
          }}
        >
          Tutup
        </button>
      </div>
    </div>
  );
}

// ── MAIN COMPONENT ────────────────────────────────────────────────────────────
export default function DataMahasiswaSection() {
  const [list, setList]       = useState<MahasiswaRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState("");
  const [search, setSearch]   = useState("");
  const [detail, setDetail]   = useState<MahasiswaRow | null>(null);

  const fetchData = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/api/web/mahasiswa`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setList(data.data ?? []);
      } else {
        setError(data.message || "Gagal memuat data mahasiswa");
      }
    } catch {
      setError("Tidak dapat terhubung ke server");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filtered = list.filter(
    (m) =>
      m.nama?.toLowerCase().includes(search.toLowerCase()) ||
      m.nim?.includes(search) ||
      m.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: 24,
        }}
      >
        <div>
          <h2 style={{ fontWeight: 700, fontSize: 22, margin: "0 0 4px", color: "#111" }}>
            Data Mahasiswa
          </h2>
          <p style={{ color: "#888", fontSize: 13, margin: 0 }}>
            Menampilkan seluruh mahasiswa yang terdaftar di sistem.
          </p>
        </div>
        <button
          onClick={fetchData}
          style={{
            backgroundColor: "#fff",
            color: "#555",
            border: "1px solid #d0d0d0",
            borderRadius: 8,
            padding: "8px 16px",
            fontWeight: 600,
            fontSize: 13,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      {/* Error */}
      {error && (
        <div
          style={{
            backgroundColor: "#fef2f2",
            border: "1px solid #fecaca",
            borderRadius: 8,
            padding: "10px 16px",
            marginBottom: 16,
            fontSize: 13,
            color: "#dc2626",
          }}
        >
          {error}
        </div>
      )}

      {/* Stats card */}
      <div
        style={{
          backgroundColor: "#fff",
          border: "1px solid #e0e0e0",
          borderRadius: 12,
          padding: "18px 24px",
          display: "inline-flex",
          alignItems: "center",
          gap: 20,
          marginBottom: 24,
        }}
      >
        <div>
          <div style={{ fontSize: 13, color: "#555", marginBottom: 6 }}>Total Mahasiswa</div>
          <div style={{ fontWeight: 700, fontSize: 28, color: "#111" }}>{list.length}</div>
        </div>
        <Users size={32} color="#333" />
      </div>

      {/* Table */}
      <div
        style={{
          backgroundColor: "#fff",
          border: "1px solid #e0e0e0",
          borderRadius: 12,
          overflow: "hidden",
        }}
      >
        {/* Search bar */}
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #f0f0f0" }}>
          <input
            placeholder="Cari nama, NIM, atau email mahasiswa..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              padding: "8px 14px",
              border: "1px solid #d0d0d0",
              borderRadius: 8,
              fontSize: 13,
              outline: "none",
              width: 300,
            }}
          />
        </div>

        {/* Loading */}
        {loading ? (
          <div style={{ textAlign: "center", padding: "48px", color: "#aaa", fontSize: 14 }}>
            Memuat data mahasiswa...
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: "2px solid #e0e0e0", backgroundColor: "#fafafa" }}>
                  {[
                    "ID",
                    "Nama Lengkap",
                    "NIM",
                    "Email",
                    "No. Telepon",
                    "Fakultas / Jurusan",
                    "Angkatan",
                    "Status",
                    "Detail",
                  ].map((h) => (
                    <th
                      key={h}
                      style={{
                        textAlign: "left",
                        padding: "12px 16px",
                        color: "#333",
                        fontWeight: 600,
                        fontSize: 13,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      style={{ textAlign: "center", padding: "40px", color: "#aaa" }}
                    >
                      Tidak ada data mahasiswa
                    </td>
                  </tr>
                ) : (
                  filtered.map((m) => (
                    <tr
                      key={m.id}
                      style={{ borderBottom: "1px solid #f0f0f0" }}
                      onMouseEnter={(e) =>
                        ((e.currentTarget as HTMLTableRowElement).style.backgroundColor =
                          "#fafffe")
                      }
                      onMouseLeave={(e) =>
                        ((e.currentTarget as HTMLTableRowElement).style.backgroundColor =
                          "transparent")
                      }
                    >
                      <td style={{ padding: "12px 16px", color: "#888", fontSize: 12 }}>
                        #{m.id}
                      </td>

                      {/* Nama + avatar */}
                      <td style={{ padding: "12px 16px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <div
                            style={{
                              width: 32,
                              height: 32,
                              borderRadius: "50%",
                              backgroundColor: avatarColor(m.id),
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              color: "#fff",
                              fontWeight: 700,
                              fontSize: 12,
                              flexShrink: 0,
                            }}
                          >
                            {getInisial(m.nama)}
                          </div>
                          <span style={{ fontWeight: 500, color: "#111" }}>{m.nama}</span>
                        </div>
                      </td>

                      <td style={{ padding: "12px 16px", color: "#555" }}>{m.nim || "-"}</td>
                      <td style={{ padding: "12px 16px", color: "#555" }}>{m.email || "-"}</td>
                      <td style={{ padding: "12px 16px", color: "#555" }}>{m.phone || "-"}</td>
                      <td style={{ padding: "12px 16px", color: "#555" }}>
                        {m.fakultas && m.jurusan
                          ? `${m.fakultas} / ${m.jurusan}`
                          : m.fakultas || m.jurusan || "-"}
                      </td>
                      <td style={{ padding: "12px 16px", color: "#555" }}>
                        {m.angkatan || "-"}
                      </td>
                      <td style={{ padding: "12px 16px" }}>
                        <StatusBadge aktif={m.status_aktif} />
                      </td>

                      {/* Aksi — hanya lihat */}
                      <td style={{ padding: "12px 16px" }}>
                        <button
                          onClick={() => setDetail(m)}
                          title="Lihat Detail"
                          style={{
                            background: "#e8f5f3",
                            border: "none",
                            cursor: "pointer",
                            color: TEAL,
                            padding: "6px 10px",
                            borderRadius: 6,
                            display: "flex",
                            alignItems: "center",
                            gap: 4,
                            fontSize: 12,
                            fontWeight: 600,
                          }}
                        >
                          <Eye size={14} /> Lihat
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {detail && <ModalDetail mhs={detail} onClose={() => setDetail(null)} />}
    </div>
  );
}