"use client";

import { useState, useEffect } from "react";
import { Eye, Trash2, X, Users, Plus } from "lucide-react";

const TEAL    = "#4db6ac";
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// ── Tipe Data ─────────────────────────────────────────────────────────────────
export interface PasienUmum {
  id: number;
  nama: string;
  alamat: string;
  telp: string;
  email: string;
  riwayat: string;
  statusAktif: string;
  jadwalMenunggu: JadwalUmum[];
  jadwalSelesai: JadwalUmum[];
}

export interface JadwalUmum {
  id: number;
  no: number;
  judul: string;
  keluhan: string;
  tanggal: string;
  waktu: string;
  dokter: string;
}

export const initialPasienUmumData: PasienUmum[] = [];

// ── Helper ────────────────────────────────────────────────────────────────────
function getToken(): string {
  if (typeof document === "undefined") return "";
  return document.cookie.split("; ").find((r) => r.startsWith("token="))?.split("=")[1] || "";
}

function getInisial(nama: string): string {
  const parts = nama.trim().split(" ");
  return parts.length >= 2
    ? (parts[0][0] + parts[1][0]).toUpperCase()
    : nama.substring(0, 2).toUpperCase();
}

// ── Styles ────────────────────────────────────────────────────────────────────
const overlayStyle: React.CSSProperties = {
  position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.35)",
  display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999,
};
const modalBoxStyle: React.CSSProperties = {
  backgroundColor: "#fff", borderRadius: 12,
  boxShadow: "0 8px 32px rgba(0,0,0,0.18)", position: "relative",
};
const closeBtnStyle: React.CSSProperties = {
  position: "absolute", top: 14, right: 14, background: "none", border: "none",
  cursor: "pointer", color: "#666", display: "flex", alignItems: "center",
  justifyContent: "center", width: 28, height: 28, borderRadius: 6,
};
const inputStyle: React.CSSProperties = {
  width: "100%", padding: "8px 10px", border: "1px solid #d0d0d0", borderRadius: 6,
  fontSize: 13, outline: "none", boxSizing: "border-box", backgroundColor: "#f9f9f9",
};
const labelStyle: React.CSSProperties = { fontSize: 12, color: "#555", marginBottom: 4, display: "block" };
const fieldWrap:  React.CSSProperties = { display: "flex", flexDirection: "column", gap: 2 };

// ── Status Badge ──────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  if (status === "-")
    return <span style={{ backgroundColor: "#e0e0e0", color: "#666", borderRadius: 999, padding: "4px 14px", fontSize: 12, fontWeight: 600 }}>-</span>;
  const isMenunggu = status === "Menunggu";
  return (
    <span style={{ backgroundColor: isMenunggu ? "#f59e0b" : TEAL, color: "#fff", borderRadius: 999, padding: "4px 14px", fontSize: 12, fontWeight: 600 }}>
      {status}
    </span>
  );
}

