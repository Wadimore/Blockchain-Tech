"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import {
  formatRoleLabel,
  getInitials,
  getProfileDisplayName,
  mapUserProfile,
  normalizePhotoUrl,
  persistDisplayNameCookie,
} from "@/lib/userProfile";

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

function getToken() {
  if (typeof document === "undefined") return "";
  return (
    document.cookie
      .split("; ")
      .find((row) => row.startsWith("token="))
      ?.split("=")[1] || ""
  );
}

export default function ProfileAkademikPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<"akun" | "password">("akun");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [showConfirm, setShowConfirm] = useState(false);

  const [profile, setProfile] = useState({
    name: "",
    email: "",
    username: "",
    phone: "",
    photo: "",
    role: "akademik",
  });

  const [formAkun, setFormAkun] = useState({
    name: "",
    email: "",
    username: "",
    phone: "",
  });

  const [formPassword, setFormPassword] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const displayName = getProfileDisplayName(profile, "akademik");
  const inisial = getInitials(displayName, "AK");

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const token = getToken();
      if (!token) {
        router.push("/login");
        return;
      }

      const res = await fetch(`${BACKEND_URL}/api/web/user/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        router.push("/login");
        return;
      }

      const data = await res.json();
      if (res.ok) {
        const userData = mapUserProfile(data, "akademik", BACKEND_URL);
        setProfile(userData);
        setFormAkun({
          name: userData.name,
          email: userData.email,
          username: userData.username,
          phone: userData.phone,
        });
        persistDisplayNameCookie(userData, "akademik");
      }
    } catch (err) {
      console.error("Gagal sinkronisasi data akademik:", err);
      setError("Gagal memuat profil. Coba refresh halaman.");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAkun = async () => {
    setError("");
    setMessage("");
    setSaving(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/web/user/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify(formAkun),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Gagal menyimpan.");
      const updatedProfile = mapUserProfile(data, "akademik", BACKEND_URL);
      const nextProfile = {
        ...updatedProfile,
        photo: updatedProfile.photo || profile.photo,
      };

      setProfile(nextProfile);
      setFormAkun({
        name: nextProfile.name,
        email: nextProfile.email,
        username: nextProfile.username,
        phone: nextProfile.phone,
      });
      persistDisplayNameCookie(nextProfile, "akademik");
      setMessage("Data akun akademik berhasil diperbarui.");
      setShowConfirm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
      setShowConfirm(false);
    } finally {
      setSaving(false);
    }
  };

  const handleSavePassword = async () => {
    setError("");
    setMessage("");
    if (!formPassword.oldPassword || !formPassword.newPassword || !formPassword.confirmPassword) {
      setError("Semua field wajib diisi.");
      return;
    }
    if (formPassword.newPassword !== formPassword.confirmPassword) {
      setError("Password baru dan konfirmasi tidak cocok.");
      return;
    }
    if (formPassword.newPassword.length < 6) {
      setError("Password baru minimal 6 karakter.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/web/user/password`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify(formPassword),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Gagal mengubah password.");
      setMessage("Password berhasil diubah.");
      setFormPassword({ oldPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setSaving(false);
    }
  };

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append("photo", file);
    try {
      const res = await fetch(`${BACKEND_URL}/api/web/user/photo`, {
        method: "POST",
        headers: { Authorization: `Bearer ${getToken()}` },
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      const uploaded = data?.data || data;
      setProfile((prev) => ({
        ...prev,
        photo: normalizePhotoUrl(uploaded.photoUrl || uploaded.photo, BACKEND_URL),
      }));
      setMessage("Foto berhasil diupload.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal upload foto.");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDeletePhoto = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/web/user/photo`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (!res.ok) throw new Error("Gagal menghapus foto.");
      setProfile((prev) => ({ ...prev, photo: "" }));
      setMessage("Foto berhasil dihapus.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    document.cookie = "token=; path=/; max-age=0";
    document.cookie = "role=; path=/; max-age=0";
    document.cookie = "user_name=; path=/; max-age=0";
    router.push("/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-500 text-sm">Memuat profil akademik...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 font-sans">
      {/* TOPBAR */}
      <header className="flex items-center justify-between px-6 py-3 bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="flex items-center gap-3">
          <Image src="/logo.png" alt="Logo" width={44} height={44} className="object-contain" style={{ width: 44, height: "auto" }} />
          <div>
            <div className="font-bold text-lg text-gray-900">Data Rekam Medis</div>
            <div className="text-xs text-gray-400">Portal Verifikasi Data Akademik</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {profile.photo ? (
            <img src={profile.photo} alt="Foto" className="w-9 h-9 rounded-full object-cover border-2 border-teal-200" />
          ) : (
            <div className="w-9 h-9 rounded-full bg-teal-500 flex items-center justify-center text-white font-bold text-sm">
              {inisial}
            </div>
          )}
          <div>
            <div className="font-bold text-sm text-gray-900 uppercase">{displayName}</div>
            <div className="text-xs text-gray-400 capitalize">{formatRoleLabel(profile.role, "akademik")}</div>
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto py-10 px-4">
        <button
          onClick={() => router.push("/dashboard-akademik")}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-6 transition-colors"
        >
          <ArrowLeft size={16} /> Kembali ke Dashboard
        </button>

        {/* Foto Profil */}
        <div className="flex flex-col items-center mb-6">
          <div className="w-28 h-28 mb-3 rounded-full overflow-hidden border-4 border-teal-100 shadow-sm bg-white">
            {profile.photo ? (
              <img src={profile.photo} alt="Foto Profil" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-teal-500 flex items-center justify-center text-white font-bold text-3xl">
                {inisial}
              </div>
            )}
          </div>
          <div className="flex gap-3">
            <button onClick={() => fileInputRef.current?.click()} className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 text-gray-700 font-medium transition-all">
              Ubah foto
            </button>
            {profile.photo && (
              <button onClick={handleDeletePhoto} className="px-4 py-2 text-sm bg-red-500 hover:bg-red-600 text-white rounded-lg font-medium transition-all">
                Hapus
              </button>
            )}
          </div>
          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleUploadPhoto} />
        </div>

        {message && <div className="mb-4 px-4 py-3 bg-green-50 border border-green-100 rounded-xl text-sm text-green-700">{message}</div>}
        {error && <div className="mb-4 px-4 py-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600">{error}</div>}

        {/* Tab */}
        <div className="flex gap-2 mb-6">
          <button onClick={() => { setActiveTab("akun"); setMessage(""); setError(""); }}
            className={`px-5 py-2 rounded-lg text-sm font-semibold border transition-all ${activeTab === "akun" ? "bg-gray-800 text-white border-gray-800 shadow-md" : "bg-white text-gray-600 border-gray-300 hover:bg-gray-50"}`}>
            Akun
          </button>
          <button onClick={() => { setActiveTab("password"); setMessage(""); setError(""); }}
            className={`px-5 py-2 rounded-lg text-sm font-semibold border transition-all ${activeTab === "password" ? "bg-gray-800 text-white border-gray-800 shadow-md" : "bg-white text-gray-600 border-gray-300 hover:bg-gray-50"}`}>
            Password
          </button>
        </div>

        {/* Form Akun */}
        {activeTab === "akun" && (
          <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4 shadow-sm animate-in fade-in duration-300">
            <div>
              <label className="text-sm font-semibold text-gray-700 block mb-1">Nama Lengkap <span className="text-red-500">*</span></label>
              <input type="text" value={formAkun.name} onChange={(e) => setFormAkun((prev) => ({ ...prev, name: e.target.value }))}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:border-teal-400 transition-all bg-gray-50 focus:bg-white" />
            </div>
            <div>
              <label className="text-sm font-semibold text-gray-700 block mb-1">Email Institusi <span className="text-red-500">*</span></label>
              <input type="email" placeholder="Belum diatur" value={formAkun.email} onChange={(e) => setFormAkun((prev) => ({ ...prev, email: e.target.value }))}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:border-teal-400 transition-all bg-gray-50 focus:bg-white" />
            </div>
            <div>
              <label className="text-sm font-semibold text-gray-700 block mb-1">Username Akademik</label>
              <input type="text" value={formAkun.username} onChange={(e) => setFormAkun((prev) => ({ ...prev, username: e.target.value }))}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:border-teal-400 transition-all bg-gray-50 focus:bg-white" />
            </div>
            <div>
              <label className="text-sm font-semibold text-gray-700 block mb-1">Nomor Telepon</label>
              <input type="text" placeholder="Belum diatur" value={formAkun.phone} onChange={(e) => setFormAkun((prev) => ({ ...prev, phone: e.target.value }))}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:border-teal-400 transition-all bg-gray-50 focus:bg-white" />
            </div>
            <button onClick={() => setShowConfirm(true)} disabled={saving}
              className="px-5 py-2.5 bg-teal-500 hover:bg-teal-600 disabled:bg-teal-300 text-white text-sm font-semibold rounded-lg transition-all shadow-md active:scale-95">
              {saving ? "Menyimpan..." : "Simpan Perubahan Akun"}
            </button>
          </div>
        )}

        {/* Form Password */}
        {activeTab === "password" && (
          <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4 shadow-sm animate-in fade-in duration-300">
            <div>
              <label className="text-sm font-semibold text-gray-700 block mb-1">Password Saat Ini <span className="text-red-500">*</span></label>
              <input type="password" placeholder="Masukkan Password Lama" value={formPassword.oldPassword}
                onChange={(e) => setFormPassword((prev) => ({ ...prev, oldPassword: e.target.value }))}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:border-teal-400 transition-all bg-gray-50 focus:bg-white" />
            </div>
            <hr className="border-gray-100" />
            <div>
              <label className="text-sm font-semibold text-gray-700 block mb-1">Password Baru <span className="text-red-500">*</span></label>
              <input type="password" placeholder="Minimal 6 karakter" value={formPassword.newPassword}
                onChange={(e) => setFormPassword((prev) => ({ ...prev, newPassword: e.target.value }))}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:border-teal-400 transition-all bg-gray-50 focus:bg-white" />
            </div>
            <div>
              <label className="text-sm font-semibold text-gray-700 block mb-1">Konfirmasi Password Baru <span className="text-red-500">*</span></label>
              <input type="password" placeholder="Ulangi Password Baru" value={formPassword.confirmPassword}
                onChange={(e) => setFormPassword((prev) => ({ ...prev, confirmPassword: e.target.value }))}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:border-teal-400 transition-all bg-gray-50 focus:bg-white" />
            </div>
            <button onClick={handleSavePassword} disabled={saving}
              className="px-5 py-2.5 bg-teal-500 hover:bg-teal-600 disabled:bg-teal-300 text-white text-sm font-semibold rounded-lg transition-all shadow-md active:scale-95">
              {saving ? "Memproses..." : "Update Keamanan"}
            </button>
          </div>
        )}

        <button onClick={handleLogout}
          className="w-full mt-6 py-3 border-2 border-red-400 text-red-500 hover:bg-red-50 font-bold rounded-xl text-sm transition-all shadow-sm active:scale-95">
          Keluar / Logout
        </button>
      </div>

      {showConfirm && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl animate-in zoom-in duration-200">
            <h3 className="text-base font-bold text-gray-900 mb-2">Konfirmasi Perubahan</h3>
            <p className="text-sm text-gray-500 mb-6 leading-relaxed">Apakah Anda yakin ingin mengubah data akun akademik ini?</p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setShowConfirm(false)} className="px-5 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 font-medium">Batal</button>
              <button onClick={handleSaveAkun} disabled={saving} className="px-5 py-2 bg-teal-500 hover:bg-teal-600 text-white rounded-lg text-sm font-semibold active:scale-95">
                {saving ? "..." : "Ya, Simpan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
