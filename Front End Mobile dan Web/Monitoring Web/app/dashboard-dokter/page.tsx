"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ShieldCheck,
  FileText,
  Bell,
  Clock3,
  CheckCircle,
  XCircle,
  Stethoscope,
  Users,
  UserRound,
} from "lucide-react";
import { useSocket } from "../hooks/useSocket";
import VerifikasiSection, { SuratSakitItem } from "./VerifikasiSection";
import RiwayatSection from "./RiwayatSection";
import WelcomeToast from "../components/WelcomeToast";

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const TEAL = "#4db6ac";
const TEAL_DARK = "#3a9e94";

type Section = "dashboard" | "riwayat" | "verifikasi";

interface DoctorProfile {
  id: number;
  name: string;
  email: string;
  photo: string;
  role: string;
}

const menuItems: { id: Section; label: string; icon: React.ElementType }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "riwayat", label: "Keluhan/Rekam Medis", icon: Stethoscope },
  { id: "verifikasi", label: "Verifikasi Dokter", icon: ShieldCheck },
];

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

function normalizePhotoUrl(photo: string | null | undefined) {
  if (!photo) return "";
  if (photo.startsWith("http://") || photo.startsWith("https://")) return photo;
  return `${BACKEND_URL.replace(/\/+$/, "")}/${photo.replace(/^\/+/, "")}`;
}

