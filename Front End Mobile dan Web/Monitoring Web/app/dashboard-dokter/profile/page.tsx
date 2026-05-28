"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const TEAL = "#4db6ac";

function getToken() {
  if (typeof document === "undefined") return "";
  return (
    document.cookie
      .split("; ")
      .find((row) => row.startsWith("token="))
      ?.split("=")[1] || ""
  );
}

function clearCookie(name: string) {
  if (typeof document === "undefined") return;
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
}

function normalizePhotoUrl(photo: string | null | undefined) {
  if (!photo) return "";
  if (photo.startsWith("http://") || photo.startsWith("https://")) return photo;
  return `${BACKEND_URL.replace(/\/+$/, "")}/${photo.replace(/^\/+/, "")}`;
}

export default function ProfilDokterPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const signatureInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<"akun" | "password">("akun");
  const [loading, setLoading] = useState(true);

  const [profile, setProfile] = useState({
    name: "",
    email: "",
    username: "",
    phone: "",
    photo: "",
    signature: "",
    role: "Dokter",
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

  const [showConfirm, setShowConfirm] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const inisial = profile.name
    ? profile.name
        .trim()
        .split(" ")
        .slice(0, 2)
        .map((w) => w[0])
        .join("")
        .toUpperCase()
    : "DR";

  const fetchProfile = async () => {
    try {
      const token = getToken();
      if (!token) {
        router.push("/login");
        return;
      }

      const res = await fetch(`${BACKEND_URL}/api/web/user/profile`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });

      if (res.status === 401 || res.status === 403) {
        clearCookie("token");
        clearCookie("role");
        clearCookie("user_name");
        router.push("/login");
        return;
      }

      const result = await res.json();
      const data = result?.data || result;

      if (res.ok) {
        const photo = normalizePhotoUrl(data.photoUrl || data.photo);

        setProfile({
          name: data.name || "",
          email: data.email || "",
          username: data.username || "",
          phone: data.phone || "",
          photo,
          signature: normalizePhotoUrl(data.signatureUrl || data.signature),
          role: data.role || "Dokter",
        });

        setFormAkun({
          name: data.name || "",
          email: data.email || "",
          username: data.username || "",
          phone: data.phone || "",
        });
      } else {
        setError(data.message || "Gagal memuat profil.");
      }
    } catch (err) {
      console.error(err);
      setError("Gagal menghubungi server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

      setProfile((prev) => ({ ...prev, ...formAkun }));
      setMessage("Data akun dokter berhasil diperbarui.");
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

    if (
      !formPassword.oldPassword ||
      !formPassword.newPassword ||
      !formPassword.confirmPassword
    ) {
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
      setFormPassword({
        oldPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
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
      if (!res.ok) throw new Error(data.message || "Gagal upload foto.");

      setProfile((prev) => ({
        ...prev,
        photo: normalizePhotoUrl(data.photoUrl || data.photo),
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

  const handleUploadSignature = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const form = new FormData();
    form.append("signature", file);
    setError("");
    setMessage("");

    try {
      const res = await fetch(`${BACKEND_URL}/api/web/user/signature`, {
        method: "POST",
        headers: { Authorization: `Bearer ${getToken()}` },
        body: form,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Gagal upload tanda tangan.");

      setProfile((prev) => ({
        ...prev,
        signature: normalizePhotoUrl(data.signatureUrl || data.signature),
      }));
      setMessage("Tanda tangan berhasil diupload.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal upload tanda tangan.");
    } finally {
      if (signatureInputRef.current) signatureInputRef.current.value = "";
    }
  };

  const handleDeleteSignature = async () => {
    setError("");
    setMessage("");

    try {
      const res = await fetch(`${BACKEND_URL}/api/web/user/signature`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${getToken()}` },
      });

      if (!res.ok) throw new Error("Gagal menghapus tanda tangan.");

      setProfile((prev) => ({ ...prev, signature: "" }));
      setMessage("Tanda tangan berhasil dihapus.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    clearCookie("token");
    clearCookie("role");
    clearCookie("user_name");
    router.push("/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500 text-sm">Memuat profil...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 font-sans">
      <header className="flex items-center justify-between px-6 py-3 bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <Image
            src="/logo.png"
            alt="Logo"
            width={61}
            height={44}
            className="object-contain"
            style={{ width: 61, height: "auto" }}
          />
          <div>
            <div className="font-bold text-lg text-gray-900">
              Data Rekam Medis
            </div>
            <div className="text-xs text-gray-400">
              Profil dokter dan pengaturan akun
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {profile.photo ? (
            <img
              src={profile.photo}
              alt="Foto"
              className="w-9 h-9 rounded-full object-cover border-2 border-teal-200"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-teal-500 flex items-center justify-center text-white font-bold text-sm">
              {inisial}
            </div>
          )}

          <div>
            <div className="font-bold text-sm text-gray-900 uppercase">
              {profile.name}
            </div>
            <div className="text-xs text-gray-400">{profile.role}</div>
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto py-10 px-4">
        <button
          onClick={() => router.push("/dashboard-dokter")}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-6"
        >
          <ArrowLeft size={16} /> Kembali ke Dashboard
        </button>

        <div className="flex flex-col items-center mb-6">
          <div className="w-28 h-28 mb-3 rounded-full overflow-hidden border-4 border-teal-100">
            {profile.photo ? (
              <img
                src={profile.photo}
                alt="Foto Profil"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-teal-500 flex items-center justify-center text-white font-bold text-3xl">
                {inisial}
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 text-gray-700"
            >
              Ubah foto
            </button>

            {profile.photo && (
              <button
                onClick={handleDeletePhoto}
                className="px-4 py-2 text-sm bg-red-500 hover:bg-red-600 text-white rounded-lg"
              >
                Hapus
              </button>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleUploadPhoto}
          />
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-5 mb-6">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <div className="text-sm font-bold text-gray-800">Tanda Tangan Dokter</div>
              <div className="text-xs text-gray-400 mt-1">
                Dipakai otomatis saat surat sakit disetujui.
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => signatureInputRef.current?.click()}
                className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 text-gray-700"
              >
                Upload tanda tangan
              </button>

              {profile.signature && (
                <button
                  onClick={handleDeleteSignature}
                  className="px-4 py-2 text-sm bg-red-500 hover:bg-red-600 text-white rounded-lg"
                >
                  Hapus
                </button>
              )}
            </div>
          </div>

          <div className="mt-4 h-28 rounded-xl border border-dashed border-gray-300 bg-gray-50 flex items-center justify-center overflow-hidden">
            {profile.signature ? (
              <img
                src={profile.signature}
                alt="Tanda tangan dokter"
                className="max-h-24 max-w-xs object-contain"
              />
            ) : (
              <span className="text-sm text-gray-400">Belum ada tanda tangan</span>
            )}
          </div>

          <input
            ref={signatureInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleUploadSignature}
          />
        </div>

        {message && (
          <div className="mb-4 px-4 py-3 bg-green-50 border border-green-100 rounded-xl text-sm text-green-700">
            {message}
          </div>
        )}

        {error && (
          <div className="mb-4 px-4 py-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600">
            {error}
          </div>
        )}

        <div className="flex gap-2 mb-6">
          <button
            onClick={() => {
              setActiveTab("akun");
              setMessage("");
              setError("");
            }}
            className={`px-5 py-2 rounded-lg text-sm font-semibold border transition-all ${
              activeTab === "akun"
                ? "bg-gray-800 text-white border-gray-800"
                : "bg-white text-gray-600 border-gray-300 hover:bg-gray-50"
            }`}
          >
            Akun
          </button>

          <button
            onClick={() => {
              setActiveTab("password");
              setMessage("");
              setError("");
            }}
            className={`px-5 py-2 rounded-lg text-sm font-semibold border transition-all ${
              activeTab === "password"
                ? "bg-gray-800 text-white border-gray-800"
                : "bg-white text-gray-600 border-gray-300 hover:bg-gray-50"
            }`}
          >
            Password
          </button>
        </div>

        {activeTab === "akun" && (
          <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
            <div>
              <label className="text-sm font-semibold text-gray-700 block mb-1">
                Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formAkun.name}
                onChange={(e) =>
                  setFormAkun((prev) => ({ ...prev, name: e.target.value }))
                }
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:border-teal-400 transition-all"
              />
            </div>

            <div>
              <label className="text-sm font-semibold text-gray-700 block mb-1">
                Email <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                value={formAkun.email}
                onChange={(e) =>
                  setFormAkun((prev) => ({ ...prev, email: e.target.value }))
                }
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:border-teal-400 transition-all"
              />
            </div>

            <div>
              <label className="text-sm font-semibold text-gray-700 block mb-1">
                Username <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formAkun.username}
                onChange={(e) =>
                  setFormAkun((prev) => ({ ...prev, username: e.target.value }))
                }
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:border-teal-400 transition-all"
              />
            </div>

            <div>
              <label className="text-sm font-semibold text-gray-700 block mb-1">
                Phone Number <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formAkun.phone}
                onChange={(e) =>
                  setFormAkun((prev) => ({ ...prev, phone: e.target.value }))
                }
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:border-teal-400 transition-all"
              />
            </div>

            <button
              onClick={() => setShowConfirm(true)}
              disabled={saving}
              className="px-5 py-2.5 bg-teal-500 hover:bg-teal-600 disabled:bg-teal-300 text-white text-sm font-semibold rounded-lg transition-all"
            >
              {saving ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        )}

        {activeTab === "password" && (
          <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
            <div>
              <label className="text-sm font-semibold text-gray-700 block mb-1">
                Password Lama <span className="text-red-500">*</span>
              </label>
              <input
                type="password"
                placeholder="Masukkan Password Lama"
                value={formPassword.oldPassword}
                onChange={(e) =>
                  setFormPassword((prev) => ({
                    ...prev,
                    oldPassword: e.target.value,
                  }))
                }
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:border-teal-400 transition-all"
              />
            </div>

            <div>
              <label className="text-sm font-semibold text-gray-700 block mb-1">
                Password Baru <span className="text-red-500">*</span>
              </label>
              <input
                type="password"
                placeholder="Masukkan Password Baru"
                value={formPassword.newPassword}
                onChange={(e) =>
                  setFormPassword((prev) => ({
                    ...prev,
                    newPassword: e.target.value,
                  }))
                }
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:border-teal-400 transition-all"
              />
            </div>

            <div>
              <label className="text-sm font-semibold text-gray-700 block mb-1">
                Konfirmasi Password Baru <span className="text-red-500">*</span>
              </label>
              <input
                type="password"
                placeholder="Masukkan Konfirmasi Password Baru"
                value={formPassword.confirmPassword}
                onChange={(e) =>
                  setFormPassword((prev) => ({
                    ...prev,
                    confirmPassword: e.target.value,
                  }))
                }
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:border-teal-400 transition-all"
              />
            </div>

            <button
              onClick={handleSavePassword}
              disabled={saving}
              className="px-5 py-2.5 bg-teal-500 hover:bg-teal-600 disabled:bg-teal-300 text-white text-sm font-semibold rounded-lg transition-all"
            >
              {saving ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        )}

        <button
          onClick={handleLogout}
          className="w-full mt-6 py-3 border-2 border-red-400 text-red-500 hover:bg-red-50 font-semibold rounded-xl text-sm transition-all"
        >
          Keluar / Logout
        </button>
      </div>

      {showConfirm && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full mx-4 shadow-xl">
            <h3 className="text-base font-bold text-gray-900 mb-2">
              Konfirmasi Perubahan Data Akun
            </h3>
            <p className="text-sm text-gray-500 mb-6">
              Apakah Anda yakin ingin mengubah data akun ini?
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowConfirm(false)}
                className="px-5 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
              >
                Tidak
              </button>
              <button
                onClick={handleSaveAkun}
                disabled={saving}
                className="px-5 py-2 bg-teal-500 hover:bg-teal-600 text-white rounded-lg text-sm font-semibold"
              >
                {saving ? "Menyimpan..." : "Ya, Ubah"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
