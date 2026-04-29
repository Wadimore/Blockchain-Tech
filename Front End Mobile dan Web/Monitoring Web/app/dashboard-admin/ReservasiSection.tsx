"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Eye,
  X,
  Check,
  Trash2,
  GraduationCap,
  UserRound,
  RefreshCw,
} from "lucide-react";

const TEAL = "#4db6ac";
const BLUE = "#3b82f6";
const ORANGE = "#f97316";
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface Reservasi {
  id: number | string;
  tipe: string;
  nama: string;
  nim: string;
  tanggalLahir: string;
  jenisKelamin: string;
  alamat: string;
  email: string;
  tanggalReservasi: string;
  waktuReservasi: string;
  keluhan: string;
  status: "Menunggu" | "Disetujui" | "Ditolak";
  created_at: string;
}

function getToken() {
  if (typeof document === "undefined") return "";
  return (
    document.cookie
      .split("; ")
      .find((r) => r.startsWith("token="))
      ?.split("=")[1] || ""
  );
}

function isMahasiswaType(tipe: string) {
  return tipe.toLowerCase() === "mahasiswa";
}

function normalizeStatus(status: string): "Menunggu" | "Disetujui" | "Ditolak" {
  if (status === "Disetujui") return "Disetujui";
  if (status === "Ditolak") return "Ditolak";
  return "Menunggu";
}

function formatDate(value?: string) {
  if (!value || value === "-") return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("id-ID");
}

function formatDateTime(value?: string) {
  if (!value || value === "-") return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("id-ID");
}

function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { bg: string; color: string }> = {
    Menunggu: { bg: "#f59e0b", color: "#fff" },
    Disetujui: { bg: TEAL, color: "#fff" },
    Ditolak: { bg: "#ef4444", color: "#fff" },
  };
  const c = config[status] ?? { bg: "#e0e0e0", color: "#666" };

  return (
    <span
      style={{
        backgroundColor: c.bg,
        color: c.color,
        borderRadius: 999,
        padding: "4px 14px",
        fontSize: 12,
        fontWeight: 600,
      }}
    >
      {status}
    </span>
  );
}

const overlayStyle: React.CSSProperties = {
  position: "fixed",
  inset: 0,
  backgroundColor: "rgba(0,0,0,0.35)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 9999,
};