function normalizeName(value?: string) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function isWaitingDoctorApproval(status?: string) {
  return status === "pending" || status === "menunggu_approval_dokter";
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div
      style={{
        backgroundColor: "#fff",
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
        <span style={{ fontWeight: 700, fontSize: 32, color: "#111" }}>
          {value}
        </span>
        {icon}
      </div>
    </div>
  );
}


function NotificationCard({
  pending,
  onGoVerifikasi,
}: {
  pending: number;
  onGoVerifikasi: () => void;
}) {
  const hasPending = pending > 0;

  return (
    <div
      style={{
        backgroundColor: hasPending ? "#fff7ed" : "#ecfdf5",
        border: `1px solid ${hasPending ? "#fed7aa" : "#bbf7d0"}`,
        borderLeft: `5px solid ${hasPending ? "#f97316" : "#10b981"}`,
        borderRadius: 12,
        padding: "16px 20px",
        marginBottom: 28,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 16,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div
          style={{
            width: 42,
            height: 42,
            borderRadius: 10,
            backgroundColor: hasPending ? "#ffedd5" : "#d1fae5",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <Bell size={20} color={hasPending ? "#f97316" : "#10b981"} />
        </div>

        <div>
          <div
            style={{
              fontWeight: 700,
              fontSize: 15,
              color: hasPending ? "#9a3412" : "#047857",
              marginBottom: 4,
            }}
          >
            {hasPending ? "Notifikasi Verifikasi" : "Semua Verifikasi Selesai"}
          </div>

          <div
            style={{
              fontSize: 13,
              color: hasPending ? "#9a3412" : "#047857",
              lineHeight: 1.45,
            }}
          >
            {hasPending
              ? `Ada ${pending} surat sakit menunggu verifikasi dokter.`
              : "Tidak ada surat sakit yang menunggu verifikasi saat ini."}
          </div>
        </div>
      </div>

      {hasPending && (
        <button
          onClick={onGoVerifikasi}
          style={{
            backgroundColor: "#f97316",
            color: "#fff",
            border: "none",
            borderRadius: 8,
            padding: "9px 16px",
            fontSize: 13,
            fontWeight: 700,
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          Lihat Verifikasi
        </button>
      )}
    </div>
  );
}

function DashboardOverview({
  list,
  doctorName,
  totalMahasiswa,
  totalNonMahasiswa,
  onGoVerifikasi,
}: {
  list: SuratSakitItem[];
  doctorName: string;
  totalMahasiswa: number;
  totalNonMahasiswa: number;
  onGoVerifikasi: () => void;
}) {
  const total = list.length;
  const pending = list.filter((s) => isWaitingDoctorApproval(s.status)).length;
  const verified = list.filter((s) => s.status === "terverifikasi").length;
  const rejected = list.filter((s) => s.status === "ditolak").length;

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
          Kelola keluhan pasien, rekam medis, dan verifikasi surat sakit dari satu dashboard.
        </p>
      </div>

      <NotificationCard
        pending={pending}
        onGoVerifikasi={onGoVerifikasi}
      />

      <p
        style={{
          fontWeight: 600,
          fontSize: 15,
          color: "#333",
          marginBottom: 16,
        }}
      >
        Statistik Surat Sakit
      </p>

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 28 }}>
        <StatCard
          label="Total Surat Sakit"
          value={total}
          icon={<FileText size={28} color="#333" />}
        />
        <StatCard
          label="Menunggu Verifikasi"
          value={pending}
          icon={<Clock3 size={28} color="#333" />}
        />
        <StatCard
          label="Terverifikasi"
          value={verified}
          icon={<CheckCircle size={28} color="#333" />}
        />
        <StatCard
          label="Ditolak"
          value={rejected}
          icon={<XCircle size={28} color="#333" />}
        />
      </div>

      <p
        style={{
          fontWeight: 600,
          fontSize: 15,
          color: "#333",
          marginBottom: 16,
        }}
      >
        Statistik Total Pasien
      </p>

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
        <StatCard
          label="Total Mahasiswa"
          value={totalMahasiswa}
          icon={<Users size={28} color="#333" />}
        />
        <StatCard
          label="Total Non Mahasiswa"
          value={totalNonMahasiswa}
          icon={<UserRound size={28} color="#333" />}
        />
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
  const [totalMahasiswaStats, setTotalMahasiswaStats] = useState(0);
  const [totalNonMahasiswaStats, setTotalNonMahasiswaStats] = useState(0);
  const [profile, setProfile] = useState<DoctorProfile>({
    id: 0,
    name: "",
    email: "",
    photo: "",
    role: "dokter",
  });

  const fetchPatientStats = useCallback(async () => {
    const token = getToken();
    if (!token) return;

    try {
      const headers = { Authorization: `Bearer ${token}` };

      const [resMahasiswa, resPasienUmum] = await Promise.all([
        fetch(`${BACKEND_URL}/api/web/mahasiswa`, {
          headers,
          cache: "no-store",
        }),
        fetch(`${BACKEND_URL}/api/web/pasien-umum`, {
          headers,
          cache: "no-store",
        }),
      ]);

      const [dataMahasiswa, dataPasienUmum] = await Promise.all([
        resMahasiswa.json().catch(() => ({ data: [] })),
        resPasienUmum.json().catch(() => ({ data: [] })),
      ]);

      setTotalMahasiswaStats(Array.isArray(dataMahasiswa?.data) ? dataMahasiswa.data.length : 0);
      setTotalNonMahasiswaStats(Array.isArray(dataPasienUmum?.data) ? dataPasienUmum.data.length : 0);
    } catch (err) {
      console.error("fetchPatientStats dokter error:", err);
      setTotalMahasiswaStats(0);
      setTotalNonMahasiswaStats(0);
    }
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
      const user = result?.data || result;

      const nextProfile: DoctorProfile = {
        id: Number(user.id || 0),
        name: user.name || "",
        email: user.email || "",
        photo: normalizePhotoUrl(user.photoUrl || user.photo),
        role: user.role || "dokter",
      };

      setProfile(nextProfile);
      return nextProfile;
    } catch (err) {
      console.error("fetchProfile dokter error:", err);
      return null;
    } finally {
      setAuthChecking(false);
    }
  }, [router]);

  const filterByDoctor = useCallback(
    (items: SuratSakitItem[], doctorId: number, doctorName: string) => {
      const normalizedDoctorName = normalizeName(doctorName);

      return items.filter((item) => {
        const byId =
          doctorId > 0 &&
          typeof item.dokter_id === "number" &&
          Number(item.dokter_id) === doctorId;

        const byName =
          !!normalizedDoctorName &&
          normalizeName(item.nama_dokter) === normalizedDoctorName;

        return byId || byName;
      });
    },
    []
  );

  const fetchSurat = useCallback(
    async (doctorId?: number, doctorName?: string) => {
      setLoadingSurat(true);
      try {
        const headers = { Authorization: `Bearer ${getToken()}` };

        const [resMhs, resUmum] = await Promise.all([
          fetch(`${BACKEND_URL}/api/web/surat-sakit`, {
            headers,
            cache: "no-store",
          }),
          fetch(`${BACKEND_URL}/api/web/surat-sakit-umum`, {
            headers,
            cache: "no-store",
          }),
        ]);

        const [dataMhs, dataUmum] = await Promise.all([
          resMhs.json().catch(() => ({ data: [] })),
          resUmum.json().catch(() => ({ data: [] })),
        ]);

        const mhsRows: SuratSakitItem[] = (dataMhs.data ?? []).map((s: any) => ({
          ...s,
          tipe: "mahasiswa" as const,
          nama_pasien: s.nama_pasien || s.nama || "-",
        }));

        const umumRows: SuratSakitItem[] = (dataUmum.data ?? []).map((s: any) => ({
          ...s,
          tipe: "umum" as const,
          nama_pasien: s.nama_pasien || s.nama || "-",
        }));

        const combined = [...mhsRows, ...umumRows].sort((a, b) => {
          const rank: Record<string, number> = {
            menunggu_approval_dokter: 0,
            pending: 0,
            ditolak: 1,
            terverifikasi: 2,
          };
          const dr = (rank[a.status] ?? 3) - (rank[b.status] ?? 3);
          if (dr !== 0) return dr;
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        });

        const finalDoctorId = doctorId ?? profile.id;
        const finalDoctorName = doctorName ?? profile.name;

        setSuratList(filterByDoctor(combined, finalDoctorId, finalDoctorName));
      } catch (err) {
        console.error("fetchSurat dokter error:", err);
        setSuratList([]);
      } finally {
        setLoadingSurat(false);
      }
    },
    [filterByDoctor, profile.id, profile.name]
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
      await fetchPatientStats();

      if (currentProfile) {
        await fetchSurat(currentProfile.id, currentProfile.name);
      }
    };

    init();
  }, [fetchProfile, fetchPatientStats, fetchSurat, router]);

  useEffect(() => {
    const handleFocusOrVisible = async () => {
      const currentProfile = await fetchProfile();
      await fetchPatientStats();

      if (currentProfile) {
        fetchSurat(currentProfile.id, currentProfile.name);
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") handleFocusOrVisible();
    };

    window.addEventListener("focus", handleFocusOrVisible);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("focus", handleFocusOrVisible);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [fetchProfile, fetchPatientStats, fetchSurat]);

  const refreshSuratDokter = async () => {
    await fetchPatientStats();

    if (profile.id > 0) {
      fetchSurat(profile.id, profile.name);
      return;
    }

    const currentProfile = await fetchProfile();
    if (currentProfile) {
      fetchSurat(currentProfile.id, currentProfile.name);
    }
  };

  useSocket({
    "rekam_medis:baru": refreshSuratDokter,
    "surat_sakit:baru": refreshSuratDokter,
    "surat_sakit:update": refreshSuratDokter,
    "pasien:baru": refreshSuratDokter,
    "pasien:hapus": refreshSuratDokter,
    "pasien_umum:baru": refreshSuratDokter,
    "pasien_umum:hapus": refreshSuratDokter,
  });

  const pendingCount = useMemo(
    () => suratList.filter((s) => s.status === "pending").length,
    [suratList]
  );

  const inisial = profile.name
    ? profile.name
        .trim()
        .split(" ")
        .slice(0, 2)
        .map((w) => w[0])
        .join("")
        .toUpperCase()
    : "DR";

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
      <Suspense fallback={null}>
        <WelcomeToast role="dokter" />
      </Suspense>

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
            width={67}
            height={48}
            style={{ objectFit: "contain" }}
          />
          <div>
            <div style={{ fontWeight: 700, fontSize: 18, color: "#111" }}>
              Data Rekam Medis
            </div>
            <div style={{ fontSize: 12, color: "#888" }}>
              Dashboard dokter dan verifikasi surat sakit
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
              {profile.name || "DOKTER"}
            </div>
            <div style={{ fontSize: 12, color: "#888" }}>Dokter</div>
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
                  minHeight: 49,
                  borderRadius: 999,
                  border: isActive ? "none" : "1px solid #e0e0e0",
                  backgroundColor: isActive ? TEAL : "#fff",
                  color: isActive ? "#fff" : "#333",
                  fontWeight: isActive ? 700 : 500,
                  fontSize: 13,
                  lineHeight: 1.1,
                  cursor: "pointer",
                  textAlign: "left",
                  transition: "all 0.15s",
                }}
              >
                <Icon size={20} style={{ flexShrink: 0 }} />
                <span
                  style={{
                    flex: 1,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {item.label}
                </span>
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
            <DashboardOverview
              list={suratList}
              doctorName={profile.name}
              totalMahasiswa={totalMahasiswaStats}
              totalNonMahasiswa={totalNonMahasiswaStats}
              onGoVerifikasi={() => setActiveSection("verifikasi")}
            />
          </div>

          <div style={{ display: activeSection === "riwayat" ? "block" : "none" }}>
            {activeSection === "riwayat" && (
              <RiwayatSection
                doctorId={profile.id}
                doctorName={profile.name}
                onRekamMedisChanged={refreshSuratDokter}
              />
            )}
          </div>

          <div style={{ display: activeSection === "verifikasi" ? "block" : "none" }}>
            {activeSection === "verifikasi" && (
              <VerifikasiSection
                list={suratList}
                loading={loadingSurat}
                profileId={profile.id}
                profileName={profile.name}
                onRefresh={() => fetchSurat(profile.id, profile.name)}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
