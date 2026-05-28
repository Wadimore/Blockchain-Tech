"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Eye,
  Filter,
  GraduationCap,
  Plus,
  Search,
  UserRound,
  X,
} from "lucide-react";
import { useSocket } from "../hooks/useSocket";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const TEAL = "#4db6ac";
const BLUE = "#3b82f6";
const ORANGE = "#f97316";

function getToken(): string {
  if (typeof document === "undefined") return "";
  return (
    document.cookie
      .split("; ")
      .find((r) => r.startsWith("token="))
      ?.split("=")[1] || ""
  );
}

interface RekamMedisRow {
  id: string | number;
  user_id?: number;
  pasien_umum_id?: number;
  dokter_id?: number;
  nama: string;
  nama_pasien?: string;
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

interface MahasiswaOption {
  id: number;
  nama: string;
  nim: string;
}

interface PasienUmumOption {
  id: number;
  nama: string;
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
  fontWeight: 600,
};

function TipeBadge({ tipe }: { tipe: "Mahasiswa" | "Non Mahasiswa" }) {
  const isMhs = tipe === "Mahasiswa";
  return (
    <span
      style={{
        backgroundColor: isMhs ? "#eff6ff" : "#fff7ed",
        color: isMhs ? BLUE : ORANGE,
        borderRadius: 999,
        padding: "3px 12px",
        fontSize: 11,
        fontWeight: 700,
        border: `1px solid ${isMhs ? "#bfdbfe" : "#fed7aa"}`,
        whiteSpace: "nowrap",
      }}
    >
      {tipe}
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

function SearchableDropdown({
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
  const [keyword, setKeyword] = useState("");

  const selected = options.find((o) => o.id === Number(value));

  const filteredOptions = options.filter((o) =>
    o.label.toLowerCase().includes(keyword.toLowerCase())
  );

  const handleSelect = (id: number) => {
    onSelect(id);
    setOpen(false);
    setKeyword("");
  };

  return (
    <div>
      <label style={labelStyle}>{label}</label>

      <div style={{ position: "relative" }}>
        <div
          onClick={() => setOpen(true)}
          style={{
            ...inputStyle,
            cursor: "text",
            display: "flex",
            alignItems: "center",
            gap: 8,
            backgroundColor: "#fff",
          }}
        >
          <input
            value={open ? keyword : selected?.label || ""}
            onChange={(e) => {
              setKeyword(e.target.value);
              setOpen(true);
            }}
            onFocus={() => {
              setOpen(true);
              setKeyword("");
            }}
            placeholder={selected ? selected.label : placeholder}
            style={{
              border: "none",
              outline: "none",
              background: "transparent",
              flex: 1,
              fontSize: 13,
              color: "#111",
              minWidth: 0,
            }}
          />

          {selected && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelect(0);
                setKeyword("");
                setOpen(false);
              }}
              style={{
                border: "none",
                background: "transparent",
                color: "#999",
                cursor: "pointer",
                fontSize: 15,
                lineHeight: 1,
                padding: 0,
              }}
              title="Hapus pilihan"
            >
              ×
            </button>
          )}

          <span style={{ fontSize: 10, color: "#888" }}>▼</span>
        </div>

        {open && (
          <>
            <div
              onClick={() => {
                setOpen(false);
                setKeyword("");
              }}
              style={{
                position: "fixed",
                inset: 0,
                zIndex: 190,
                background: "transparent",
              }}
            />

            <div
              style={{
                position: "absolute",
                top: "calc(100% + 4px)",
                left: 0,
                right: 0,
                backgroundColor: "#fff",
                border: "1px solid #d0d0d0",
                borderRadius: 8,
                zIndex: 200,
                boxShadow: "0 8px 22px rgba(0,0,0,0.12)",
                maxHeight: 220,
                overflowY: "auto",
              }}
            >
              {filteredOptions.length === 0 ? (
                <div
                  style={{
                    padding: "12px 14px",
                    fontSize: 12,
                    color: "#aaa",
                  }}
                >
                  Pasien tidak ditemukan
                </div>
              ) : (
                filteredOptions.map((o) => (
                  <div
                    key={o.id}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handleSelect(o.id)}
                    style={{
                      padding: "10px 12px",
                      cursor: "pointer",
                      fontSize: 13,
                      borderBottom: "1px solid #f0f0f0",
                      backgroundColor:
                        Number(value) === o.id ? "#e8f5f3" : "#fff",
                      color: "#222",
                    }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.backgroundColor = "#f5f5f5")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.backgroundColor =
                        Number(value) === o.id ? "#e8f5f3" : "#fff")
                    }
                  >
                    {o.label}
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function ModalTambah({
  mahasiswaList,
  pasienUmumList,
  doctorId,
  doctorName,
  onClose,
  onSaved,
}: {
  mahasiswaList: MahasiswaOption[];
  pasienUmumList: PasienUmumOption[];
  doctorId: number;
  doctorName: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [tipe, setTipe] = useState<"mahasiswa" | "umum">("mahasiswa");
  const [pasienId, setPasienId] = useState<number | null>(null);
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
    setErrorMsg("");
  };

  const handleSave = async () => {
    if (!pasienId) return setErrorMsg("Pasien wajib dipilih.");
    if (!doctorId) return setErrorMsg("Profil dokter belum terbaca. Silakan refresh halaman.");
    if (!form.tanggal) return setErrorMsg("Tanggal wajib diisi.");
    if (!form.keluhan) return setErrorMsg("Keluhan wajib diisi.");
    if (!form.diagnosa) return setErrorMsg("Diagnosa wajib diisi.");

    setSaving(true);
    setErrorMsg("");

    try {
      const endpoint =
        tipe === "mahasiswa"
          ? `${API_URL}/api/web/rekam-medis`
          : `${API_URL}/api/web/rekam-medis-umum`;

      const body =
        tipe === "mahasiswa"
          ? { user_id: pasienId, dokter_id: doctorId, ...form }
          : { pasien_umum_id: pasienId, dokter_id: doctorId, ...form };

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
        setErrorMsg(data?.message || "Gagal menyimpan rekam medis.");
      }
    } catch {
      setErrorMsg("Tidak dapat terhubung ke server.");
    } finally {
      setSaving(false);
    }
  };

  const pasienOptions =
    tipe === "mahasiswa"
      ? mahasiswaList.map((m) => ({ id: m.id, label: `${m.nama} — ${m.nim}` }))
      : pasienUmumList.map((p) => ({ id: p.id, label: p.nama }));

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
          style={{ position: "absolute", top: 14, right: 14, background: "none", border: "none", cursor: "pointer", color: "#666" }}
        >
          <X size={18} />
        </button>

        <h3 style={{ fontWeight: 800, fontSize: 18, margin: "0 0 4px", color: "#111" }}>
          Tambah Keluhan / Rekam Medis
        </h3>
        <p style={{ margin: "0 0 20px", fontSize: 12, color: "#777" }}>
          Dokter pemeriksa otomatis: <strong>{doctorName || "Dokter login"}</strong>
        </p>

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["mahasiswa", "umum"] as const).map((t) => (
            <button
              key={t}
              onClick={() => resetByType(t)}
              style={{
                padding: "6px 18px",
                borderRadius: 999,
                fontSize: 13,
                fontWeight: 700,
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

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px 24px", marginBottom: 20 }}>
          <SearchableDropdown
            label={tipe === "mahasiswa" ? "Nama Mahasiswa" : "Nama Pasien"}
            value={pasienId?.toString() || ""}
            options={pasienOptions}
            onSelect={(id) => setPasienId(id || null)}
            placeholder="Pilih Pasien"
          />

          <div>
            <label style={labelStyle}>Tanggal Pemeriksaan</label>
            <input name="tanggal" type="date" style={inputStyle} value={form.tanggal} onChange={handleChange} />
          </div>

          <div style={{ gridColumn: "1 / -1" }}>
            <label style={labelStyle}>Keluhan</label>
            <input name="keluhan" style={inputStyle} value={form.keluhan} onChange={handleChange} placeholder="Keluhan pasien..." />
          </div>

          <div style={{ gridColumn: "1 / -1" }}>
            <label style={labelStyle}>
              Diagnosa <span style={{ color: "#dc2626" }}>*</span>
            </label>
            <input name="diagnosa" style={inputStyle} value={form.diagnosa} onChange={handleChange} placeholder="Diagnosa dokter..." />
          </div>

          <div style={{ gridColumn: "1 / -1" }}>
            <label style={labelStyle}>Tindakan</label>
            <input name="tindakan" style={inputStyle} value={form.tindakan} onChange={handleChange} placeholder="Tindakan yang diberikan..." />
          </div>

          <div style={{ gridColumn: "1 / -1" }}>
            <label style={labelStyle}>Catatan</label>
            <input name="catatan" style={inputStyle} value={form.catatan} onChange={handleChange} placeholder="Catatan tambahan..." />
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
              fontWeight: 700,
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
              fontWeight: 700,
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

function ModalDetail({ item, onClose }: { item: RekamMedisRow; onClose: () => void }) {
  const isMahasiswa = item.tipe === "Mahasiswa";
  const rows = [
    { label: "Tipe Pasien", value: item.tipe },
    { label: "Nama Lengkap", value: item.nama },
    ...(isMahasiswa
      ? [
          { label: "NIM", value: item.nim },
          { label: "Fakultas", value: item.fakultas },
          { label: "Jurusan", value: item.jurusan },
        ]
      : [{ label: "ID Pasien", value: item.pasien_umum_id ? `UM-${item.pasien_umum_id}` : "-" }]),
    { label: "Tanggal Pemeriksaan", value: new Date(item.tanggal).toLocaleDateString("id-ID") },
    { label: "Keluhan", value: item.keluhan },
    { label: "Diagnosa", value: item.diagnosa },
    { label: "Tindakan", value: item.tindakan },
    { label: "Catatan", value: item.catatan },
    { label: "Dokter", value: item.nama_dokter },
  ];

  return (
    <div style={overlayStyle}>
      <div style={{ backgroundColor: "#fff", borderRadius: 12, padding: "28px 32px", width: 580, position: "relative", boxShadow: "0 8px 32px rgba(0,0,0,0.18)", maxHeight: "90vh", overflowY: "auto" }}>
        <button onClick={onClose} style={{ position: "absolute", top: 14, right: 14, background: "none", border: "none", cursor: "pointer", color: "#666" }}>
          <X size={18} />
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
          <div style={{ width: 38, height: 38, borderRadius: 9, backgroundColor: isMahasiswa ? "#dbeafe" : "#fff7ed", display: "flex", alignItems: "center", justifyContent: "center" }}>
            {isMahasiswa ? <GraduationCap size={19} color={BLUE} /> : <UserRound size={19} color={ORANGE} />}
          </div>
          <div>
            <h3 style={{ fontWeight: 800, fontSize: 17, margin: 0, color: "#111" }}>
              Detail Keluhan / Rekam Medis
            </h3>
            <span style={{ fontSize: 11, color: isMahasiswa ? BLUE : ORANGE, fontWeight: 700 }}>
              {item.tipe}
            </span>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px 24px" }}>
          {rows.map(({ label, value }) => (
            <InfoBox key={label} label={label} value={String(value || "-")} />
          ))}
        </div>
      </div>
    </div>
  );
}

function RiwayatTable({
  data,
  loading,
  isMahasiswa,
  onDetail,
}: {
  data: RekamMedisRow[];
  loading: boolean;
  isMahasiswa: boolean;
  onDetail: (item: RekamMedisRow) => void;
}) {
  const [search, setSearch] = useState("");
  const [showFilter, setShowFilter] = useState(false);
  const [filterMode, setFilterMode] = useState("Terbaru");

  const accentColor = isMahasiswa ? BLUE : ORANGE;
  const bgLight = isMahasiswa ? "#dbeafe" : "#fff7ed";

  const sorted = [...data].sort((a, b) => {
    if (filterMode === "Terlama") {
      return new Date(a.tanggal).getTime() - new Date(b.tanggal).getTime();
    }
    return new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime();
  });

  const filtered = sorted.filter((r) => {
    const q = search.toLowerCase();
    const nama = (r.nama || "").toLowerCase();
    return isMahasiswa
      ? nama.includes(q) || (r.nim || "").toLowerCase().includes(q)
      : nama.includes(q) || String(r.pasien_umum_id || "").includes(q);
  });

  const bulanIni = data.filter((r) => {
    const d = new Date(r.tanggal);
    const now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;

  const colSpan = isMahasiswa ? 7 : 6;

  return (
    <div style={{ marginBottom: 40 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
        <div style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: bgLight, display: "flex", alignItems: "center", justifyContent: "center" }}>
          {isMahasiswa ? <GraduationCap size={20} color={accentColor} /> : <UserRound size={20} color={accentColor} />}
        </div>
        <div>
          <h3 style={{ fontWeight: 800, fontSize: 16, margin: 0, color: "#111" }}>
            {isMahasiswa ? "Riwayat Mahasiswa" : "Riwayat Non Mahasiswa"}
          </h3>
          <p style={{ fontSize: 12, color: "#888", margin: 0 }}>
            {isMahasiswa ? "Keluhan dan rekam medis mahasiswa" : "Keluhan dan rekam medis pasien umum"}
          </p>
        </div>
        <div style={{ marginLeft: "auto", backgroundColor: bgLight, color: accentColor, borderRadius: 8, padding: "4px 14px", fontWeight: 800, fontSize: 14 }}>
          {data.length} riwayat
        </div>
      </div>

      <div style={{ display: "flex", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
        <div style={{ backgroundColor: "#e8f5f3", borderRadius: 10, padding: "10px 18px", minWidth: 112 }}>
          <div style={{ fontSize: 11, color: "#2f756f", fontWeight: 700, marginBottom: 2 }}>Total</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#2f756f" }}>{data.length}</div>
        </div>
        <div style={{ backgroundColor: "#fef3c7", borderRadius: 10, padding: "10px 18px", minWidth: 112 }}>
          <div style={{ fontSize: 11, color: "#92400e", fontWeight: 700, marginBottom: 2 }}>Bulan Ini</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#92400e" }}>{bulanIni}</div>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
        <div style={{ position: "relative" }}>
          <Search size={14} color="#888" style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }} />
          <input
            placeholder={isMahasiswa ? "Cari nama atau NIM..." : "Cari nama atau ID pasien..."}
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
            {filterMode}
          </button>

          {showFilter && (
            <div style={{ position: "absolute", top: "110%", left: 0, backgroundColor: "#fff", border: "1px solid #e0e0e0", borderRadius: 8, boxShadow: "0 4px 12px rgba(0,0,0,0.1)", zIndex: 100, minWidth: 120, overflow: "hidden" }}>
              {["Terbaru", "Terlama"].map((f, i, arr) => (
                <div
                  key={f}
                  onClick={() => {
                    setFilterMode(f);
                    setShowFilter(false);
                  }}
                  style={{
                    padding: "10px 16px",
                    fontSize: 13,
                    cursor: "pointer",
                    backgroundColor: filterMode === f ? TEAL : "#fff",
                    color: filterMode === f ? "#fff" : "#333",
                    fontWeight: filterMode === f ? 700 : 400,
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

      <div style={{ backgroundColor: "#fff", border: `1px solid ${bgLight}`, borderTop: `3px solid ${accentColor}`, borderRadius: 12, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: "2px solid #e0e0e0", backgroundColor: "#fafafa" }}>
              {[
                "Nama Pasien",
                ...(isMahasiswa ? ["NIM"] : []),
                "Tanggal",
                "Keluhan",
                "Diagnosa",
                "Tindakan",
                "Aksi",
              ].map((h) => (
                <th key={h} style={{ textAlign: "left", padding: "11px 14px", color: "#333", fontWeight: 700, fontSize: 12, whiteSpace: "nowrap" }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={colSpan} style={{ textAlign: "center", padding: "32px", color: "#aaa" }}>Memuat data...</td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={colSpan} style={{ textAlign: "center", padding: "32px", color: "#aaa" }}>
                  {search ? "Tidak ada data yang sesuai pencarian" : `Belum ada riwayat ${isMahasiswa ? "mahasiswa" : "non mahasiswa"}`}
                </td>
              </tr>
            ) : (
              filtered.map((r) => (
                <tr key={`${r.tipe}-${r.id}`} style={{ borderBottom: "1px solid #f0f0f0" }} onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#fafafa")} onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "")}>
                  <td style={{ padding: "11px 14px", fontWeight: 600 }}>{r.nama}</td>
                  {isMahasiswa && <td style={{ padding: "11px 14px", color: "#555" }}>{r.nim || "-"}</td>}
                  <td style={{ padding: "11px 14px", color: "#555", whiteSpace: "nowrap" }}>
                    {new Date(r.tanggal).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                  </td>
                  <td style={{ padding: "11px 14px", color: "#555", maxWidth: 170, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.keluhan || "-"}</td>
                  <td style={{ padding: "11px 14px", color: "#555", maxWidth: 170, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.diagnosa || "-"}</td>
                  <td style={{ padding: "11px 14px", color: "#555", maxWidth: 170, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.tindakan || "-"}</td>
                  <td style={{ padding: "11px 14px" }}>
                    <button onClick={() => onDetail(r)} title="Detail" style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }}>
                      <Eye size={17} color="#555" />
                    </button>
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

export default function RiwayatSection({
  doctorId,
  doctorName,
  onRekamMedisChanged,
}: {
  doctorId: number;
  doctorName: string;
  onRekamMedisChanged?: () => void;
}) {
  const [riwayat, setRiwayat] = useState<RekamMedisRow[]>([]);
  const [mahasiswaList, setMahasiswaList] = useState<MahasiswaOption[]>([]);
  const [pasienUmumList, setPasienUmumList] = useState<PasienUmumOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [detail, setDetail] = useState<RekamMedisRow | null>(null);

  const fetchAll = async () => {
    setLoading(true);

    try {
      const headers = { Authorization: `Bearer ${getToken()}` };

      const [resMhs, resUmum, resMhsList, resPasienUmum] = await Promise.all([
        fetch(`${API_URL}/api/web/rekam-medis`, { headers, cache: "no-store" }),
        fetch(`${API_URL}/api/web/rekam-medis-umum`, { headers, cache: "no-store" }),
        fetch(`${API_URL}/api/web/mahasiswa`, { headers, cache: "no-store" }),
        fetch(`${API_URL}/api/web/pasien-umum`, { headers, cache: "no-store" }),
      ]);

      const [dataMhs, dataUmum, dataMhsList, dataPasienUmum] = await Promise.all([
        resMhs.json().catch(() => ({ data: [] })),
        resUmum.json().catch(() => ({ data: [] })),
        resMhsList.json().catch(() => ({ data: [] })),
        resPasienUmum.json().catch(() => ({ data: [] })),
      ]);

      const mhsRows: RekamMedisRow[] = (dataMhs.data ?? []).map((r: RekamMedisRow) => ({
        ...r,
        nama: r.nama || r.nama_pasien || "-",
        tipe: "Mahasiswa" as const,
      }));

      const umumRows: RekamMedisRow[] = (dataUmum.data ?? []).map((r: RekamMedisRow) => ({
        ...r,
        nama: r.nama || r.nama_pasien || "-",
        tipe: "Non Mahasiswa" as const,
      }));

      const onlyMine = [...mhsRows, ...umumRows]
        .filter((r) => {
          const byId = doctorId > 0 && typeof r.dokter_id === "number" && Number(r.dokter_id) === doctorId;
          const byName = !!doctorName && String(r.nama_dokter || "").trim().toLowerCase() === doctorName.trim().toLowerCase();
          return byId || byName;
        })
        .sort((a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime());

      setRiwayat(onlyMine);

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
    } catch (err) {
      console.error("fetchAll Riwayat dokter error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctorId, doctorName]);

  useSocket({
    "rekam_medis:baru": () => {
      fetchAll();
      onRekamMedisChanged?.();
    },
    "surat_sakit:baru": fetchAll,
    "surat_sakit:update": fetchAll,
    "pasien:baru": fetchAll,
    "pasien:hapus": fetchAll,
    "pasien_umum:baru": fetchAll,
    "pasien_umum:hapus": fetchAll,
  });

  const mahasiswaRows = useMemo(() => riwayat.filter((r) => r.tipe === "Mahasiswa"), [riwayat]);
  const umumRows = useMemo(() => riwayat.filter((r) => r.tipe === "Non Mahasiswa"), [riwayat]);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 16 }}>
        <div>
          <h2 style={{ fontWeight: 800, fontSize: 22, margin: "0 0 4px", color: "#111" }}>
            Keluhan / Riwayat Pemeriksaan
          </h2>
          <p style={{ color: "#888", fontSize: 13, margin: 0 }}>
            Tambahkan keluhan pasien dan pantau rekam medis yang Anda tangani.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>

          <button
            onClick={() => setShowModal(true)}
            style={{
              backgroundColor: TEAL,
              color: "#fff",
              border: "none",
              borderRadius: 8,
              padding: "9px 18px",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Plus size={15} /> Tambah Keluhan
          </button>
        </div>
      </div>

      <RiwayatTable data={mahasiswaRows} loading={loading} isMahasiswa={true} onDetail={setDetail} />

      <div style={{ height: 1, backgroundColor: "#e0e0e0", marginBottom: 28 }} />

      <RiwayatTable data={umumRows} loading={loading} isMahasiswa={false} onDetail={setDetail} />

      {showModal && (
        <ModalTambah
          mahasiswaList={mahasiswaList}
          pasienUmumList={pasienUmumList}
          doctorId={doctorId}
          doctorName={doctorName}
          onClose={() => setShowModal(false)}
          onSaved={() => {
            fetchAll();
            onRekamMedisChanged?.();
          }}
        />
      )}

      {detail && <ModalDetail item={detail} onClose={() => setDetail(null)} />}
    </div>
  );
}