function ModalDetail({
  reservasi,
  onClose,
  onSetujui,
  onTolak,
}: {
  reservasi: Reservasi;
  onClose: () => void;
  onSetujui: () => void;
  onTolak: () => void;
}) {
  const isMahasiswa = isMahasiswaType(reservasi.tipe);

  const rows = [
    { label: "Tipe Pasien", value: reservasi.tipe },
    { label: "Nama Lengkap", value: reservasi.nama },
    ...(isMahasiswa
      ? [
          { label: "NIM", value: reservasi.nim },
          { label: "Jenis Kelamin", value: reservasi.jenisKelamin },
        ]
      : []),
    { label: "Tanggal Lahir", value: reservasi.tanggalLahir },
    { label: "Alamat", value: reservasi.alamat },
    { label: "Email", value: reservasi.email },
    { label: "Tanggal Reservasi", value: reservasi.tanggalReservasi },
    { label: "Waktu Reservasi", value: reservasi.waktuReservasi },
    { label: "Keluhan", value: reservasi.keluhan },
    { label: "Dibuat", value: formatDateTime(reservasi.created_at) },
  ];

  return (
    <div style={overlayStyle}>
      <div
        style={{
          backgroundColor: "#fff",
          borderRadius: 12,
          padding: "28px 32px",
          width: 560,
          position: "relative",
          boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
          maxHeight: "90vh",
          overflowY: "auto",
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

        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 8,
              backgroundColor: isMahasiswa ? "#dbeafe" : "#fff7ed",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {isMahasiswa ? (
              <GraduationCap size={18} color={BLUE} />
            ) : (
              <UserRound size={18} color={ORANGE} />
            )}
          </div>
          <div>
            <h3 style={{ fontWeight: 700, fontSize: 16, margin: 0, color: "#111" }}>
              Detail Reservasi
            </h3>
            <span
              style={{
                fontSize: 11,
                color: isMahasiswa ? BLUE : ORANGE,
                fontWeight: 600,
              }}
            >
              {reservasi.tipe}
            </span>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "14px 24px",
            marginBottom: 24,
          }}
        >
          {rows.map(({ label, value }) => (
            <div key={label}>
              <div
                style={{
                  fontSize: 11,
                  color: "#888",
                  marginBottom: 3,
                  fontWeight: 600,
                }}
              >
                {label}
              </div>
              <div style={{ fontSize: 13, color: "#111", fontWeight: 500 }}>
                {value || "-"}
              </div>
            </div>
          ))}
        </div>

        {reservasi.status === "Menunggu" ? (
          <div style={{ display: "flex", gap: 10 }}>
            <button
              onClick={() => {
                onSetujui();
                onClose();
              }}
              style={{
                flex: 1,
                padding: "10px",
                backgroundColor: TEAL,
                color: "#fff",
                border: "none",
                borderRadius: 8,
                fontWeight: 600,
                fontSize: 13,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
              }}
            >
              <Check size={15} /> Setujui
            </button>
            <button
              onClick={() => {
                onTolak();
                onClose();
              }}
              style={{
                flex: 1,
                padding: "10px",
                backgroundColor: "#ef4444",
                color: "#fff",
                border: "none",
                borderRadius: 8,
                fontWeight: 600,
                fontSize: 13,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
              }}
            >
              <X size={15} /> Tolak
            </button>
          </div>
        ) : (
          <div
            style={{
              textAlign: "center",
              padding: "8px",
              backgroundColor: "#f5f5f5",
              borderRadius: 8,
              fontSize: 13,
              color: "#666",
            }}
          >
            Reservasi sudah <strong>{reservasi.status}</strong>
          </div>
        )}
      </div>
    </div>
  );
}

