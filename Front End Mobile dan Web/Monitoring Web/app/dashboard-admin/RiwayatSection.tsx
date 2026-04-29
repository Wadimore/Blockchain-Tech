"use client";

import { useState, useEffect } from "react";
import { X, Plus } from "lucide-react";

const TEAL = "#4db6ac";
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function getToken(): string {
  if (typeof document === "undefined") return "";
  return document.cookie.split("; ").find((r) => r.startsWith("token="))?.split("=")[1] || "";
}

// ── TYPES ─────────────────────────────────────────────────────────────────────
interface RekamMedisRow {
  id: string | number;
  user_id?: number;
  pasien_umum_id?: number;
  dokter_id?: number;
  nama: string;
  nama_dokter?: string;
  nim?: string;
  alamat?: string;
  fakultas?: string;
  jurusan?: string;
  tanggal: string;
  keluhan: string;
  diagnosa: string;
  tindakan: string;
  catatan: string;
  tipe: "Mahasiswa" | "Non Mahasiswa";
}

type RekamMedisApiRow = Partial<RekamMedisRow> & {
  id?: string | number;
  pasien_id?: string | number;
  nama_pasien?: string;
  name?: string;
  riwayat?: string;
  email_pasien?: string;
};

const safeText = (value: unknown): string => (value === null || value === undefined ? "" : String(value));
const displayName = (row: RekamMedisApiRow): string =>
  safeText(row.nama) || safeText(row.nama_pasien) || safeText(row.name) || "-";
