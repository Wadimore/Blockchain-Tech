"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";

const BACKEND_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

type LoginResponse = {
  token?: string;
  role?: string;
  name?: string;
  user?: {
    id?: number;
    name?: string;
    username?: string;
    role?: string;
  };
  message?: string;
};

function setCookie(name: string, value: string, maxAge = 86400) {
  document.cookie = `${name}=${encodeURIComponent(
    value
  )}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

function getCookie(name: string) {
  if (typeof document === "undefined") return "";
  return (
    document.cookie
      .split("; ")
      .find((row) => row.startsWith(`${name}=`))
      ?.split("=")[1] || ""
  );
}

function dashboardForRole(role: string) {
  if (role === "admin") return "/dashboard-admin";
  if (role === "akademik") return "/dashboard-akademik";
  if (role === "dokter") return "/dashboard-dokter";
  return "";
}

export default function LoginPage() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = getCookie("token");
    const role = decodeURIComponent(getCookie("role"));
    const dashboardHref = dashboardForRole(role);

    if (token && dashboardHref) {
      router.replace(dashboardHref);
    }
  }, [router]);

  const handleLogin = async () => {
    const cleanUsername = username.trim();

    if (!cleanUsername || !password) {
      setError("Harap isi username dan password.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);

      const res = await fetch(`${BACKEND_URL}/api/web/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: cleanUsername,
          password,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      const data: LoginResponse = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.message || "Login gagal. Periksa username dan password.");
        setLoading(false);
        return;
      }

      const token = data.token || "";
      const role = data.role || data.user?.role || "";
      const userName = data.user?.name || data.name || cleanUsername;

      if (!token) {
        setError("Token login tidak ditemukan. Hubungi administrator.");
        setLoading(false);
        return;
      }

      if (!role) {
        setError("Role akun tidak ditemukan. Hubungi administrator.");
        setLoading(false);
        return;
      }

      setCookie("token", token);
      setCookie("role", role);
      setCookie("user_name", userName);

      if (role === "admin") {
        router.replace("/dashboard-admin?welcome=1");
        return;
      }

      if (role === "akademik") {
        router.replace("/dashboard-akademik?welcome=1");
        return;
      }

      if (role === "dokter") {
        router.replace("/dashboard-dokter?welcome=1");
        return;
      }

      setError("Role tidak dikenali. Hubungi administrator.");
      setLoading(false);
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") {
        setError("Server tidak merespons. Pastikan backend sudah berjalan.");
      } else {
        setError("Terjadi kesalahan jaringan. Coba lagi.");
      }

      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden">
      <div className="absolute inset-0">
        <Image
          src="/reservasi.png"
          alt="Hospital background"
          fill
          className="object-cover object-center"
          priority
        />
        <div className="absolute inset-0 bg-white/10" />
      </div>

      <div className="w-full max-w-xs bg-white/70 backdrop-blur-md rounded-3xl shadow-2xl border border-white/60 p-8 relative z-10 animate-[fadeUp_0.6s_ease_both]">
        <div className="text-center mb-6">
          <Link
            href="/"
            className="text-sm text-teal-500 hover:text-teal-700 font-medium transition-colors"
          >
            ← Kembali ke Beranda
          </Link>
        </div>

        <div className="flex flex-col items-center mb-6">
          <div className="w-14 h-14 bg-teal-50 rounded-2xl flex items-center justify-center mb-3 border border-teal-100">
            <Image
              src="/logo.png"
              alt="DipoVerify"
              width={50}
              height={36}
              className="object-contain"
              style={{ width: 50, height: "auto" }}
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          </div>

          <h1 className="text-xl font-bold text-gray-900">DipoVerify</h1>

          <p className="text-xs text-teal-500 font-medium mt-0.5">
            Website Monitoring - Rekam Data Medis
          </p>
        </div>

        <div className="h-px bg-gray-100 mb-6" />

        <div className="flex justify-center mb-5">
          <div className="w-12 h-12 bg-teal-50 border border-teal-100 rounded-full flex items-center justify-center">
            <ShieldCheck className="w-6 h-6 text-teal-500" />
          </div>
        </div>

        <h2 className="text-xl font-bold text-center text-gray-900 mb-6">
          Masuk ke Akun
        </h2>

        <div className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-gray-500 block mb-1.5">
              Username
            </label>

            <input
              type="text"
              placeholder="Masukkan username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleLogin()}
              disabled={loading}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm outline-none bg-gray-50 focus:border-teal-400 focus:bg-white transition-all disabled:opacity-60"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-500 block mb-1.5">
              Password
            </label>

            <input
              type="password"
              placeholder="Masukkan password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleLogin()}
              disabled={loading}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm outline-none bg-gray-50 focus:border-teal-400 focus:bg-white transition-all disabled:opacity-60"
            />
          </div>

          <button
            onClick={handleLogin}
            disabled={loading}
            className="w-full py-3 bg-teal-500 hover:bg-teal-600 disabled:bg-teal-300 text-white font-semibold rounded-xl text-sm transition-all duration-200 hover:-translate-y-0.5 shadow-lg shadow-teal-200 mt-2"
          >
            {loading ? "Memproses..." : "Login →"}
          </button>
        </div>

        {error && (
          <div className="mt-4 px-4 py-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600 text-center">
            {error}
          </div>
        )}

        <p className="text-center text-xs text-gray-300 mt-6">
          Hanya untuk pengguna yang terdaftar
        </p>
      </div>

      <style>{`
        @keyframes fadeUp {
          from {
            opacity: 0;
            transform: translateY(24px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </main>
  );
}
