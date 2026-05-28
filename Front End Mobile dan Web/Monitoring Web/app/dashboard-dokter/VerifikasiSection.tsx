"use client";

import { Fragment, useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock3,
  Eye,
  Filter,
  GraduationCap,
  Search,
  UserRound,
  X,
} from "lucide-react";

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const TEAL = "#4db6ac";
const BLUE = "#3b82f6";
const ORANGE = "#f97316";

export interface SuratSakitItem {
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

function getToken() {
  if (typeof document === "undefined") return "";
  return (
    document.cookie
      .split("; ")
      .find((row) => row.startsWith("token="))
      ?.split("=")[1] || ""
  );
}

function normalizeName(value?: string) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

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

function isWaitingDoctorApproval(status?: string) {
  return status === "pending" || status === "menunggu_approval_dokter";
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { bg: string; color: string; label: string }> = {
    pending: {
      bg: "#fef3c7",
      color: "#92400e",
      label: "Menunggu",
    },
    menunggu_approval_dokter: {
      bg: "#e5e7eb",
      color: "#374151",
      label: "Menunggu Approval Dokter",
    },
    terverifikasi: {
      bg: "#d1fae5",
      color: "#065f46",
      label: "Terverifikasi",
    },
    ditolak: {
      bg: "#fee2e2",
      color: "#991b1b",
      label: "Ditolak",
    },
  };

  const c = map[status] ?? {
    bg: "#e5e7eb",
    color: "#555",
    label: status,
  };

  return (
    <span
      style={{
        backgroundColor: c.bg,
        color: c.color,
        borderRadius: 999,
        padding: "4px 14px",
        fontSize: 12,
        fontWeight: 700,
        whiteSpace: "nowrap",
      }}
    >
      {c.label}
    </span>
  );
}

function InfoBox({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <div
        style={{
          fontSize: 11,
          color: "#888",
          marginBottom: 3,
          fontWeight: 700,
          textTransform: "uppercase",
          letterSpacing: "0.2px",
        }}
      >
        {label}
      </div>
      <div style={{ fontSize: 13, color: "#111", fontWeight: 500 }}>
        {value || "-"}
      </div>
    </div>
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
  item,
  onClose,
  onApprove,
  onReject,
  processing,
}: {
  item: SuratSakitItem;
  onClose: () => void;
  onApprove: () => void;
  onReject: () => void;
  processing: boolean;
}) {
  const isMahasiswa = item.tipe === "mahasiswa";

  const rows = [
    { label: "Tipe Pasien", value: isMahasiswa ? "Mahasiswa" : "Non Mahasiswa" },
    { label: "Nama Lengkap", value: item.nama_pasien },
    ...(isMahasiswa
      ? [
          { label: "NIM", value: item.nim },
          { label: "Fakultas", value: item.fakultas },
          { label: "Jurusan", value: item.jurusan },
        ]
      : [
          { label: "Alamat", value: item.alamat },
          { label: "Telepon", value: item.telp },
          { label: "Email", value: item.email },
        ]),
    { label: "Keluhan", value: item.keluhan },
    { label: "Diagnosa", value: item.diagnosa },
    { label: "Tindakan", value: item.tindakan },
    { label: "Keterangan", value: item.keterangan },
    { label: "Tanggal Mulai", value: formatDate(item.tanggal_mulai) },
    { label: "Tanggal Selesai", value: formatDate(item.tanggal_selesai) },
    { label: "Dokter", value: item.nama_dokter },
    { label: "Dibuat", value: formatDateTime(item.created_at) },
    { label: "Diproses", value: formatDateTime(item.verified_at) },
  ];

  return (
    <div style={overlayStyle}>
      <div
        style={{
          backgroundColor: "#fff",
          borderRadius: 12,
          padding: "28px 32px",
          width: 620,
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

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 20,
          }}
        >
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 9,
              backgroundColor: isMahasiswa ? "#dbeafe" : "#fff7ed",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {isMahasiswa ? (
              <GraduationCap size={19} color={BLUE} />
            ) : (
              <UserRound size={19} color={ORANGE} />
            )}
          </div>

          <div>
            <h3
              style={{
                fontWeight: 800,
                fontSize: 17,
                margin: 0,
                color: "#111",
              }}
            >
              Detail Verifikasi Surat Sakit
            </h3>
            <span
              style={{
                fontSize: 11,
                color: isMahasiswa ? BLUE : ORANGE,
                fontWeight: 700,
              }}
            >
              {isMahasiswa ? "Mahasiswa" : "Non Mahasiswa"}
            </span>
          </div>

          <div style={{ marginLeft: "auto", paddingRight: 26 }}>
            <StatusBadge status={item.status} />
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
            <InfoBox key={label} label={label} value={value} />
          ))}
        </div>

        {isWaitingDoctorApproval(item.status) ? (
          <div style={{ display: "flex", gap: 10 }}>
            <button
              onClick={onApprove}
              disabled={processing}
              style={{
                flex: 1,
                padding: "10px",
                backgroundColor: processing ? "#9ad5d0" : TEAL,
                color: "#fff",
                border: "none",
                borderRadius: 8,
                fontWeight: 700,
                fontSize: 13,
                cursor: processing ? "not-allowed" : "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
              }}
            >
              <Check size={15} /> Setujui
            </button>

            <button
              onClick={onReject}
              disabled={processing}
              style={{
                flex: 1,
                padding: "10px",
                backgroundColor: processing ? "#fca5a5" : "#ef4444",
                color: "#fff",
                border: "none",
                borderRadius: 8,
                fontWeight: 700,
                fontSize: 13,
                cursor: processing ? "not-allowed" : "pointer",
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
            Surat sakit sudah <strong>{item.status}</strong>
          </div>
        )}
      </div>
    </div>
  );
}

