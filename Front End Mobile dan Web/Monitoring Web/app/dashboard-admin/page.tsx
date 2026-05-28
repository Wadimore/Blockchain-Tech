"use client";

import { Suspense, useState, useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  FileText,
  ClipboardList,
  ClipboardCheck,
  CalendarCheck,
  UserRound,
} from "lucide-react";
import { initialPasienData, Pasien } from "./sharedData";
import { initialPasienUmumData, PasienUmum } from "./DataPasienUmumSection";
import DataMahasiswaSection from "./DataMahasiswaSection";
import DataPasienUmumSection from "./DataPasienUmumSection";
import GenerateSuratSection from "./GenerateSuratSection";
import SKSSection from "./SKSSection";
import ReservasiSection from "./ReservasiSection";
import WelcomeToast from "../components/WelcomeToast";

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const menuItems = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "reservasi", label: "Data Reservasi", icon: CalendarCheck },
  { id: "pasien", label: "Data Mahasiswa", icon: Users },
  { id: "pasienUmum", label: "Data Non Mahasiswa", icon: UserRound },
  { id: "generate", label: "Generate Surat Sakit", icon: FileText },
  { id: "sks", label: "Surat Keterangan Sakit (SKS)", icon: ClipboardCheck },
];

const TEAL = "#4db6ac";
const TEAL_DARK = "#3a9e94";

function dashboardForRole(role: string): string {
  if (role === "admin") return "/dashboard-admin";
  if (role === "akademik") return "/dashboard-akademik";
  if (role === "dokter") return "/dashboard-dokter";
  return "/login";
}

const bulanMap: Record<string, number> = {
  Januari: 0,
  Februari: 1,
  Maret: 2,
  April: 3,
  Mei: 4,
  Juni: 5,
  Juli: 6,
  Agustus: 7,
  September: 8,
  Oktober: 9,
  November: 10,
  Desember: 11,
};

function parseTanggal(tanggal: string): Date | null {
  if (!tanggal || tanggal === "-") return null;

  if (tanggal.includes("/")) {
    const [d, m, y] = tanggal.split("/").map(Number);
    return new Date(y, m - 1, d);
  }

  const parts = tanggal.split(", ");
  if (parts.length === 2) {
    const tokens = parts[1].split(" ");
    if (tokens.length >= 3) {
      return new Date(
        parseInt(tokens[2]),
        bulanMap[tokens[1]] ?? 0,
        parseInt(tokens[0])
      );
    }
  }

  return null;
}