// ── Modal Tambah ──────────────────────────────────────────────────────────────
function ModalTambah({ onClose, onSave, loading }: {
  onClose: () => void;
  loading: boolean;
  onSave: (form: { nama: string; alamat: string; telp: string; email: string }) => void;
}) {
  const [form, setForm] = useState({ nama: "", alamat: "", telp: "", email: "" });
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  return (
    <div style={overlayStyle}>
      <div style={{ ...modalBoxStyle, width: 480, padding: "28px 32px" }}>
        <button onClick={onClose} style={closeBtnStyle}><X size={16} /></button>
        <h3 style={{ fontWeight: 700, fontSize: 18, margin: "0 0 20px", color: "#111" }}>Tambah Non Mahasiswa</h3>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px 24px", marginBottom: 24 }}>
          {[
            { name: "nama",   label: "Nama Lengkap" },
            { name: "telp",   label: "Nomor Telefon" },
            { name: "alamat", label: "Alamat Domisili" },
            { name: "email",  label: "Email" },
          ].map(({ name, label }) => (
            <div key={name} style={fieldWrap}>
              <label style={labelStyle}>{label}</label>
              <input
                name={name} style={inputStyle}
                value={form[name as keyof typeof form]}
                onChange={handleChange}
                disabled={loading}
              />
            </div>
          ))}
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          <button
            onClick={() => { if (form.nama) onSave(form); }}
            disabled={loading}
            style={{ backgroundColor: loading ? "#9ad5d0" : TEAL, color: "#fff", border: "none", borderRadius: 8, padding: "9px 24px", fontWeight: 600, fontSize: 14, cursor: loading ? "not-allowed" : "pointer" }}>
            {loading ? "Menyimpan..." : "Tambahkan"}
          </button>
          <button onClick={onClose} disabled={loading}
            style={{ backgroundColor: "#fff", color: "#333", border: "1px solid #d0d0d0", borderRadius: 8, padding: "9px 24px", fontWeight: 600, fontSize: 14, cursor: "pointer" }}>
            Batal
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Modal Hapus ───────────────────────────────────────────────────────────────
function ModalHapus({ pasien, onClose, onConfirm, loading }: {
  pasien: PasienUmum; onClose: () => void; loading: boolean; onConfirm: (id: number) => void;
}) {
  return (
    <div style={overlayStyle}>
      <div style={{ ...modalBoxStyle, width: 380, padding: "28px 32px", textAlign: "center" }}>
        <button onClick={onClose} style={closeBtnStyle}><X size={16} /></button>
        <h3 style={{ fontWeight: 700, fontSize: 18, color: "#111", margin: "0 0 8px" }}>{pasien.nama}</h3>
        <p style={{ fontSize: 14, color: "#555", marginBottom: 24 }}>Apakah Anda Yakin Ingin Menghapus Data Non Mahasiswa?</p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
          <button onClick={onClose}
            style={{ backgroundColor: "#fff", border: "1px solid #d0d0d0", borderRadius: 8, padding: "9px 28px", fontWeight: 600, fontSize: 14, cursor: "pointer" }}>
            Tidak
          </button>
          <button onClick={() => onConfirm(pasien.id)} disabled={loading}
            style={{ backgroundColor: loading ? "#9ad5d0" : TEAL, color: "#fff", border: "none", borderRadius: 8, padding: "9px 28px", fontWeight: 600, fontSize: 14, cursor: loading ? "not-allowed" : "pointer" }}>
            {loading ? "Menghapus..." : "Ya"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Detail Non Mahasiswa ──────────────────────────────────────────────────────
function DetailNonMahasiswa({ pasien, onBack }: { pasien: PasienUmum; onBack: () => void }) {
  return (
    <div>
      <h2 style={{ fontWeight: 700, fontSize: 22, margin: "0 0 4px", color: "#111" }}>Detail Non Mahasiswa</h2>
      <p style={{ color: "#888", fontSize: 13, marginBottom: 24 }}>Menampilkan detail informasi dari non mahasiswa</p>
      <div style={{ border: "2px solid #4db6ac", borderRadius: 12, padding: "32px 28px", backgroundColor: "#fff", marginBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 24 }}>
          <div style={{ width: 80, height: 80, borderRadius: "50%", backgroundColor: "#7a9e6b", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700, fontSize: 24 }}>
            {getInisial(pasien.nama)}
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "20px 24px" }}>
          {[
            { label: "Nama",            value: pasien.nama },
            { label: "Nomor Telefon",   value: pasien.telp },
            { label: "Alamat Domisili", value: pasien.alamat },
            { label: "Email",           value: pasien.email },
          ].map(({ label, value }) => (
            <div key={label}>
              <div style={{ fontWeight: 600, fontSize: 13, color: "#333", marginBottom: 4 }}>{label}</div>
              <div style={{ fontSize: 13, color: "#555" }}>{value || "-"}</div>
            </div>
          ))}
        </div>
      </div>
      <div style={{ border: "1px solid #e0e0e0", borderRadius: 12, padding: "20px 24px", backgroundColor: "#fff" }}>
        <h3 style={{ fontWeight: 700, fontSize: 16, margin: "0 0 4px", color: "#111" }}>Jadwal Terapis</h3>
        <p style={{ color: "#888", fontSize: 12, marginBottom: 16 }}>Menampilkan jadwal terapis dari non mahasiswa</p>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: "1px solid #e0e0e0" }}>
              {["No", "Judul", "Keluhan", "Tanggal Pemeriksaan", "Waktu Pemeriksaan", "Dokter Pemeriksa"].map((h) => (
                <th key={h} style={{ textAlign: "left", padding: "8px 12px", color: "#333", fontWeight: 600 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...pasien.jadwalMenunggu, ...pasien.jadwalSelesai].length === 0 ? (
              <tr><td colSpan={6} style={{ textAlign: "center", padding: "24px", color: "#aaa" }}>Belum ada riwayat pemeriksaan</td></tr>
            ) : (
              [...pasien.jadwalMenunggu, ...pasien.jadwalSelesai].map((j) => (
                <tr key={j.id} style={{ borderBottom: "1px solid #f0f0f0" }}>
                  <td style={{ padding: "10px 12px" }}>{j.no}</td>
                  <td style={{ padding: "10px 12px" }}>{j.judul}</td>
                  <td style={{ padding: "10px 12px" }}>{j.keluhan}</td>
                  <td style={{ padding: "10px 12px" }}>{j.tanggal}</td>
                  <td style={{ padding: "10px 12px" }}>{j.waktu}</td>
                  <td style={{ padding: "10px 12px" }}>{j.dokter}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <button onClick={onBack}
        style={{ marginTop: 20, backgroundColor: TEAL, color: "#fff", border: "none", borderRadius: 8, padding: "9px 24px", fontWeight: 600, fontSize: 14, cursor: "pointer" }}>
        ← Kembali
      </button>
    </div>
  );
}

// ── MAIN COMPONENT ────────────────────────────────────────────────────────────
export default function DataPasienUmumSection({
  pasienUmumList,
  onAddPasienUmum,
  onDeletePasienUmum,
}: {
  pasienUmumList: PasienUmum[];
  onAddPasienUmum: (p: PasienUmum) => void;
  onDeletePasienUmum: (id: number) => void;
}) {
  const [search, setSearch]               = useState("");
  const [showTambah, setShowTambah]       = useState(false);
  const [hapusTarget, setHapusTarget]     = useState<PasienUmum | null>(null);
  const [detailTarget, setDetailTarget]   = useState<PasienUmum | null>(null);
  const [displayList, setDisplayList]     = useState<PasienUmum[]>(pasienUmumList);
  const [loadingTambah, setLoadingTambah] = useState(false);
  const [loadingHapus, setLoadingHapus]   = useState(false);
  const [errorMsg, setErrorMsg]           = useState("");

  useEffect(() => {
    setDisplayList([...pasienUmumList]);
  }, [pasienUmumList]);

  const filtered = displayList.filter((p) =>
    p.nama.toLowerCase().includes(search.toLowerCase()) ||
    p.telp.includes(search)
  );

  const handleTambah = async (form: { nama: string; alamat: string; telp: string; email: string }) => {
    setLoadingTambah(true);
    setErrorMsg("");
    try {
      const res  = await fetch(`${API_URL}/api/web/pasien-umum`, {   // ← FIXED
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        onAddPasienUmum(data.data);
        setShowTambah(false);
      } else {
        setErrorMsg(data.message || "Gagal menambahkan non mahasiswa");
      }
    } catch {
      onAddPasienUmum({
        id: Date.now(), nama: form.nama, alamat: form.alamat,
        telp: form.telp, email: form.email,
        riwayat: "-", statusAktif: "-",
        jadwalMenunggu: [], jadwalSelesai: [],
      });
      setShowTambah(false);
    } finally {
      setLoadingTambah(false);
    }
  };

  const handleHapus = async (id: number) => {
    setLoadingHapus(true);
    try {
      const res  = await fetch(`${API_URL}/api/web/pasien-umum/${id}`, {  // ← FIXED
        method: "DELETE",
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        onDeletePasienUmum(id);
        setHapusTarget(null);
      } else {
        alert(data.message || "Gagal menghapus non mahasiswa");
      }
    } catch {
      onDeletePasienUmum(id);
      setHapusTarget(null);
    } finally {
      setLoadingHapus(false);
    }
  };

  if (detailTarget) {
    const latest = displayList.find((p) => p.id === detailTarget.id) || detailTarget;
    return <DetailNonMahasiswa pasien={latest} onBack={() => setDetailTarget(null)} />;
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
        <div>
          <h2 style={{ fontWeight: 700, fontSize: 22, margin: "0 0 4px", color: "#111" }}>Daftar Non Mahasiswa</h2>
          <p style={{ color: "#888", fontSize: 13, margin: 0 }}>Menampilkan non mahasiswa yang terhubung dengan Anda.</p>
        </div>
        <button
          onClick={() => { setShowTambah(true); setErrorMsg(""); }}
          style={{ backgroundColor: TEAL, color: "#fff", border: "none", borderRadius: 8, padding: "9px 18px", fontWeight: 600, fontSize: 13, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
          <Plus size={15} /> Tambah Non Mahasiswa
        </button>
      </div>

      {errorMsg && (
        <div style={{ backgroundColor: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: "10px 16px", marginBottom: 16, fontSize: 13, color: "#dc2626" }}>
          {errorMsg}
        </div>
      )}

      <div style={{ backgroundColor: "#fff", border: "1px solid #e0e0e0", borderRadius: 12, padding: "18px 24px", display: "inline-flex", alignItems: "center", gap: 20, marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 13, color: "#555", marginBottom: 6 }}>Total Non Mahasiswa</div>
          <div style={{ fontWeight: 700, fontSize: 28, color: "#111" }}>{displayList.length}</div>
        </div>
        <Users size={32} color="#333" />
      </div>

      <div style={{ backgroundColor: "#fff", border: "1px solid #e0e0e0", borderRadius: 12, overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #f0f0f0" }}>
          <input
            placeholder="Cari Non Mahasiswa"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ padding: "8px 14px", border: "1px solid #d0d0d0", borderRadius: 8, fontSize: 13, outline: "none", width: 220 }}
          />
        </div>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: "2px solid #e0e0e0" }}>
              {["Nama Lengkap", "Nomor Telefon", "Alamat Domisili", "Email", "Riwayat Berobat Terakhir", "Status", "Aksi"].map((h) => (
                <th key={h} style={{ textAlign: "left", padding: "12px 16px", color: "#333", fontWeight: 600, fontSize: 13 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign: "center", padding: "32px", color: "#aaa" }}>Tidak ada data non mahasiswa</td></tr>
            ) : (
              filtered.map((p) => (
                <tr key={p.id} style={{ borderBottom: "1px solid #f0f0f0" }}>
                  <td style={{ padding: "12px 16px", fontWeight: 500 }}>{p.nama}</td>
                  <td style={{ padding: "12px 16px", color: "#555" }}>{p.telp}</td>
                  <td style={{ padding: "12px 16px", color: "#555" }}>{p.alamat}</td>
                  <td style={{ padding: "12px 16px", color: "#555" }}>{p.email}</td>
                  <td style={{ padding: "12px 16px", color: "#555" }}>{p.riwayat}</td>
                  <td style={{ padding: "12px 16px" }}><StatusBadge status={p.statusAktif} /></td>
                  <td style={{ padding: "12px 16px" }}>
                    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                      <button onClick={() => setDetailTarget(p)} style={{ background: "none", border: "none", cursor: "pointer", color: "#555", padding: 0 }}><Eye size={18} /></button>
                      <button onClick={() => setHapusTarget(p)} style={{ background: "none", border: "none", cursor: "pointer", color: "#555", padding: 0 }}><Trash2 size={18} /></button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showTambah && (
        <ModalTambah onClose={() => setShowTambah(false)} onSave={handleTambah} loading={loadingTambah} />
      )}
      {hapusTarget && (
        <ModalHapus pasien={hapusTarget} onClose={() => setHapusTarget(null)} onConfirm={handleHapus} loading={loadingHapus} />
      )}
    </div>
  );
}