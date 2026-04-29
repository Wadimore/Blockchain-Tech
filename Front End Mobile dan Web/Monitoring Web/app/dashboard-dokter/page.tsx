"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  CheckCircle,
  ShieldCheck,
  XCircle,
  FileText,
  Clock3,
  Search,
  ChevronDown,
  ChevronUp,
  Filter,
  Eye,
  UserRound,
  Users,
} from "lucide-react";
import {
  formatRoleLabel,
  getInitials,
  getProfileDisplayName,
  mapUserProfile,
  persistDisplayNameCookie,
} from "@/lib/userProfile";

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const TEAL = "#4db6ac";
const TEAL_DARK = "#3a9e94";

function getCookie(name: string) {
  if (typeof document === "undefined") return "";
  return (
    document.cookie
      .split("; ")
      .find((row) => row.startsWith(`${name}=`))
      ?.split("=")[1] || ""
  );
}

function clearCookie(name: string) {
  if (typeof document === "undefined") return;
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
}

function getToken() {
  return getCookie("token");
}

function getRole() {
  return getCookie("role");
}

interface SuratSakitItem {
  id: string;
  user_id?: number;
  pasien_umum_id?: number;
  rekam_medis_id?: string;
  tanggal_mulai: string;
  tanggal_selesai: string;
  keterangan?: string;
  status: "pending" | "menunggu_approval_dokter" | "terverifikasi" | "ditolak";
  hash_blockchain?: string;
  verified_at?: string;
  verified_by?: number;
  created_at: string;

  nama_pasien: string;
  nim?: string;
  fakultas?: string;
  jurusan?: string;
  alamat?: string;
  telp?: string;
  email?: string;
  diagnosa?: string;
  keluhan?: string;
  tindakan?: string;
  nama_dokter?: string;
  dokter_id?: number;
  nama_verifikator?: string;

  tipe: "mahasiswa" | "umum";
}

type Section = "dashboard" | "verifikasi";

const menuItems: { id: Section; label: string; icon: React.ElementType }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "verifikasi", label: "Verifikasi Dokter", icon: ShieldCheck },
];

function formatDate(value?: string) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("id-ID");
}

function formatDateTime(value?: string) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("id-ID");
}

function normalizeName(value?: string) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { bg: string; color: string; label: string }> = {
    pending: {
      bg: "#fff7ed",
      color: "#ea580c",
      label: "Menunggu Verifikasi",
    },
    menunggu_approval_dokter: {
      bg: "#fff7ed",
      color: "#ea580c",
      label: "Menunggu Approval",
    },
    terverifikasi: {
      bg: "#ecfdf5",
      color: "#059669",
      label: "Terverifikasi",
    },
    ditolak: {
      bg: "#fef2f2",
      color: "#dc2626",
      label: "Ditolak",
    },
  };

  const c = map[status] ?? {
    bg: "#f3f4f6",
    color: "#6b7280",
    label: status,
  };

  return (
    <span
      style={{
        backgroundColor: c.bg,
        color: c.color,
        borderRadius: 999,
        padding: "4px 12px",
        fontSize: 12,
        fontWeight: 700,
        display: "inline-flex",
        alignItems: "center",
      }}
    >
      {c.label}
    </span>
  );
}

function isWaitingStatus(status: string) {
  return status === "pending" || status === "menunggu_approval_dokter";
}

function TipeBadge({ tipe }: { tipe: "mahasiswa" | "umum" }) {
  const isMahasiswa = tipe === "mahasiswa";

  return (
    <span
      style={{
        backgroundColor: isMahasiswa ? "#eff6ff" : "#fff7ed",
        color: isMahasiswa ? "#2563eb" : "#ea580c",
        borderRadius: 999,
        padding: "3px 10px",
        fontSize: 11,
        fontWeight: 700,
        border: `1px solid ${isMahasiswa ? "#bfdbfe" : "#fed7aa"}`,
        display: "inline-flex",
        alignItems: "center",
      }}
    >
      {isMahasiswa ? "Mahasiswa" : "Non Mahasiswa"}
    </span>
  );
}

