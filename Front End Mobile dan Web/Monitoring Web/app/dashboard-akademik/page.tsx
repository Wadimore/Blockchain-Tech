"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { LayoutDashboard, Users, Download, ClipboardList } from "lucide-react";
import DataMahasiswaAkademikSection from "./DataMahasiswaAkademikSection";
import UnduhSuratSection from "./UnduhSuratSection";
import {
  formatRoleLabel,
  getInitials,
  getProfileDisplayName,
  mapUserProfile,
  persistDisplayNameCookie,
} from "@/lib/userProfile";

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const menuItems = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "pasien", label: "Data Mahasiswa", icon: Users },
  { id: "unduh", label: "Unduh Surat", icon: Download },
];

const TEAL = "#4db6ac";
const TEAL_DARK = "#3a9e94";

function getToken() {
  if (typeof document === "undefined") return "";
  return (
    document.cookie
      .split("; ")
      .find((r) => r.startsWith("token="))
      ?.split("=")[1] || ""
  );
}

type MahasiswaCountRow = {
  id: number;
  nama: string;
};

type SuratSakitRow = {
  id: string;
  status?: string;
  created_at?: string;
  updated_at?: string;
  verified_at?: string;
  tanggal?: string;
};

function isSameDay(dateA: Date, dateB: Date) {
  return (
    dateA.getDate() === dateB.getDate() &&
    dateA.getMonth() === dateB.getMonth() &&
    dateA.getFullYear() === dateB.getFullYear()
  );
}

export default function DashboardAkademikPage() {
  const router = useRouter();

  const [active, setActive] = useState("dashboard");
  const [namaUser, setNamaUser] = useState("akademik");
  const [inisial, setInisial] = useState("AK");
  const [roleLabel, setRoleLabel] = useState("akademik");
  const [photoUrl, setPhotoUrl] = useState("");

  const [filterStats, setFilterStats] = useState("Semua");
  const [showFilter, setShowFilter] = useState(false);

  const [loadingDashboard, setLoadingDashboard] = useState(false);
  const [mahasiswaList, setMahasiswaList] = useState<MahasiswaCountRow[]>([]);
  const [suratList, setSuratList] = useState<SuratSakitRow[]>([]);

  useEffect(() => {
    const init = async () => {
      const token = getToken();

      if (!token) {
        router.push("/login");
        return;
      }

      setLoadingDashboard(true);

      try {
        const headers = {
          Authorization: `Bearer ${token}`,
        };

        const [
          profileRes,
          mahasiswaRes,
          suratMhsRes,
          suratUmumRes,
        ] = await Promise.all([
          fetch(`${BACKEND_URL}/api/web/user/profile`, {
            headers,
            cache: "no-store",
          }),
          fetch(`${BACKEND_URL}/api/web/mahasiswa`, {
            headers,
            cache: "no-store",
          }),
          fetch(`${BACKEND_URL}/api/web/surat-sakit`, {
            headers,
            cache: "no-store",
          }),
          fetch(`${BACKEND_URL}/api/web/surat-sakit-umum`, {
            headers,
            cache: "no-store",
          }),
        ]);

        if (profileRes.status === 401 || profileRes.status === 403) {
          router.push("/login");
          return;
        }

        const profileData = await profileRes.json().catch(() => null);

        if (profileRes.ok && profileData) {
          const profile = mapUserProfile(profileData, "akademik", BACKEND_URL);
          const finalName = getProfileDisplayName(profile, "akademik");
          setNamaUser(finalName);
          setInisial(getInitials(finalName, "AK"));
          setRoleLabel(formatRoleLabel(profile.role, "akademik"));
          setPhotoUrl(profile.photo);
          persistDisplayNameCookie(profile, "akademik");
        }

        const mahasiswaData = await mahasiswaRes.json().catch(() => null);
        if (mahasiswaRes.ok && mahasiswaData?.success) {
          setMahasiswaList(Array.isArray(mahasiswaData.data) ? mahasiswaData.data : []);
        } else {
          setMahasiswaList([]);
        }

        const suratMhsData = await suratMhsRes.json().catch(() => null);
        const suratUmumData = await suratUmumRes.json().catch(() => null);

        const suratMhs = Array.isArray(suratMhsData?.data) ? suratMhsData.data : [];
        const suratUmum = Array.isArray(suratUmumData?.data) ? suratUmumData.data : [];

        const verifiedOnly = [...suratMhs, ...suratUmum].filter(
          (item: SuratSakitRow) => item.status === "terverifikasi"
        );

        setSuratList(verifiedOnly);
      } catch (err) {
        console.error("Gagal memuat dashboard akademik:", err);
        setMahasiswaList([]);
        setSuratList([]);
      } finally {
        setLoadingDashboard(false);
      }
    };

    init();
  }, [router]);

  const totalDataMahasiswa = useMemo(() => mahasiswaList.length, [mahasiswaList]);

  const totalSuratSakit = useMemo(() => {
    const now = new Date();

    return suratList.filter((item) => {
      const rawDate =
        item.verified_at || item.tanggal || item.updated_at || item.created_at;

      if (!rawDate) return false;

      const date = new Date(rawDate);
      if (Number.isNaN(date.getTime())) return false;

      if (filterStats === "Hari Ini") {
        return isSameDay(date, now);
      }

      if (filterStats === "Bulan Ini") {
        return (
          date.getMonth() === now.getMonth() &&
          date.getFullYear() === now.getFullYear()
        );
      }

      return true;
    }).length;
  }, [suratList, filterStats]);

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
          onClick={() => router.push("/dashboard-akademik/profile")}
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
              alt="Profil"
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
            <div style={{ fontSize: 12, color: "#888", textTransform: "capitalize" }}>{roleLabel}</div>
          </div>
        </button>
      </header>

      <div style={{ display: "flex", flex: 1 }}>
        <aside
          style={{
            width: 220,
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
                <Icon size={20} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        <main style={{ flex: 1, padding: "24px 32px" }}>
          {loadingDashboard && (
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
              Memuat dashboard...
            </div>
          )}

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
                Pantau aktivitas terkini dan kelola data mahasiswa dari sini
              </p>
            </div>

            <div style={{ position: "relative", display: "inline-block", marginBottom: 20 }}>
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
                        borderBottom: i < 2 ? "1px solid #f0f0f0" : "none",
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

          <div style={{ display: active === "pasien" ? "block" : "none" }}>
            <DataMahasiswaAkademikSection />
          </div>

          <div style={{ display: active === "unduh" ? "block" : "none" }}>
            <UnduhSuratSection />
          </div>
        </main>
      </div>
    </div>
  );
}