const formatDate = (value: unknown): string => {
  const text = safeText(value);
  if (!text) return "-";
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

interface MahasiswaOption {
  id: number;
  nama: string;
  nim: string;
}

interface PasienUmumOption {
  id: number;
  nama: string;
}

interface DokterOption {
  id: number;
  name: string;
  email?: string;
}

// ── STYLES ────────────────────────────────────────────────────────────────────
const overlayStyle: React.CSSProperties = {
  position: "fixed",
  inset: 0,
  backgroundColor: "rgba(0,0,0,0.35)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 9999,
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "8px 10px",
  border: "1px solid #d0d0d0",
  borderRadius: 6,
  fontSize: 13,
  outline: "none",
  boxSizing: "border-box",
  backgroundColor: "#f9f9f9",
};

const labelStyle: React.CSSProperties = {
  fontSize: 12,
  color: "#555",
  marginBottom: 4,
  display: "block",
  fontWeight: 500,
};

function TipeBadge({ tipe }: { tipe: "Mahasiswa" | "Non Mahasiswa" }) {
  const isMhs = tipe === "Mahasiswa";
  return (
    <span
      style={{
        backgroundColor: isMhs ? "#eff6ff" : "#fff7ed",
        color: isMhs ? "#3b82f6" : "#f97316",
        borderRadius: 999,
        padding: "3px 12px",
        fontSize: 11,
        fontWeight: 600,
        border: `1px solid ${isMhs ? "#bfdbfe" : "#fed7aa"}`,
      }}
    >
      {tipe}
    </span>
  );
}

// ── DROPDOWN COMPONENT ────────────────────────────────────────────────────────
function Dropdown({
  label,
  value,
  options,
  onSelect,
  placeholder,
}: {
  label: string;
  value: string;
  options: { id: number; label: string }[];
  onSelect: (id: number) => void;
  placeholder: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.id === Number(value));

  return (
    <div>
      <label style={labelStyle}>{label}</label>
      <div style={{ position: "relative" }}>
        <div
          onClick={() => setOpen(!open)}
          style={{
            ...inputStyle,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <span style={{ color: selected ? "#111" : "#aaa" }}>
            {selected?.label || placeholder}
          </span>
          <span style={{ fontSize: 10, color: "#888" }}>▼</span>
        </div>

        {open && (
          <div
            style={{
              position: "absolute",
              top: "100%",
              left: 0,
              right: 0,
              backgroundColor: "#fff",
              border: "1px solid #d0d0d0",
              borderRadius: 6,
              zIndex: 200,
              boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
              maxHeight: 160,
              overflowY: "auto",
            }}
          >
            {options.length === 0 ? (
              <div style={{ padding: "10px 12px", fontSize: 12, color: "#aaa" }}>
                Tidak ada data
              </div>
            ) : (
              options.map((o) => (
                <div
                  key={o.id}
                  onClick={() => {
                    onSelect(o.id);
                    setOpen(false);
                  }}
                  style={{
                    padding: "8px 12px",
                    cursor: "pointer",
                    fontSize: 13,
                    borderBottom: "1px solid #f0f0f0",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#f5f5f5")}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#fff")}
                >
                  {o.label}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ── MODAL TAMBAH ──────────────────────────────────────────────────────────────
function ModalTambah({
  mahasiswaList,
  pasienUmumList,
  dokterList,
  onClose,
  onSaved,
}: {
  mahasiswaList: MahasiswaOption[];
  pasienUmumList: PasienUmumOption[];
  dokterList: DokterOption[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [tipe, setTipe] = useState<"mahasiswa" | "umum">("mahasiswa");
  const [pasienId, setPasienId] = useState<number | null>(null);
  const [dokterId, setDokterId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [form, setForm] = useState({
    tanggal: "",
    keluhan: "",
    diagnosa: "",
    tindakan: "",
    catatan: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const resetByType = (nextType: "mahasiswa" | "umum") => {
    setTipe(nextType);
    setPasienId(null);
    setDokterId(null);
    setErrorMsg("");
  };

  const handleSave = async () => {
    if (!pasienId) {
      setErrorMsg("Pasien wajib dipilih");
      return;
    }
    if (!dokterId) {
      setErrorMsg("Dokter wajib dipilih");
      return;
    }
    if (!form.tanggal) {
      setErrorMsg("Tanggal wajib diisi");
      return;
    }
    if (!form.diagnosa) {
      setErrorMsg("Diagnosa wajib diisi");
      return;
    }

    setSaving(true);
    setErrorMsg("");

    try {
      const endpoint =
        tipe === "mahasiswa"
          ? `${API_URL}/api/web/rekam-medis`
          : `${API_URL}/api/web/rekam-medis-umum`;

      const body =
        tipe === "mahasiswa"
          ? {
              user_id: pasienId,
              dokter_id: dokterId,
              ...form,
            }
          : {
              pasien_umum_id: pasienId,
              dokter_id: dokterId,
              ...form,
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify(body),
      });

      const data = await res.json().catch(() => null);

      if (res.ok && data?.success) {
        onSaved();
        onClose();
      } else {
        setErrorMsg(data?.message || "Gagal menyimpan");
      }
    } catch {
      setErrorMsg("Tidak dapat terhubung ke server");
    } finally {
      setSaving(false);
    }
  };

  const pasienOptions =
    tipe === "mahasiswa"
      ? mahasiswaList.map((m) => ({
          id: m.id,
          label: `${m.nama} — ${m.nim}`,
        }))
      : pasienUmumList.map((p) => ({
          id: p.id,
          label: p.nama,
        }));

  const dokterOptions = dokterList.map((d) => ({
    id: d.id,
    label: d.email ? `${d.name} — ${d.email}` : d.name,
  }));

  return (
    <div style={overlayStyle}>
      <div
        style={{
          backgroundColor: "#fff",
          borderRadius: 12,
          padding: "28px 32px",
          width: 600,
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

        <h3 style={{ fontWeight: 700, fontSize: 17, margin: "0 0 20px", color: "#111" }}>
          Tambah Rekam Medis
        </h3>

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["mahasiswa", "umum"] as const).map((t) => (
            <button
              key={t}
              onClick={() => resetByType(t)}
              style={{
                padding: "6px 18px",
                borderRadius: 999,
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
                border: "none",
                backgroundColor: tipe === t ? TEAL : "#f0f0f0",
                color: tipe === t ? "#fff" : "#555",
              }}
            >
              {t === "mahasiswa" ? "Mahasiswa" : "Non Mahasiswa"}
            </button>
          ))}
        </div>

        {errorMsg && (
          <div
            style={{
              backgroundColor: "#fef2f2",
              border: "1px solid #fecaca",
              borderRadius: 8,
              padding: "8px 14px",
              marginBottom: 16,
              fontSize: 12,
              color: "#dc2626",
            }}
          >
            {errorMsg}
          </div>
        )}

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "14px 24px",
            marginBottom: 20,
          }}
        >
          <Dropdown
            label={tipe === "mahasiswa" ? "Nama Mahasiswa" : "Nama Pasien"}
            value={pasienId?.toString() || ""}
            options={pasienOptions}
            onSelect={setPasienId}
            placeholder="Pilih Pasien"
          />

          <div>
            <label style={labelStyle}>Tanggal Pemeriksaan</label>
            <input
              name="tanggal"
              type="date"
              style={inputStyle}
              value={form.tanggal}
              onChange={handleChange}
            />
          </div>

          <div style={{ gridColumn: "1 / -1" }}>
            <Dropdown
              label="Dokter Pemeriksa"
              value={dokterId?.toString() || ""}
              options={dokterOptions}
              onSelect={setDokterId}
              placeholder="Pilih Dokter"
            />
          </div>

          <div style={{ gridColumn: "1 / -1" }}>
            <label style={labelStyle}>Keluhan</label>
            <input
              name="keluhan"
              style={inputStyle}
              value={form.keluhan}
              onChange={handleChange}
              placeholder="Keluhan pasien..."
            />
          </div>

          <div style={{ gridColumn: "1 / -1" }}>
            <label style={labelStyle}>
              Diagnosa <span style={{ color: "#dc2626" }}>*</span>
            </label>
            <input
              name="diagnosa"
              style={inputStyle}
              value={form.diagnosa}
              onChange={handleChange}
              placeholder="Diagnosa dokter..."
            />
          </div>

          <div style={{ gridColumn: "1 / -1" }}>
            <label style={labelStyle}>Tindakan</label>
            <input
              name="tindakan"
              style={inputStyle}
              value={form.tindakan}
              onChange={handleChange}
              placeholder="Tindakan yang diberikan..."
            />
          </div>

          <div style={{ gridColumn: "1 / -1" }}>
            <label style={labelStyle}>Catatan</label>
            <input
              name="catatan"
              style={inputStyle}
              value={form.catatan}
              onChange={handleChange}
              placeholder="Catatan tambahan..."
            />
          </div>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <button
            onClick={handleSave}
            disabled={saving}
            style={{
              backgroundColor: saving ? "#9ad5d0" : TEAL,
              color: "#fff",
              border: "none",
              borderRadius: 8,
              padding: "10px 28px",
              fontWeight: 600,
              fontSize: 14,
              cursor: saving ? "not-allowed" : "pointer",
            }}
          >
            {saving ? "Menyimpan..." : "Simpan"}
          </button>
          <button
            onClick={onClose}
            disabled={saving}
            style={{
              backgroundColor: "#fff",
              color: "#333",
              border: "1px solid #d0d0d0",
              borderRadius: 8,
              padding: "10px 24px",
              fontWeight: 600,
              fontSize: 14,
              cursor: "pointer",
            }}
          >
            Batal
          </button>
        </div>
      </div>
    </div>
  );
}

// ── MAIN COMPONENT ────────────────────────────────────────────────────────────
export default function RiwayatSection() {
  const [riwayat, setRiwayat] = useState<RekamMedisRow[]>([]);
  const [mahasiswaList, setMahasiswaList] = useState<MahasiswaOption[]>([]);
  const [pasienUmumList, setPasienUmumList] = useState<PasienUmumOption[]>([]);
  const [dokterList, setDokterList] = useState<DokterOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [filterTipe, setFilterTipe] = useState<"Semua" | "Mahasiswa" | "Non Mahasiswa">("Semua");

  const fetchAll = async () => {
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${getToken()}` };

      const [resMhs, resUmum, resMhsList, resPasienUmum, resDokter] = await Promise.all([
        fetch(`${API_URL}/api/web/rekam-medis`, { headers }),
        fetch(`${API_URL}/api/web/rekam-medis-umum`, { headers }),
        fetch(`${API_URL}/api/web/mahasiswa`, { headers }),
        fetch(`${API_URL}/api/web/pasien-umum`, { headers }),
        fetch(`${API_URL}/api/web/dokter-list`, { headers }),
      ]);

      const [dataMhs, dataUmum, dataMhsList, dataPasienUmum, dataDokter] = await Promise.all([
        resMhs.json().catch(() => ({ data: [] })),
        resUmum.json().catch(() => ({ data: [] })),
        resMhsList.json().catch(() => ({ data: [] })),
        resPasienUmum.json().catch(() => ({ data: [] })),
        resDokter.json().catch(() => ({ data: [] })),
      ]);

      const mhsRows: RekamMedisRow[] = (dataMhs.data ?? []).map((r: RekamMedisApiRow) => ({
        ...(r as RekamMedisRow),
        id: safeText(r.id),
        nama: displayName(r),
        tanggal: safeText(r.tanggal),
        keluhan: safeText(r.keluhan),
        diagnosa: safeText(r.diagnosa),
        tindakan: safeText(r.tindakan),
        catatan: safeText(r.catatan),
        tipe: "Mahasiswa" as const,
      }));

      const umumRows: RekamMedisRow[] = (dataUmum.data ?? []).map((r: RekamMedisApiRow) => ({
        ...(r as RekamMedisRow),
        id: safeText(r.id || r.pasien_id),
        pasien_umum_id: Number(r.pasien_umum_id || r.pasien_id || r.id) || undefined,
        nama: displayName(r),
        tanggal: safeText(r.tanggal),
        keluhan: safeText(r.keluhan),
        diagnosa: safeText(r.diagnosa || r.riwayat),
        tindakan: safeText(r.tindakan),
        catatan: safeText(r.catatan),
        tipe: "Non Mahasiswa" as const,
      }));

      setRiwayat(
        [...mhsRows, ...umumRows].sort((a, b) => {
          const timeA = new Date(a.tanggal).getTime() || 0;
          const timeB = new Date(b.tanggal).getTime() || 0;
          return timeB - timeA;
        })
      );

      setMahasiswaList(
        (dataMhsList.data ?? []).map((m: { id: number; nama: string; nim: string }) => ({
          id: m.id,
          nama: m.nama,
          nim: m.nim || "-",
        }))
      );

      setPasienUmumList(
        (dataPasienUmum.data ?? []).map((p: { id: number; nama: string }) => ({
          id: p.id,
          nama: p.nama,
        }))
      );

      setDokterList(Array.isArray(dataDokter.data) ? dataDokter.data : []);
    } catch (err) {
      console.error("fetchAll riwayat error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const filtered = riwayat.filter(
    (r) => filterTipe === "Semua" || r.tipe === filterTipe
  );

  return (
    <div>
      <h2 style={{ fontWeight: 700, fontSize: 22, margin: "0 0 4px", color: "#111" }}>
        Riwayat Pemeriksaan Terbaru
      </h2>
      <p style={{ color: "#888", fontSize: 13, marginBottom: 20 }}>
        Menampilkan seluruh riwayat mahasiswa dan non mahasiswa dari database.
      </p>

      <button
        onClick={() => setShowModal(true)}
        style={{
          backgroundColor: TEAL,
          color: "#fff",
          border: "none",
          borderRadius: 8,
          padding: "9px 18px",
          fontWeight: 600,
          fontSize: 13,
          cursor: "pointer",
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          marginBottom: 20,
        }}
      >
        <Plus size={15} /> Tambah Rekam Medis
      </button>

      <div style={{ display: "flex", gap: 8, marginBottom: 20, alignItems: "center" }}>
        <span style={{ fontSize: 12, color: "#888", fontWeight: 500 }}>Tipe:</span>
        {(["Semua", "Mahasiswa", "Non Mahasiswa"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setFilterTipe(t)}
            style={{
              padding: "5px 14px",
              borderRadius: 999,
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
              border: "none",
              backgroundColor: filterTipe === t ? TEAL : "#f0f0f0",
              color: filterTipe === t ? "#fff" : "#555",
            }}
          >
            {t}
          </button>
        ))}
      </div>

      <div
        style={{
          backgroundColor: "#fff",
          border: "1px solid #e0e0e0",
          borderRadius: 12,
          overflow: "hidden",
        }}
      >
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: "2px solid #e0e0e0", backgroundColor: "#fafafa" }}>
                {["Nama Pasien", "NIM / ID", "Tanggal", "Keluhan", "Diagnosa", "Dokter", "Tipe"].map((h) => (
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
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", padding: "40px", color: "#aaa" }}>
                    Memuat data...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", padding: "40px", color: "#aaa" }}>
                    Tidak ada riwayat pemeriksaan
                  </td>
                </tr>
              ) : (
                filtered.map((r, index) => (
                  <tr
                    key={`${r.tipe}-${r.id || r.pasien_umum_id || index}`}
                    style={{ borderBottom: "1px solid #f0f0f0" }}
                    onMouseEnter={(e) =>
                      ((e.currentTarget as HTMLTableRowElement).style.backgroundColor = "#fafffe")
                    }
                    onMouseLeave={(e) =>
                      ((e.currentTarget as HTMLTableRowElement).style.backgroundColor = "transparent")
                    }
                  >
                    <td style={{ padding: "12px 16px", fontWeight: 500 }}>{r.nama}</td>
                    <td style={{ padding: "12px 16px", color: "#555", fontSize: 12 }}>
                      {r.tipe === "Mahasiswa" ? r.nim || "-" : `UM-${r.pasien_umum_id ?? "-"}`}
                    </td>
                    <td style={{ padding: "12px 16px", color: "#555", whiteSpace: "nowrap" }}>
                      {formatDate(r.tanggal)}
                    </td>
                    <td
                      style={{
                        padding: "12px 16px",
                        color: "#555",
                        maxWidth: 140,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {r.keluhan || "-"}
                    </td>
                    <td
                      style={{
                        padding: "12px 16px",
                        color: "#555",
                        maxWidth: 140,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {r.diagnosa || "-"}
                    </td>
                    <td style={{ padding: "12px 16px", color: "#555" }}>
                      {r.nama_dokter || "-"}
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <TipeBadge tipe={r.tipe} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <ModalTambah
          mahasiswaList={mahasiswaList}
          pasienUmumList={pasienUmumList}
          dokterList={dokterList}
          onClose={() => setShowModal(false)}
          onSaved={fetchAll}
        />
      )}
    </div>
  );
}