export default function DashboardAdminPage() {
  const router = useRouter();
  const [active, setActive] = useState("dashboard");
  const [namaUser, setNamaUser] = useState("Administrator");
  const [inisial, setInisial] = useState("SA");
  const [pasienList, setPasienList] = useState<Pasien[]>(initialPasienData);
  const [pasienUmumList, setPasienUmumList] =
    useState<PasienUmum[]>(initialPasienUmumData);
  const [filterStats, setFilterStats] = useState("Semua");
  const [showFilter, setShowFilter] = useState(false);
  const [loadingPasien, setLoadingPasien] = useState(false);
  const [photoUrl, setPhotoUrl] = useState("");
  const [totalMahasiswaStats, setTotalMahasiswaStats] = useState<number>(0);
  const [authorized, setAuthorized] = useState(false);

  const getCookie = (name: string): string => {
    if (typeof document === "undefined") return "";
    return (
      document.cookie
        .split("; ")
        .find((r) => r.startsWith(`${name}=`))
        ?.split("=")[1] || ""
    );
  };

  const getToken = (): string => getCookie("token");
  const getRole = (): string => decodeURIComponent(getCookie("role"));

  const fetchMahasiswaStats = async (token: string) => {
    if (!token) return;

    try {
      const res = await fetch(`${BACKEND_URL}/api/web/mahasiswa`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setTotalMahasiswaStats((data.data ?? []).length);
      }
    } catch {
      // tetap pakai 0
    }
  };

  const fetchPasienUmumList = async (token: string) => {
    if (!token) return;

    setLoadingPasien(true);

    try {
      const res = await fetch(`${BACKEND_URL}/api/web/pasien-umum`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();

      if (res.ok && data.success && data.data) {
        const normalized = data.data.map((p: PasienUmum) => ({
          ...p,
          jadwalMenunggu: p.jadwalMenunggu ?? [],
          jadwalSelesai: p.jadwalSelesai ?? [],
        }));

        setPasienUmumList(normalized);
      }
    } catch {
      // list kosong
    } finally {
      setLoadingPasien(false);
    }
  };

  const fetchPasienList = async (token: string) => {
    if (!token) return;

    try {
      const res = await fetch(`${BACKEND_URL}/api/web/pasien`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();

      if (res.ok && data.success && data.data?.length > 0) {
        const normalized = data.data.map((p: Pasien) => ({
          ...p,
          jadwalMenunggu: p.jadwalMenunggu ?? [],
          jadwalSelesai: p.jadwalSelesai ?? [],
        }));

        setPasienList(normalized);
      }
    } catch {
      // tetap pakai initialPasienData
    }
  };

  const handleAddPasienUmum = (p: PasienUmum) =>
    setPasienUmumList((prev) => [...prev, p]);

  const handleDeletePasienUmum = (id: number) =>
    setPasienUmumList((prev) => prev.filter((p) => p.id !== id));

  useEffect(() => {
    const init = async () => {
      const token = getToken();
      const currentRole = getRole();

      if (!token) {
        router.replace("/login");
        return;
      }

      if (currentRole && currentRole !== "admin") {
        setAuthorized(false);
        router.replace(dashboardForRole(currentRole));
        return;
      }

      try {
        const res = await fetch(`${BACKEND_URL}/api/web/user/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.status === 401) {
          router.replace("/login");
          return;
        }

        const data = await res.json();
        if (!res.ok) {
          router.replace("/login");
          return;
        }

        const profile = data.data || data.user || data;
        const profileRole = profile?.role || data.role || currentRole;

        if (profileRole && profileRole !== "admin") {
          document.cookie = `role=${encodeURIComponent(profileRole)}; path=/; max-age=86400; SameSite=Lax`;
          setAuthorized(false);
          router.replace(dashboardForRole(profileRole));
          return;
        }

        setAuthorized(true);
        if (profile.photoUrl) setPhotoUrl(profile.photoUrl);

        if (profile.name) {
          setNamaUser(profile.name);

          const parts = profile.name.trim().split(" ");
          setInisial(
            (parts.length >= 2
              ? parts[0][0] + parts[1][0]
              : parts[0].substring(0, 2)
            ).toUpperCase()
          );
        }
      } catch {
        if (currentRole !== "admin") {
          setAuthorized(false);
          router.replace(dashboardForRole(currentRole));
          return;
        }

        setAuthorized(true);
        const name = localStorage.getItem("user_name");

        if (name) {
          setNamaUser(name);

          const parts = name.trim().split(" ");
          setInisial(
            (parts.length >= 2
              ? parts[0][0] + parts[1][0]
              : parts[0].substring(0, 2)
            ).toUpperCase()
          );
        }
      }

      await fetchMahasiswaStats(token);
      await fetchPasienList(token);
      await fetchPasienUmumList(token);
    };

    init();
  }, []);

  useEffect(() => {
    const enforceRole = () => {
      const token = getToken();
      const role = getRole();

      if (!token) {
        setAuthorized(false);
        router.replace("/login");
        return;
      }

      if (role && role !== "admin") {
        setAuthorized(false);
        router.replace(dashboardForRole(role));
      }
    };

    window.addEventListener("pageshow", enforceRole);
    return () => window.removeEventListener("pageshow", enforceRole);
  }, []);

  const today = new Date();
  const todayStr = today.toLocaleDateString("id-ID");

  const isInFilter = (tanggal: string): boolean => {
    if (filterStats === "Semua") return true;

    const date = parseTanggal(tanggal);
    if (!date) return false;

    if (filterStats === "Hari Ini") {
      return date.toLocaleDateString("id-ID") === todayStr;
    }

    if (filterStats === "Bulan Ini") {
      return (
        date.getMonth() === today.getMonth() &&
        date.getFullYear() === today.getFullYear()
      );
    }

    return true;
  };

  const allJadwalMhs = pasienList.flatMap((p) => [
    ...(p.jadwalMenunggu ?? []),
    ...(p.jadwalSelesai ?? []),
  ]);

  const allJadwalUmum = pasienUmumList.flatMap((p) => [
    ...(p.jadwalMenunggu ?? []),
    ...(p.jadwalSelesai ?? []),
  ]);

  const totalSuratSakit = [...allJadwalMhs, ...allJadwalUmum].filter((j) =>
    isInFilter(j.tanggal)
  ).length;

  const totalDataMahasiswa =
    filterStats === "Semua"
      ? totalMahasiswaStats
      : pasienList.filter((p) =>
          [...(p.jadwalMenunggu ?? []), ...(p.jadwalSelesai ?? [])].some((j) =>
            isInFilter(j.tanggal)
          )
        ).length;

  const totalDataUmum =
    filterStats === "Semua"
      ? pasienUmumList.length
      : pasienUmumList.filter((p) =>
          [...(p.jadwalMenunggu ?? []), ...(p.jadwalSelesai ?? [])].some((j) =>
            isInFilter(j.tanggal)
          )
        ).length;

  const validMenuIds = [
    "dashboard",
    "reservasi",
    "pasien",
    "pasienUmum",
    "generate",
    "sks",
  ];

  if (!authorized) return null;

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
      <Suspense fallback={null}>
        <WelcomeToast role="admin" />
      </Suspense>

      {/* TOPBAR */}
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "12px 24px",
          backgroundColor: "#ffffff",
          borderBottom: "1px solid #e0e0e0",
          position: "sticky",
          top: 0,
          zIndex: 50,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Image
            src="/logo.png"
            alt="DipoVerify Logo"
            width={67}
            height={48}
            style={{ objectFit: "contain" }}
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
          onClick={() => router.push("/dashboard-admin/profile")}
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
          {photoUrl ? (
            <img
              src={photoUrl}
              alt="Foto Profil"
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
              {namaUser}
            </div>
            <div style={{ fontSize: 12, color: "#888" }}>Administrator</div>
          </div>
        </button>
      </header>

      {/* BODY */}
      <div style={{ display: "flex", flex: 1 }}>
        {/* SIDEBAR */}
        <aside
          style={{
            width: 230,
            backgroundColor: "#ffffff",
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
            const isActive = active === item.id;

            return (
              <button
                key={item.id}
                onClick={() => setActive(item.id)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "12px 16px",
                  borderRadius: 999,
                  border: isActive ? "none" : "1px solid #e0e0e0",
                  backgroundColor: isActive ? TEAL : "#ffffff",
                  color: isActive ? "#ffffff" : "#333333",
                  fontWeight: isActive ? 700 : 500,
                  fontSize: 13,
                  cursor: "pointer",
                  textAlign: "left",
                  transition: "all 0.15s",
                }}
              >
                <Icon size={20} style={{ flexShrink: 0 }} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* KONTEN */}
        <main style={{ flex: 1, padding: "24px 32px" }}>
          {loadingPasien && (
            <div
              style={{
                position: "fixed",
                top: 16,
                right: 24,
                backgroundColor: TEAL,
                color: "#fff",
                padding: "8px 16px",
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
                zIndex: 100,
                boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
              }}
            >
              Memuat data...
            </div>
          )}

          {/* ── DASHBOARD ─────────────────────────────────── */}
          <div style={{ display: active === "dashboard" ? "block" : "none" }}>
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
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: 22,
                  margin: 0,
                }}
              >
                Selamat Datang, {namaUser}!
              </h2>
              <p
                style={{
                  color: "rgba(255,255,255,0.85)",
                  fontSize: 14,
                  marginTop: 6,
                }}
              >
                Pantau aktivitas terkini dan kelola data dari sini
              </p>
            </div>

            {/* Filter */}
            <div
              style={{
                position: "relative",
                display: "inline-block",
                marginBottom: 20,
              }}
            >
              <button
                onClick={() => setShowFilter(!showFilter)}
                style={{
                  padding: "8px 12px",
                  border: "1px solid #d0d0d0",
                  borderRadius: 8,
                  backgroundColor: "#ffffff",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <line x1="4" y1="6" x2="20" y2="6" />
                  <line x1="8" y1="12" x2="16" y2="12" />
                  <line x1="11" y1="18" x2="13" y2="18" />
                </svg>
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
                  {["Hari Ini", "Bulan Ini", "Semua"].map((f, i) => (
                    <div
                      key={f}
                      onClick={() => {
                        setFilterStats(f);
                        setShowFilter(false);
                      }}
                      style={{
                        padding: "11px 16px",
                        fontSize: 13,
                        cursor: "pointer",
                        backgroundColor: filterStats === f ? TEAL : "#fff",
                        color: filterStats === f ? "#fff" : "#333",
                        fontWeight: filterStats === f ? 600 : 400,
                        borderBottom: i < 2 ? "1px solid #f0f0f0" : "none",
                      }}
                      onMouseEnter={(e) => {
                        if (filterStats !== f) {
                          e.currentTarget.style.backgroundColor = "#f5f5f5";
                        }
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor =
                          filterStats === f ? TEAL : "#fff";
                      }}
                    >
                      {f}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <p
              style={{
                fontWeight: 600,
                fontSize: 15,
                color: "#333",
                marginBottom: 16,
              }}
            >
              Statistik {filterStats}
            </p>

            <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
              {[
                {
                  label: "Total Surat Sakit",
                  value: totalSuratSakit,
                  icon: <ClipboardList size={28} color="#333" />,
                },
                {
                  label: "Total Data Mahasiswa",
                  value: totalDataMahasiswa,
                  icon: <Users size={28} color="#333" />,
                },
                {
                  label: "Total Non Mahasiswa",
                  value: totalDataUmum,
                  icon: <UserRound size={28} color="#333" />,
                },
              ].map(({ label, value, icon }) => (
                <div
                  key={label}
                  style={{
                    backgroundColor: "#ffffff",
                    border: "1px solid #e0e0e0",
                    borderRadius: 12,
                    padding: "20px 24px 16px 24px",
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
          </div>

          {/* ── DATA RESERVASI ────────────────────────────── */}
          <div style={{ display: active === "reservasi" ? "block" : "none" }}>
            <ReservasiSection />
          </div>

          {/* ── DATA MAHASISWA (read-only) ────────────────── */}
          <div style={{ display: active === "pasien" ? "block" : "none" }}>
            {active === "pasien" && <DataMahasiswaSection />}
          </div>

          {/* ── DATA NON MAHASISWA ────────────────────────── */}
          <div style={{ display: active === "pasienUmum" ? "block" : "none" }}>
            <DataPasienUmumSection
              pasienUmumList={pasienUmumList}
              onAddPasienUmum={handleAddPasienUmum}
              onDeletePasienUmum={handleDeletePasienUmum}
            />
          </div>

          {/* ── GENERATE SURAT SAKIT ──────────────────────── */}
          <div style={{ display: active === "generate" ? "block" : "none" }}>
            <GenerateSuratSection />
          </div>

          {/* ── SKS ───────────────────────────────────────── */}
          <div style={{ display: active === "sks" ? "block" : "none" }}>
            <SKSSection />
          </div>

          {/* ── FALLBACK ──────────────────────────────────── */}
          {!validMenuIds.includes(active) && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                height: 300,
                color: "#aaa",
                fontSize: 16,
              }}
            >
              Halaman
              <strong style={{ marginLeft: 6, color: "#555" }}>
                {menuItems.find((m) => m.id === active)?.label}
              </strong>
              — coming soon
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