function VerifikasiTable({
  data,
  loading,
  isMahasiswa,
  onDetail,
  onApprove,
  onReject,
  processingId,
}: {
  data: SuratSakitItem[];
  loading: boolean;
  isMahasiswa: boolean;
  onDetail: (item: SuratSakitItem) => void;
  onApprove: (item: SuratSakitItem) => void;
  onReject: (item: SuratSakitItem) => void;
  processingId: string;
}) {
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("Semua");
  const [showFilter, setShowFilter] = useState(false);
  const [openIds, setOpenIds] = useState<string[]>([]);

  const accentColor = isMahasiswa ? BLUE : ORANGE;
  const bgLight = isMahasiswa ? "#dbeafe" : "#fff7ed";

  const filtered = data.filter((s) => {
    const q = search.toLowerCase();
    const namaPasien = (s.nama_pasien || "").toLowerCase();
    const matchSearch = isMahasiswa
      ? namaPasien.includes(q) ||
        (s.nim || "").toLowerCase().includes(q)
      : namaPasien.includes(q) ||
        (s.email || "").toLowerCase().includes(q);

    const matchesStatus =
      filterStatus === "Semua" ||
      (filterStatus === "Menunggu" && isWaitingDoctorApproval(s.status)) ||
      (filterStatus === "Terverifikasi" && s.status === "terverifikasi") ||
      (filterStatus === "Ditolak" && s.status === "ditolak");

    return matchSearch && matchesStatus;
  });

  const totalMenunggu = data.filter((s) => isWaitingDoctorApproval(s.status)).length;
  const totalTerverifikasi = data.filter((s) => s.status === "terverifikasi").length;
  const totalDitolak = data.filter((s) => s.status === "ditolak").length;

  const colSpan = isMahasiswa ? 7 : 6;

  return (
    <div style={{ marginBottom: 40 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          marginBottom: 16,
        }}
      >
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
          <h3
            style={{
              fontWeight: 800,
              fontSize: 16,
              margin: 0,
              color: "#111",
            }}
          >
            {isMahasiswa ? "Verifikasi Mahasiswa" : "Verifikasi Non Mahasiswa"}
          </h3>
          <p style={{ fontSize: 12, color: "#888", margin: 0 }}>
            {isMahasiswa
              ? "Surat sakit mahasiswa yang ditujukan kepada Anda"
              : "Surat sakit pasien umum yang ditujukan kepada Anda"}
          </p>
        </div>

        <div
          style={{
            marginLeft: "auto",
            backgroundColor: bgLight,
            color: accentColor,
            borderRadius: 8,
            padding: "4px 14px",
            fontWeight: 800,
            fontSize: 14,
          }}
        >
          {data.length} surat
        </div>
      </div>

      <div
        style={{
          display: "flex",
          gap: 12,
          marginBottom: 16,
          flexWrap: "wrap",
        }}
      >
        {[
          { label: "Menunggu", value: totalMenunggu, bg: "#fef3c7", color: "#92400e" },
          {
            label: "Terverifikasi",
            value: totalTerverifikasi,
            bg: "#d1fae5",
            color: "#065f46",
          },
          { label: "Ditolak", value: totalDitolak, bg: "#fee2e2", color: "#991b1b" },
        ].map(({ label, value, bg, color }) => (
          <div
            key={label}
            style={{
              backgroundColor: bg,
              borderRadius: 10,
              padding: "10px 18px",
              minWidth: 112,
            }}
          >
            <div
              style={{
                fontSize: 11,
                color,
                fontWeight: 700,
                marginBottom: 2,
              }}
            >
              {label}
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color }}>{value}</div>
          </div>
        ))}
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          marginBottom: 12,
        }}
      >
        <div style={{ position: "relative" }}>
          <Search
            size={14}
            color="#888"
            style={{
              position: "absolute",
              left: 12,
              top: "50%",
              transform: "translateY(-50%)",
            }}
          />
          <input
            placeholder={isMahasiswa ? "Cari nama atau NIM..." : "Cari nama atau email..."}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              padding: "8px 14px 8px 34px",
              border: "1px solid #d0d0d0",
              borderRadius: 8,
              fontSize: 13,
              outline: "none",
              width: 240,
              backgroundColor: "#fff",
            }}
          />
        </div>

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
            <Filter size={14} />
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
                minWidth: 150,
                overflow: "hidden",
              }}
            >
              {["Semua", "Menunggu", "Terverifikasi", "Ditolak"].map(
                (f, i, arr) => (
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
                      fontWeight: filterStatus === f ? 700 : 400,
                      borderBottom: i < arr.length - 1 ? "1px solid #f0f0f0" : "none",
                    }}
                  >
                    {f}
                  </div>
                )
              )}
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
            <tr
              style={{
                borderBottom: "2px solid #e0e0e0",
                backgroundColor: "#fafafa",
              }}
            >
              {[
                "Nama Pasien",
                ...(isMahasiswa ? ["NIM"] : []),
                "Periode",
                "Diagnosa",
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
                    fontWeight: 700,
                    fontSize: 12,
                    whiteSpace: "nowrap",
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
                  colSpan={colSpan}
                  style={{
                    textAlign: "center",
                    padding: "32px",
                    color: "#aaa",
                  }}
                >
                  Memuat data...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={colSpan}
                  style={{
                    textAlign: "center",
                    padding: "32px",
                    color: "#aaa",
                  }}
                >
                  {search || filterStatus !== "Semua"
                    ? "Tidak ada data yang sesuai filter"
                    : `Belum ada verifikasi ${
                        isMahasiswa ? "mahasiswa" : "non mahasiswa"
                      }`}
                </td>
              </tr>
            ) : (
              filtered.map((s) => {
                const key = `${s.tipe}-${s.id}`;
                const isOpen = openIds.includes(key);
                const currentProcessing = processingId.startsWith(key);

                return (
                  <Fragment key={key}>
                    <tr
                      style={{
                        borderBottom: isOpen ? "none" : "1px solid #f0f0f0",
                      }}
                      onMouseEnter={(e) =>
                        (e.currentTarget.style.backgroundColor = "#fafafa")
                      }
                      onMouseLeave={(e) =>
                        (e.currentTarget.style.backgroundColor = "")
                      }
                    >
                      <td style={{ padding: "11px 14px", fontWeight: 600 }}>
                        {s.nama_pasien}
                      </td>

                      {isMahasiswa && (
                        <td style={{ padding: "11px 14px", color: "#555" }}>
                          {s.nim || "-"}
                        </td>
                      )}

                      <td
                        style={{
                          padding: "11px 14px",
                          color: "#555",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {formatDate(s.tanggal_mulai)} - {formatDate(s.tanggal_selesai)}
                      </td>

                      <td
                        style={{
                          padding: "11px 14px",
                          color: "#555",
                          maxWidth: 150,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {s.diagnosa || "-"}
                      </td>

                      <td
                        style={{
                          padding: "11px 14px",
                          color: "#555",
                          maxWidth: 170,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {s.keluhan || "-"}
                      </td>

                      <td style={{ padding: "11px 14px" }}>
                        <StatusBadge status={s.status} />
                      </td>

                      <td style={{ padding: "11px 14px" }}>
                        <div
                          style={{
                            display: "flex",
                            gap: 8,
                            alignItems: "center",
                          }}
                        >
                          <button
                            onClick={() => onDetail(s)}
                            title="Detail"
                            style={{
                              background: "none",
                              border: "none",
                              cursor: "pointer",
                              padding: 0,
                            }}
                          >
                            <Eye size={17} color="#555" />
                          </button>

                          <button
                            onClick={() => {
                              setOpenIds((prev) =>
                                prev.includes(key)
                                  ? prev.filter((x) => x !== key)
                                  : [...prev, key]
                              );
                            }}
                            title="Expand"
                            style={{
                              background: "none",
                              border: "none",
                              cursor: "pointer",
                              padding: 0,
                            }}
                          >
                            {isOpen ? (
                              <ChevronUp size={17} color="#555" />
                            ) : (
                              <ChevronDown size={17} color="#555" />
                            )}
                          </button>

                          {isWaitingDoctorApproval(s.status) && (
                            <>
                              <button
                                disabled={currentProcessing}
                                onClick={() => onApprove(s)}
                                title="Setujui"
                                style={{
                                  background: "none",
                                  border: "none",
                                  cursor: currentProcessing
                                    ? "not-allowed"
                                    : "pointer",
                                  padding: 0,
                                }}
                              >
                                <Check
                                  size={17}
                                  color={currentProcessing ? "#9ad5d0" : TEAL}
                                />
                              </button>

                              <button
                                disabled={currentProcessing}
                                onClick={() => onReject(s)}
                                title="Tolak"
                                style={{
                                  background: "none",
                                  border: "none",
                                  cursor: currentProcessing
                                    ? "not-allowed"
                                    : "pointer",
                                  padding: 0,
                                }}
                              >
                                <X
                                  size={17}
                                  color={currentProcessing ? "#fca5a5" : "#ef4444"}
                                />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>

                    {isOpen && (
                      <tr>
                        <td
                          colSpan={colSpan}
                          style={{
                            padding: "0 14px 14px",
                            backgroundColor: "#fafafa",
                          }}
                        >
                          <div
                            style={{
                              border: "1px solid #e5e7eb",
                              borderRadius: 10,
                              padding: 14,
                              display: "grid",
                              gridTemplateColumns:
                                "repeat(auto-fit, minmax(180px, 1fr))",
                              gap: "12px 18px",
                            }}
                          >
                            <InfoBox label="Tindakan" value={s.tindakan} />
                            <InfoBox label="Keterangan" value={s.keterangan} />
                            <InfoBox label="Dokter" value={s.nama_dokter} />
                            <InfoBox
                              label="Dibuat"
                              value={formatDateTime(s.created_at)}
                            />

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
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function VerifikasiSection({
  list,
  loading,
  profileId,
  profileName,
  onRefresh,
}: {
  list: SuratSakitItem[];
  loading: boolean;
  profileId: number;
  profileName: string;
  onRefresh: () => void;
}) {
  const [detail, setDetail] = useState<SuratSakitItem | null>(null);
  const [processingId, setProcessingId] = useState("");

  const isOwnedByCurrentDoctor = (item?: SuratSakitItem) => {
    if (!item) return false;

    const byId =
      profileId > 0 &&
      typeof item.dokter_id === "number" &&
      Number(item.dokter_id) === profileId;

    const byName =
      !!normalizeName(profileName) &&
      normalizeName(item.nama_dokter) === normalizeName(profileName);

    return byId || byName;
  };

  const updateStatus = async (
    item: SuratSakitItem,
    status: "terverifikasi" | "ditolak"
  ) => {
    if (!isOwnedByCurrentDoctor(item)) {
      alert("Anda tidak memiliki akses untuk memverifikasi surat ini.");
      return;
    }

    const url =
      item.tipe === "umum"
        ? `${BACKEND_URL}/api/web/surat-sakit-umum/${item.id}/verifikasi`
        : `${BACKEND_URL}/api/web/surat-sakit/${item.id}/verifikasi`;

    setProcessingId(`${item.tipe}-${item.id}-${status}`);

    try {
      const res = await fetch(url, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ status }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const message = data?.message || "Gagal memproses surat sakit.";
        const detail = data?.detail ? `\n\nDetail: ${data.detail}` : "";
        console.error("update status surat sakit failed:", data);
        alert(`${message}${detail}`);
        return;
      }

      setDetail(null);
      onRefresh();
    } catch (err) {
      console.error("update status surat sakit error:", err);
      alert("Tidak dapat terhubung ke server.");
    } finally {
      setProcessingId("");
    }
  };

  const mahasiswaList = useMemo(
    () => list.filter((s) => s.tipe === "mahasiswa"),
    [list]
  );

  const umumList = useMemo(
    () => list.filter((s) => s.tipe === "umum"),
    [list]
  );

  const totalPending = list.filter((s) => isWaitingDoctorApproval(s.status)).length;

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          marginBottom: 16,
        }}
      >
        <div>
          <h2
            style={{
              fontWeight: 800,
              fontSize: 22,
              margin: "0 0 4px",
              color: "#111",
            }}
          >
            Verifikasi Surat Sakit
          </h2>
          <p style={{ color: "#888", fontSize: 13, margin: 0 }}>
            Menampilkan surat sakit yang ditujukan kepada dokter yang sedang login.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {totalPending > 0 && (
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                backgroundColor: "#fef3c7",
                color: "#92400e",
                borderRadius: 999,
                padding: "5px 12px",
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              <Clock3 size={13} />
              {totalPending} menunggu
            </div>
          )}
        </div>
      </div>

      <VerifikasiTable
        data={mahasiswaList}
        loading={loading}
        isMahasiswa={true}
        onDetail={setDetail}
        onApprove={(item) => updateStatus(item, "terverifikasi")}
        onReject={(item) => updateStatus(item, "ditolak")}
        processingId={processingId}
      />

      <div style={{ height: 1, backgroundColor: "#e0e0e0", marginBottom: 28 }} />

      <VerifikasiTable
        data={umumList}
        loading={loading}
        isMahasiswa={false}
        onDetail={setDetail}
        onApprove={(item) => updateStatus(item, "terverifikasi")}
        onReject={(item) => updateStatus(item, "ditolak")}
        processingId={processingId}
      />

      {detail && (
        <ModalDetail
          item={detail}
          onClose={() => setDetail(null)}
          processing={!!processingId}
          onApprove={() => updateStatus(detail, "terverifikasi")}
          onReject={() => updateStatus(detail, "ditolak")}
        />
      )}
    </div>
  );
}