function InfoBox({
  label,
  value,
}: {
  label: string;
  value?: string;
}) {
  return (
    <div
      style={{
        border: "1px solid #f0f0f0",
        borderRadius: 10,
        padding: "12px 14px",
        backgroundColor: "#fafafa",
      }}
    >
      <div
        style={{
          fontSize: 11,
          fontWeight: 700,
          color: "#888",
          textTransform: "uppercase",
          marginBottom: 6,
        }}
      >
        {label}
      </div>
      <div style={{ fontSize: 13, color: "#222" }}>{value || "-"}</div>
    </div>
  );
}

function DashboardOverview({ list, doctorName }: { list: SuratSakitItem[]; doctorName: string }) {
  const mhsList = list.filter((s) => s.tipe === "mahasiswa");
  const umumList = list.filter((s) => s.tipe === "umum");

  const stats = [
    {
      label: "Total Surat Sakit",
      value: list.length,
      icon: <FileText size={28} color="#333" />,
    },
    {
      label: "Menunggu Verifikasi",
      value: list.filter((s) => isWaitingStatus(s.status)).length,
      icon: <Clock3 size={28} color="#333" />,
    },
    {
      label: "Terverifikasi",
      value: list.filter((s) => s.status === "terverifikasi").length,
      icon: <CheckCircle size={28} color="#333" />,
    },
    {
      label: "Ditolak",
      value: list.filter((s) => s.status === "ditolak").length,
      icon: <XCircle size={28} color="#333" />,
    },
  ];

  return (
    <div>
      <div
        style={{
          background: `linear-gradient(135deg, ${TEAL} 0%, ${TEAL_DARK} 100%)`,
          borderRadius: 12,
          padding: "28px 32px",
          marginBottom: 28,
        }}
      >
        <h2
          style={{
            color: "#fff",
            fontWeight: 700,
            fontSize: 22,
            margin: 0,
          }}
        >
          Selamat Datang, {doctorName || "Dokter"}!
        </h2>
        <p
          style={{
            color: "rgba(255,255,255,0.85)",
            fontSize: 14,
            marginTop: 6,
            marginBottom: 0,
          }}
        >
          Pantau dan verifikasi surat sakit yang ditujukan khusus untuk Anda
        </p>
      </div>

      <p
        style={{
          fontWeight: 600,
          fontSize: 15,
          color: "#333",
          marginBottom: 16,
        }}
      >
        Statistik Keseluruhan
      </p>

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 28 }}>
        {stats.map(({ label, value, icon }) => (
          <div
            key={label}
            style={{
              backgroundColor: "#fff",
              border: "1px solid #e0e0e0",
              borderRadius: 12,
              padding: "20px 24px 16px",
              minWidth: 180,
              flex: "0 0 auto",
            }}
          >
            <p
              style={{
                color: "#555",
                fontSize: 14,
                margin: 0,
                marginBottom: 24,
                textAlign: "center",
              }}
            >
              {label}
            </p>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <span
                style={{
                  fontWeight: 700,
                  fontSize: 32,
                  color: "#111",
                }}
              >
                {value}
              </span>
              {icon}
            </div>
          </div>
        ))}
      </div>

      <p
        style={{
          fontWeight: 600,
          fontSize: 15,
          color: "#333",
          marginBottom: 16,
        }}
      >
        Berdasarkan Tipe Pasien
      </p>

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
        {[
          {
            label: "Mahasiswa",
            count: mhsList.length,
            pending: mhsList.filter((s) => isWaitingStatus(s.status)).length,
            icon: <Users size={24} color="#2563eb" />,
            color: "#eff6ff",
            border: "#bfdbfe",
            textColor: "#2563eb",
          },
          {
            label: "Non Mahasiswa",
            count: umumList.length,
            pending: umumList.filter((s) => isWaitingStatus(s.status)).length,
            icon: <UserRound size={24} color="#ea580c" />,
            color: "#fff7ed",
            border: "#fed7aa",
            textColor: "#ea580c",
          },
        ].map(({ label, count, pending, icon, color, border, textColor }) => (
          <div
            key={label}
            style={{
              backgroundColor: color,
              border: `1px solid ${border}`,
              borderRadius: 12,
              padding: "20px 24px",
              minWidth: 200,
              flex: "0 0 auto",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                marginBottom: 14,
              }}
            >
              {icon}
              <span
                style={{
                  fontWeight: 700,
                  fontSize: 15,
                  color: textColor,
                }}
              >
                {label}
              </span>
            </div>
            <div
              style={{
                fontSize: 28,
                fontWeight: 700,
                color: "#111",
                marginBottom: 4,
              }}
            >
              {count}
            </div>
            <div style={{ fontSize: 12, color: "#888" }}>
              {pending} menunggu verifikasi
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function VerifikasiSection({
  list,
  loading,
  processingIds,
  onApprove,
  onReject,
  onRefresh,
}: {
  list: SuratSakitItem[];
  loading: boolean;
  processingIds: string[];
  onApprove: (id: string, tipe: "mahasiswa" | "umum") => void;
  onReject: (id: string, tipe: "mahasiswa" | "umum") => void;
  onRefresh: () => void;
}) {
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterTipe, setFilterTipe] = useState<"all" | "mahasiswa" | "umum">("all");
  const [openIds, setOpenIds] = useState<string[]>([]);

  const toggle = (id: string) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const filtered = list
    .filter((s) => {
      const q = search.toLowerCase();
      const matchQ =
        s.nama_pasien.toLowerCase().includes(q) ||
        (s.nim || "").toLowerCase().includes(q) ||
        (s.diagnosa || "").toLowerCase().includes(q);

      const matchS =
        filterStatus === "all" ||
        s.status === filterStatus ||
        (filterStatus === "pending" && isWaitingStatus(s.status));
      const matchT = filterTipe === "all" || s.tipe === filterTipe;

      return matchQ && matchS && matchT;
    })
    .sort((a, b) => {
      const rank = { pending: 0, menunggu_approval_dokter: 0, ditolak: 1, terverifikasi: 2 };
      const dr = (rank[a.status] ?? 3) - (rank[b.status] ?? 3);
      if (dr !== 0) return dr;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

  const pendingCount = list.filter((s) => isWaitingStatus(s.status)).length;
  const mahasiswaCount = list.filter((s) => s.tipe === "mahasiswa").length;
  const umumCount = list.filter((s) => s.tipe === "umum").length;

  return (
    <div>
      <div
        style={{
          backgroundColor: "#fff",
          border: "1px solid #e5e7eb",
          borderRadius: 16,
          padding: 24,
          boxShadow: "0 2px 10px rgba(0,0,0,0.03)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: 20,
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div>
            <h2
              style={{
                margin: 0,
                fontSize: 24,
                fontWeight: 700,
                color: "#111827",
              }}
            >
              Verifikasi Surat Sakit
            </h2>
            <p
              style={{
                margin: "6px 0 0",
                fontSize: 13,
                color: "#6b7280",
                display: "flex",
                alignItems: "center",
                gap: 8,
                flexWrap: "wrap",
              }}
            >
              Hanya menampilkan surat sakit yang memang ditujukan ke dokter yang login
              {pendingCount > 0 && (
                <span
                  style={{
                    backgroundColor: "#f59e0b",
                    color: "#fff",
                    borderRadius: 999,
                    padding: "2px 10px",
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                >
                  {pendingCount} menunggu
                </span>
              )}
            </p>
          </div>

          <button
            onClick={onRefresh}
            style={{
              padding: "10px 14px",
              border: "1px solid #d1d5db",
              borderRadius: 10,
              backgroundColor: "#fff",
              cursor: "pointer",
              fontSize: 13,
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            ↻ Refresh
          </button>
        </div>

        <div
          style={{
            display: "flex",
            gap: 10,
            flexWrap: "wrap",
            marginBottom: 18,
          }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              backgroundColor: "#eff6ff",
              border: "1px solid #bfdbfe",
              color: "#2563eb",
              padding: "8px 12px",
              borderRadius: 999,
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            <Users size={14} />
            Mahasiswa
            <span
              style={{
                backgroundColor: "#dbeafe",
                borderRadius: 999,
                padding: "2px 8px",
                fontSize: 11,
              }}
            >
              {mahasiswaCount}
            </span>
          </div>

          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              backgroundColor: "#fff7ed",
              border: "1px solid #fed7aa",
              color: "#ea580c",
              padding: "8px 12px",
              borderRadius: 999,
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            <UserRound size={14} />
            Non Mahasiswa
            <span
              style={{
                backgroundColor: "#ffedd5",
                borderRadius: 999,
                padding: "2px 8px",
                fontSize: 11,
              }}
            >
              {umumCount}
            </span>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(220px,1fr) auto auto",
            gap: 10,
            marginBottom: 20,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              border: "1px solid #e5e7eb",
              borderRadius: 10,
              padding: "0 12px",
              backgroundColor: "#fff",
              minHeight: 44,
            }}
          >
            <Search size={16} color="#888" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, NIM, diagnosa..."
              style={{
                border: "none",
                outline: "none",
                fontSize: 13,
                width: "100%",
                background: "transparent",
              }}
            />
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              border: "1px solid #e5e7eb",
              borderRadius: 10,
              padding: "0 12px",
              backgroundColor: "#fff",
              minHeight: 44,
            }}
          >
            <Filter size={16} color="#888" />
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              style={{
                border: "none",
                outline: "none",
                fontSize: 13,
                cursor: "pointer",
                background: "transparent",
              }}
            >
              <option value="all">Semua Status</option>
              <option value="pending">Menunggu</option>
              <option value="terverifikasi">Terverifikasi</option>
              <option value="ditolak">Ditolak</option>
            </select>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              border: "1px solid #e5e7eb",
              borderRadius: 10,
              padding: "0 12px",
              backgroundColor: "#fff",
              minHeight: 44,
            }}
          >
            <Users size={16} color="#888" />
            <select
              value={filterTipe}
              onChange={(e) =>
                setFilterTipe(e.target.value as "all" | "mahasiswa" | "umum")
              }
              style={{
                border: "none",
                outline: "none",
                fontSize: 13,
                cursor: "pointer",
                background: "transparent",
              }}
            >
              <option value="all">Semua Tipe</option>
              <option value="mahasiswa">Mahasiswa</option>
              <option value="umum">Non Mahasiswa</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: "center", padding: 40, color: "#aaa" }}>
            Memuat data...
          </div>
        ) : filtered.length === 0 ? (
          <div
            style={{
              border: "1px dashed #d1d5db",
              borderRadius: 14,
              padding: 36,
              textAlign: "center",
              color: "#6b7280",
              fontSize: 14,
              backgroundColor: "#fafafa",
            }}
          >
            Tidak ada surat sakit untuk dokter ini
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {filtered.map((s) => {
              const isOpen = openIds.includes(s.id);
              const isMahasiswa = s.tipe === "mahasiswa";
              const actionKey = `${s.tipe}-${s.id}`;
              const isProcessing = processingIds.includes(actionKey);
              const accentBg = isMahasiswa ? "#eff6ff" : "#fff7ed";
              const accentBorder = isMahasiswa ? "#bfdbfe" : "#fed7aa";
              const cardBackground = isWaitingStatus(s.status) ? "#fffefd" : "#ffffff";

              return (
                <div
                  key={`${s.tipe}-${s.id}`}
                  style={{
                    border: `1px solid ${accentBorder}`,
                    borderLeft: `6px solid ${isMahasiswa ? "#3b82f6" : "#f97316"}`,
                    borderRadius: 14,
                    padding: 18,
                    backgroundColor: cardBackground,
                    boxShadow: "0 2px 8px rgba(0,0,0,0.02)",
                  }}
                >
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "minmax(0,1fr) 220px",
                      gap: 16,
                    }}
                  >
                    <div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          flexWrap: "wrap",
                          marginBottom: 8,
                        }}
                      >
                        <div
                          style={{
                            fontSize: 18,
                            fontWeight: 700,
                            color: "#111827",
                          }}
                        >
                          {s.nama_pasien}
                        </div>
                        <StatusBadge status={s.status} />
                        <TipeBadge tipe={s.tipe} />
                      </div>

                      <div
                        style={{
                          backgroundColor: accentBg,
                          border: `1px solid ${accentBorder}`,
                          borderRadius: 10,
                          padding: "10px 12px",
                          marginBottom: 12,
                        }}
                      >
                        {isMahasiswa ? (
                          <div
                            style={{
                              display: "flex",
                              flexWrap: "wrap",
                              gap: 14,
                              fontSize: 13,
                              color: "#374151",
                            }}
                          >
                            <span>
                              <strong>NIM:</strong> {s.nim || "-"}
                            </span>
                            <span>
                              <strong>Fakultas:</strong> {s.fakultas || "-"}
                            </span>
                            <span>
                              <strong>Jurusan:</strong> {s.jurusan || "-"}
                            </span>
                          </div>
                        ) : (
                          <div
                            style={{
                              display: "flex",
                              flexWrap: "wrap",
                              gap: 14,
                              fontSize: 13,
                              color: "#374151",
                            }}
                          >
                            <span>
                              <strong>Alamat:</strong> {s.alamat || "-"}
                            </span>
                            <span>
                              <strong>Telepon:</strong> {s.telp || "-"}
                            </span>
                            <span>
                              <strong>Email:</strong> {s.email || "-"}
                            </span>
                          </div>
                        )}
                      </div>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                          gap: 10,
                          marginBottom: 12,
                        }}
                      >
                        <InfoBox
                          label="Periode Istirahat"
                          value={`${formatDate(s.tanggal_mulai)} — ${formatDate(
                            s.tanggal_selesai
                          )}`}
                        />
                        <InfoBox label="Diagnosa" value={s.diagnosa} />
                        <InfoBox label="Dokter" value={s.nama_dokter} />
                      </div>

                      <div
                        style={{
                          backgroundColor: "#fafafa",
                          border: "1px solid #f0f0f0",
                          borderRadius: 10,
                          padding: "12px 14px",
                        }}
                      >
                        <div
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            color: "#888",
                            marginBottom: 6,
                            textTransform: "uppercase",
                          }}
                        >
                          Keluhan
                        </div>
                        <div style={{ fontSize: 13, color: "#333" }}>
                          {s.keluhan || "-"}
                        </div>
                      </div>

                      {s.verified_at && (
                        <div
                          style={{
                            marginTop: 10,
                            fontSize: 12,
                            color: "#6b7280",
                          }}
                        >
                          Diproses: {formatDateTime(s.verified_at)}
                          {s.nama_verifikator ? ` oleh ${s.nama_verifikator}` : ""}
                        </div>
                      )}
                    </div>

                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 10,
                        alignSelf: "start",
                      }}
                    >
                      <button
                        onClick={() => toggle(s.id)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 8,
                          padding: "10px 14px",
                          borderRadius: 10,
                          border: "1px solid #d1d5db",
                          backgroundColor: "#fff",
                          cursor: "pointer",
                          fontWeight: 600,
                          fontSize: 13,
                        }}
                      >
                        <Eye size={15} />
                        {isOpen ? "Sembunyikan Detail" : "Lihat Detail"}
                        {isOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                      </button>

                      <button
                        onClick={() => onApprove(s.id, s.tipe)}
                        disabled={isProcessing || s.status === "terverifikasi"}
                        style={{
                          padding: "11px 14px",
                          borderRadius: 10,
                          border: "none",
                          backgroundColor:
                            isProcessing || s.status === "terverifikasi" ? "#b7dcd7" : TEAL,
                          color: "#fff",
                          fontWeight: 700,
                          fontSize: 13,
                          cursor:
                            isProcessing || s.status === "terverifikasi"
                              ? "not-allowed"
                              : "pointer",
                        }}
                      >
                        {isProcessing ? "Memproses..." : "✓ Setujui"}
                      </button>

                      <button
                        onClick={() => onReject(s.id, s.tipe)}
                        disabled={isProcessing || s.status === "ditolak"}
                        style={{
                          padding: "11px 14px",
                          borderRadius: 10,
                          backgroundColor: "#fff",
                          color: isProcessing || s.status === "ditolak" ? "#f1a3a3" : "#dc2626",
                          border: "1px solid #fecaca",
                          fontWeight: 700,
                          fontSize: 13,
                          cursor:
                            isProcessing || s.status === "ditolak"
                              ? "not-allowed"
                              : "pointer",
                        }}
                      >
                        {isProcessing ? "Memproses..." : "✗ Tolak"}
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div
                      style={{
                        marginTop: 16,
                        borderTop: "1px dashed #e5e7eb",
                        paddingTop: 16,
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                        gap: 12,
                      }}
                    >
                      <InfoBox label="Tindakan" value={s.tindakan} />
                      <InfoBox label="Keterangan" value={s.keterangan} />
                      <InfoBox label="Dokter" value={s.nama_dokter} />
                      <InfoBox label="Dibuat" value={formatDateTime(s.created_at)} />
                      {isMahasiswa ? (
                        <>
                          <InfoBox label="Fakultas" value={s.fakultas} />
                          <InfoBox label="Jurusan" value={s.jurusan} />
                        </>
                      ) : (
                        <>
                          <InfoBox label="Alamat" value={s.alamat} />
                          <InfoBox label="Email" value={s.email} />
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function DashboardDokterPage() {
  const router = useRouter();
  const [activeSection, setActiveSection] = useState<Section>("dashboard");
  const [authChecking, setAuthChecking] = useState(true);
  const [suratList, setSuratList] = useState<SuratSakitItem[]>([]);
  const [loadingSurat, setLoadingSurat] = useState(true);
  const processingRef = useRef(new Set<string>());
  const [processingIds, setProcessingIds] = useState<string[]>([]);
  const [profile, setProfile] = useState({
    id: 0,
    name: "",
    username: "",
    email: "",
    photo: "",
    role: "dokter",
  });

  const beginProcessing = useCallback((key: string) => {
    if (processingRef.current.has(key)) return false;
    processingRef.current.add(key);
    setProcessingIds(Array.from(processingRef.current));
    return true;
  }, []);

  const endProcessing = useCallback((key: string) => {
    processingRef.current.delete(key);
    setProcessingIds(Array.from(processingRef.current));
  }, []);

  const fetchProfile = useCallback(async () => {
    try {
      const token = getToken();
      if (!token) {
        router.replace("/login");
        return null;
      }

      const res = await fetch(`${BACKEND_URL}/api/web/user/profile`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });

      if (res.status === 401 || res.status === 403) {
        clearCookie("token");
        clearCookie("role");
        clearCookie("user_name");
        router.replace("/login");
        return null;
      }

      const result = await res.json();
      const user = mapUserProfile(result, "dokter", BACKEND_URL);

      const nextProfile = {
        id: Number(user.id || 0),
        name: user.name,
        username: user.username,
        email: user.email,
        photo: user.photo,
        role: user.role,
      };

      setProfile(nextProfile);
      persistDisplayNameCookie(nextProfile, "dokter");
      return nextProfile;
    } catch {
      return null;
    } finally {
      setAuthChecking(false);
    }
  }, [router]);

  const fetchSurat = useCallback(
    async (doctorId?: number, doctorName?: string) => {
      setLoadingSurat(true);
      try {
        const headers = { Authorization: `Bearer ${getToken()}` };
        const finalDoctorId = doctorId ?? profile.id;

        const [resMhs, resUmum] = await Promise.all([
          fetch(`${BACKEND_URL}/api/web/surat-sakit?dokter_id=${finalDoctorId}`, { headers, cache: "no-store" }),
          fetch(`${BACKEND_URL}/api/web/surat-sakit-umum`, {
            headers,
            cache: "no-store",
          }),
        ]);

        const [dataMhs, dataUmum] = await Promise.all([resMhs.json(), resUmum.json()]);

        const mhsRows: SuratSakitItem[] = (dataMhs.data ?? []).map(
          (s: SuratSakitItem) => ({
            ...s,
            tipe: "mahasiswa" as const,
            nama_pasien: s.nama_pasien || (s as any).nama || "-",
          })
        );

        const umumRows: SuratSakitItem[] = (dataUmum.data ?? []).map(
          (s: SuratSakitItem) => ({
            ...s,
            tipe: "umum" as const,
          })
        );

        const combined = [...mhsRows, ...umumRows].sort((a, b) => {
          const rank = { pending: 0, menunggu_approval_dokter: 0, ditolak: 1, terverifikasi: 2 };
          const dr = (rank[a.status] ?? 3) - (rank[b.status] ?? 3);
          if (dr !== 0) return dr;
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        });

        setSuratList(combined);
      } catch {
        setSuratList([]);
      } finally {
        setLoadingSurat(false);
      }
    },
    [profile.id]
  );

  useEffect(() => {
    const init = async () => {
      const token = getToken();
      const role = getRole();

      if (!token) {
        router.replace("/login");
        return;
      }

      if (role && role !== "dokter") {
        router.replace("/login");
        return;
      }

      const currentProfile = await fetchProfile();
      if (currentProfile) {
        await fetchSurat(currentProfile.id, currentProfile.name);
      }
    };

    init();
  }, [fetchProfile, fetchSurat, router]);

  useEffect(() => {
    const handleFocus = async () => {
      const currentProfile = await fetchProfile();
      if (currentProfile) {
        fetchSurat(currentProfile.id, currentProfile.name);
      }
    };

    const handleVisibility = async () => {
      if (document.visibilityState === "visible") {
        const currentProfile = await fetchProfile();
        if (currentProfile) {
          fetchSurat(currentProfile.id, currentProfile.name);
        }
      }
    };

    if (typeof window !== "undefined") {
      window.addEventListener("focus", handleFocus);
      document.addEventListener("visibilitychange", handleVisibility);
    }

    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("focus", handleFocus);
        document.removeEventListener("visibilitychange", handleVisibility);
      }
    };
  }, [fetchProfile, fetchSurat]);

  const isOwnedByCurrentDoctor = useCallback(
    (item?: SuratSakitItem) => {
      if (!item) return false;
      const byId =
        profile.id > 0 &&
        typeof item.dokter_id === "number" &&
        Number(item.dokter_id) === profile.id;

      const byName =
        normalizeName(profile.name) &&
        normalizeName(item.nama_dokter) === normalizeName(profile.name);

      return byId || byName;
    },
    [profile.id, profile.name]
  );

  const handleApprove = async (id: string, tipe: "mahasiswa" | "umum") => {
    const actionKey = `${tipe}-${id}`;
    if (!beginProcessing(actionKey)) return;

    const currentItem = suratList.find((x) => x.id === id);
    if (!isOwnedByCurrentDoctor(currentItem)) {
      endProcessing(actionKey);
      alert("Anda tidak memiliki akses untuk memverifikasi surat ini.");
      return;
    }

    const url =
      tipe === "umum"
        ? `${BACKEND_URL}/api/web/surat-sakit-umum/${id}/verifikasi`
        : `${BACKEND_URL}/api/web/surat-sakit/${id}/verifikasi`;

    try {
      const response = await fetch(url, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ status: "terverifikasi" }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.detail || payload?.message || `HTTP ${response.status}`);
      }

      await fetchSurat(profile.id, profile.name);
    } catch (error) {
      alert(`Gagal menyetujui surat: ${error instanceof Error ? error.message : "server tidak merespons"}`);
    } finally {
      endProcessing(actionKey);
    }
  };

  const handleReject = async (id: string, tipe: "mahasiswa" | "umum") => {
    const actionKey = `${tipe}-${id}`;
    if (!beginProcessing(actionKey)) return;

    const currentItem = suratList.find((x) => x.id === id);
    if (!isOwnedByCurrentDoctor(currentItem)) {
      endProcessing(actionKey);
      alert("Anda tidak memiliki akses untuk menolak surat ini.");
      return;
    }

    const url =
      tipe === "umum"
        ? `${BACKEND_URL}/api/web/surat-sakit-umum/${id}/verifikasi`
        : `${BACKEND_URL}/api/web/surat-sakit/${id}/verifikasi`;

    try {
      const response = await fetch(url, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ status: "ditolak" }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.detail || payload?.message || `HTTP ${response.status}`);
      }

      await fetchSurat(profile.id, profile.name);
    } catch (error) {
      alert(`Gagal menolak surat: ${error instanceof Error ? error.message : "server tidak merespons"}`);
    } finally {
      endProcessing(actionKey);
    }
  };

  const pendingCount = useMemo(
    () => suratList.filter((s) => isWaitingStatus(s.status)).length,
    [suratList]
  );

  const displayName = getProfileDisplayName(profile, "dokter");
  const inisial = getInitials(displayName, "DR");

  if (authChecking) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <p style={{ color: "#888", fontSize: 14 }}>Memverifikasi sesi...</p>
      </div>
    );
  }

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        minHeight: "100vh",
        backgroundColor: "#f5f5f5",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "12px 24px",
          backgroundColor: "#fff",
          borderBottom: "1px solid #e0e0e0",
          position: "sticky",
          top: 0,
          zIndex: 50,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Image
            src="/logo.png"
            alt="Logo"
            width={48}
            height={48}
            style={{ width: 48, height: "auto", objectFit: "contain" }}
          />
          <div>
            <div style={{ fontWeight: 700, fontSize: 18, color: "#111" }}>
              Data Rekam Medis
            </div>
            <div style={{ fontSize: 12, color: "#888" }}>
              Riwayat kesehatan mahasiswa tersimpan dan terverifikasi
            </div>
          </div>
        </div>

        <button
          onClick={() => router.push("/dashboard-dokter/profile")}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            background: "none",
            border: "none",
            cursor: "pointer",
            padding: "6px 10px",
            borderRadius: 8,
          }}
        >
          {profile.photo ? (
            <img
              src={profile.photo}
              alt="Foto"
              style={{
                width: 40,
                height: 40,
                borderRadius: "50%",
                objectFit: "cover",
                border: `2px solid ${TEAL}`,
              }}
            />
          ) : (
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: "50%",
                backgroundColor: TEAL,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#fff",
                fontWeight: 700,
                fontSize: 14,
              }}
            >
              {inisial}
            </div>
          )}

          <div style={{ textAlign: "left" }}>
            <div
              style={{
                fontWeight: 700,
                fontSize: 13,
                color: "#111",
                textTransform: "uppercase",
              }}
            >
              {displayName}
            </div>
            <div style={{ fontSize: 12, color: "#888", textTransform: "capitalize" }}>{formatRoleLabel(profile.role, "dokter")}</div>
          </div>
        </button>
      </header>

      <div style={{ display: "flex", flex: 1 }}>
        <aside
          style={{
            width: 230,
            backgroundColor: "#fff",
            borderRight: "1px solid #e0e0e0",
            padding: "16px 12px",
            display: "flex",
            flexDirection: "column",
            gap: 8,
            minHeight: "calc(100vh - 73px)",
          }}
        >
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;

            return (
              <button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "12px 16px",
                  borderRadius: 999,
                  border: isActive ? "none" : "1px solid #e0e0e0",
                  backgroundColor: isActive ? TEAL : "#fff",
                  color: isActive ? "#fff" : "#333",
                  fontWeight: isActive ? 700 : 500,
                  fontSize: 13,
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                <Icon size={20} style={{ flexShrink: 0 }} />
                <span style={{ flex: 1 }}>{item.label}</span>
                {item.id === "verifikasi" && pendingCount > 0 && (
                  <span
                    style={{
                      backgroundColor: isActive ? "rgba(255,255,255,0.22)" : "#f59e0b",
                      color: "#fff",
                      borderRadius: 999,
                      padding: "2px 8px",
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  >
                    {pendingCount}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        <main style={{ flex: 1, padding: "24px 32px" }}>
          <div style={{ display: activeSection === "dashboard" ? "block" : "none" }}>
            <DashboardOverview list={suratList} doctorName={profile.name} />
          </div>

          <div style={{ display: activeSection === "verifikasi" ? "block" : "none" }}>
            <VerifikasiSection
              list={suratList}
              loading={loadingSurat}
              processingIds={processingIds}
              onApprove={handleApprove}
              onReject={handleReject}
              onRefresh={() => fetchSurat(profile.id, profile.name)}
            />
          </div>
        </main>
      </div>
    </div>
  );
}