function ReservasiTable({
  data,
  loading,
  isMahasiswa,
  onDetail,
  onSetujui,
  onTolak,
  onHapus,
}: {
  data: Reservasi[];
  loading: boolean;
  isMahasiswa: boolean;
  onDetail: (r: Reservasi) => void;
  onSetujui: (id: Reservasi["id"]) => void;
  onTolak: (id: Reservasi["id"]) => void;
  onHapus: (id: Reservasi["id"]) => void;
}) {
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("Semua");
  const [showFilter, setShowFilter] = useState(false);

  const accentColor = isMahasiswa ? BLUE : ORANGE;
  const bgLight = isMahasiswa ? "#dbeafe" : "#fff7ed";

  const filtered = data.filter((r) => {
    const q = search.toLowerCase();
    const matchSearch = isMahasiswa
      ? r.nama.toLowerCase().includes(q) || (r.nim || "").toLowerCase().includes(q)
      : r.nama.toLowerCase().includes(q) || (r.email || "").toLowerCase().includes(q);

    const matchStatus = filterStatus === "Semua" || r.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const totalMenunggu = data.filter((r) => r.status === "Menunggu").length;
  const totalDisetujui = data.filter((r) => r.status === "Disetujui").length;
  const totalDitolak = data.filter((r) => r.status === "Ditolak").length;

  return (
    <div style={{ marginBottom: 40 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: 10,
            backgroundColor: bgLight,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {isMahasiswa ? (
            <GraduationCap size={20} color={accentColor} />
          ) : (
            <UserRound size={20} color={accentColor} />
          )}
        </div>
        <div>
          <h3 style={{ fontWeight: 700, fontSize: 16, margin: 0, color: "#111" }}>
            {isMahasiswa ? "Reservasi Mahasiswa" : "Reservasi Non Mahasiswa"}
          </h3>
          <p style={{ fontSize: 12, color: "#888", margin: 0 }}>
            {isMahasiswa
              ? "Data reservasi dari mahasiswa"
              : "Data reservasi dari pasien umum / luar kampus"}
          </p>
        </div>
        <div
          style={{
            marginLeft: "auto",
            backgroundColor: bgLight,
            color: accentColor,
            borderRadius: 8,
            padding: "4px 14px",
            fontWeight: 700,
            fontSize: 14,
          }}
        >
          {data.length} reservasi
        </div>
      </div>

      <div style={{ display: "flex", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
        {[
          { label: "Menunggu", value: totalMenunggu, bg: "#fef3c7", color: "#92400e" },
          { label: "Disetujui", value: totalDisetujui, bg: "#d1fae5", color: "#065f46" },
          { label: "Ditolak", value: totalDitolak, bg: "#fee2e2", color: "#991b1b" },
        ].map(({ label, value, bg, color }) => (
          <div
            key={label}
            style={{ backgroundColor: bg, borderRadius: 10, padding: "10px 18px", minWidth: 100 }}
          >
            <div style={{ fontSize: 11, color, fontWeight: 600, marginBottom: 2 }}>
              {label}
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color }}>{value}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
        <input
          placeholder={isMahasiswa ? "Cari nama atau NIM..." : "Cari nama atau email..."}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            padding: "8px 14px",
            border: "1px solid #d0d0d0",
            borderRadius: 8,
            fontSize: 13,
            outline: "none",
            width: 220,
          }}
        />

        <div style={{ position: "relative" }}>
          <button
            onClick={() => setShowFilter(!showFilter)}
            style={{
              padding: "8px 12px",
              border: "1px solid #d0d0d0",
              borderRadius: 8,
              backgroundColor: "#fff",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontSize: 13,
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="4" y1="6" x2="20" y2="6" />
              <line x1="8" y1="12" x2="16" y2="12" />
              <line x1="11" y1="18" x2="13" y2="18" />
            </svg>
            {filterStatus}
          </button>

          {showFilter && (
            <div
              style={{
                position: "absolute",
                top: "110%",
                left: 0,
                backgroundColor: "#fff",
                border: "1px solid #e0e0e0",
                borderRadius: 8,
                boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                zIndex: 100,
                minWidth: 140,
                overflow: "hidden",
              }}
            >
              {["Semua", "Menunggu", "Disetujui", "Ditolak"].map((f, i, arr) => (
                <div
                  key={f}
                  onClick={() => {
                    setFilterStatus(f);
                    setShowFilter(false);
                  }}
                  style={{
                    padding: "10px 16px",
                    fontSize: 13,
                    cursor: "pointer",
                    backgroundColor: filterStatus === f ? TEAL : "#fff",
                    color: filterStatus === f ? "#fff" : "#333",
                    fontWeight: filterStatus === f ? 600 : 400,
                    borderBottom: i < arr.length - 1 ? "1px solid #f0f0f0" : "none",
                  }}
                >
                  {f}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div
        style={{
          backgroundColor: "#fff",
          border: `1px solid ${bgLight}`,
          borderTop: `3px solid ${accentColor}`,
          borderRadius: 12,
          overflow: "hidden",
        }}
      >
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: "2px solid #e0e0e0", backgroundColor: "#fafafa" }}>
              {[
                "Nama Lengkap",
                ...(isMahasiswa ? ["NIM"] : []),
                "Tanggal Reservasi",
                "Waktu",
                "Keluhan",
                "Status",
                "Aksi",
              ].map((h) => (
                <th
                  key={h}
                  style={{
                    textAlign: "left",
                    padding: "11px 14px",
                    color: "#333",
                    fontWeight: 600,
                    fontSize: 12,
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
                <td colSpan={isMahasiswa ? 7 : 6} style={{ textAlign: "center", padding: "32px", color: "#aaa" }}>
                  Memuat data...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={isMahasiswa ? 7 : 6} style={{ textAlign: "center", padding: "32px", color: "#aaa" }}>
                  {search || filterStatus !== "Semua"
                    ? "Tidak ada data yang sesuai filter"
                    : `Belum ada reservasi ${isMahasiswa ? "mahasiswa" : "non mahasiswa"}`}
                </td>
              </tr>
            ) : (
              filtered.map((r) => (
                <tr key={r.id} style={{ borderBottom: "1px solid #f0f0f0" }}>
                  <td style={{ padding: "11px 14px", fontWeight: 500 }}>{r.nama}</td>
                  {isMahasiswa && (
                    <td style={{ padding: "11px 14px", color: "#555" }}>{r.nim || "-"}</td>
                  )}
                  <td style={{ padding: "11px 14px", color: "#555" }}>{r.tanggalReservasi}</td>
                  <td style={{ padding: "11px 14px", color: "#555" }}>{r.waktuReservasi}</td>
                  <td
                    style={{
                      padding: "11px 14px",
                      color: "#555",
                      maxWidth: 160,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {r.keluhan}
                  </td>
                  <td style={{ padding: "11px 14px" }}>
                    <StatusBadge status={r.status} />
                  </td>
                  <td style={{ padding: "11px 14px" }}>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <button
                        onClick={() => onDetail(r)}
                        title="Detail"
                        style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }}
                      >
                        <Eye size={17} color="#555" />
                      </button>

                      {r.status === "Menunggu" && (
                        <>
                          <button
                            onClick={() => onSetujui(r.id)}
                            title="Setujui"
                            style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }}
                          >
                            <Check size={17} color={TEAL} />
                          </button>
                          <button
                            onClick={() => onTolak(r.id)}
                            title="Tolak"
                            style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }}
                          >
                            <X size={17} color="#ef4444" />
                          </button>
                        </>
                      )}

                      <button
                        onClick={() => onHapus(r.id)}
                        title="Hapus"
                        style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }}
                      >
                        <Trash2 size={17} color="#aaa" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function ReservasiSection() {
  const [list, setList] = useState<Reservasi[]>([]);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<Reservasi | null>(null);

  const fetchReservasi = async () => {
    try {
      setLoading(true);

      const res = await fetch(`${API_BASE_URL}/api/web/reservasi`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Gagal mengambil reservasi.");

      setList(Array.isArray(data.data) ? data.data : []);
    } catch (error) {
      console.error(error);
      setList([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReservasi();
  }, []);

  const updateStatus = async (id: Reservasi["id"], status: "disetujui" | "ditolak") => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/web/reservasi/${id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ status }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Gagal memperbarui status.");

      fetchReservasi();
    } catch (error) {
      console.error(error);
    }
  };

  const handleHapus = async (id: Reservasi["id"]) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/web/reservasi/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${getToken()}` },
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Gagal menghapus reservasi.");

      fetchReservasi();
    } catch (error) {
      console.error(error);
    }
  };

  const mahasiswaList = useMemo(
    () => list.filter((r) => isMahasiswaType(r.tipe)),
    [list]
  );

  const nonMahasiswaList = useMemo(
    () => list.filter((r) => !isMahasiswaType(r.tipe)),
    [list]
  );

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 16 }}>
        <button
          onClick={fetchReservasi}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            backgroundColor: "#fff",
            border: "1px solid #d0d0d0",
            borderRadius: 8,
            padding: "8px 14px",
            cursor: "pointer",
            fontSize: 13,
            fontWeight: 600,
            color: "#333",
          }}
        >
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      <ReservasiTable
        data={mahasiswaList}
        loading={loading}
        isMahasiswa={true}
        onDetail={setDetail}
        onSetujui={(id) => updateStatus(id, "disetujui")}
        onTolak={(id) => updateStatus(id, "ditolak")}
        onHapus={handleHapus}
      />

      <div style={{ height: 1, backgroundColor: "#e0e0e0", marginBottom: 28 }} />

      <ReservasiTable
        data={nonMahasiswaList}
        loading={loading}
        isMahasiswa={false}
        onDetail={setDetail}
        onSetujui={(id) => updateStatus(id, "disetujui")}
        onTolak={(id) => updateStatus(id, "ditolak")}
        onHapus={handleHapus}
      />

      {detail && (
        <ModalDetail
          reservasi={detail}
          onClose={() => setDetail(null)}
          onSetujui={() => updateStatus(detail.id, "disetujui")}
          onTolak={() => updateStatus(detail.id, "ditolak")}
        />
      )}
    </div>
  );
}
