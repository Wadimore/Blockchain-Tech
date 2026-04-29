"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  BadgeCheck,
  Building2,
  CalendarClock,
  CalendarDays,
  Database,
  FileCheck2,
  Hash,
  ShieldCheck,
  ShieldX,
  Stethoscope,
  UserRound,
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

type PasienType = "mahasiswa" | "umum";

interface LedgerData {
  id?: string;
  hash?: string;
  dokterID?: string;
  klinikID?: string;
  pasienID?: string;
  tanggalTerbit?: string;
  status?: string;
  revokeReason?: string;
  createdAt?: string;
}

interface SuratData {
  id?: string;
  nama_pasien?: string;
  nim?: string;
  fakultas?: string;
  jurusan?: string;
  alamat?: string;
  tanggal_mulai?: string;
  tanggal_selesai?: string;
  tanggal_periksa?: string;
  nama_dokter?: string;
  diagnosa?: string;
  hash_blockchain?: string;
  verified_at?: string;
}

interface VerifyResponse {
  success?: boolean;
  verified?: boolean;
  status?: string;
  message?: string;
  hash_valid?: boolean;
  blockchain?: {
    valid?: boolean;
    reason?: string;
    data?: LedgerData;
  };
  data?: SuratData;
}

interface VerifyResult {
  tipe: PasienType;
  httpStatus: number;
  body: VerifyResponse;
}

function endpointFor(id: string, tipe: PasienType) {
  return tipe === "umum"
    ? `${API_URL}/api/surat-sakit-umum/${id}/verify`
    : `${API_URL}/api/surat-sakit/${id}/verify`;
}

async function fetchVerify(id: string, tipe: PasienType): Promise<VerifyResult> {
  const res = await fetch(endpointFor(id, tipe), { cache: "no-store" });
  const body = (await res.json().catch(() => ({}))) as VerifyResponse;
  return { tipe, httpStatus: res.status, body };
}

function formatDate(value?: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

function formatDateTime(value?: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function isExpired(value?: string | null) {
  if (!value) return false;
  return new Date(value) < new Date(new Date().toDateString());
}

function shortHash(value?: string | null) {
  if (!value) return "-";
  if (value.length <= 22) return value;
  return `${value.slice(0, 12)}...${value.slice(-10)}`;
}

function statusCopy(status?: string, verified?: boolean) {
  if (verified) {
    return {
      tone: "valid" as const,
      title: "Surat Terverifikasi",
      subtitle: "Dokumen cocok dengan catatan blockchain dan masih berlaku.",
      icon: ShieldCheck,
    };
  }

  if (status === "EXPIRED") {
    return {
      tone: "expired" as const,
      title: "Surat Asli, Masa Berlaku Selesai",
      subtitle: "Dokumen cocok dengan blockchain, tetapi periode sakit sudah berakhir.",
      icon: AlertTriangle,
    };
  }

  if (status === "REVOKED") {
    return {
      tone: "invalid" as const,
      title: "Surat Dicabut",
      subtitle: "Dokumen pernah diterbitkan, tetapi status ledger menunjukkan pencabutan.",
      icon: ShieldX,
    };
  }

  return {
    tone: "invalid" as const,
    title: "Surat Tidak Valid",
    subtitle: "Dokumen tidak dapat diverifikasi sebagai surat aktif.",
    icon: ShieldX,
  };
}

function DetailRow({
  icon: Icon,
  label,
  value,
  mono = false,
  expired = false,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  mono?: boolean;
  expired?: boolean;
}) {
  return (
    <div className="flex items-start gap-3 border-t border-slate-200 py-3 first:border-t-0">
      <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${expired ? "bg-red-50 text-red-600" : "bg-slate-100 text-teal-700"}`}>
        <Icon size={16} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
        <div className={`mt-0.5 break-words text-sm font-semibold ${expired ? "text-red-600" : "text-slate-900"} ${mono ? "font-mono" : ""}`}>
          {value || "-"}
          {expired && <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-600">Kadaluarsa</span>}
        </div>
      </div>
    </div>
  );
}

function LoadingState() {
  return (
    <section className="mx-auto flex min-h-[62vh] max-w-4xl items-center justify-center px-5 py-14">
      <div className="text-center">
        <div className="mx-auto mb-4 h-11 w-11 animate-spin rounded-full border-4 border-teal-600 border-t-transparent" />
        <p className="text-sm font-medium text-slate-700">Memverifikasi dokumen...</p>
      </div>
    </section>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <section className="mx-auto flex min-h-[62vh] max-w-4xl items-center justify-center px-5 py-14">
      <div className="w-full max-w-md rounded-lg border border-red-200 bg-white p-6 shadow-sm">
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-md bg-red-50 text-red-700">
          <AlertTriangle size={22} />
        </div>
        <h1 className="text-xl font-bold text-slate-900">Verifikasi Tidak Tersedia</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">{message}</p>
      </div>
    </section>
  );
}

export default function VerifyPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const id = params?.id as string;
  const tipeQuery = searchParams.get("tipe");

  const [result, setResult] = useState<VerifyResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;

    async function run() {
      setLoading(true);
      setError("");
      setResult(null);

      try {
        const preferredType: PasienType | null = tipeQuery === "umum"
          ? "umum"
          : tipeQuery === "mahasiswa"
            ? "mahasiswa"
            : null;

        if (preferredType) {
          const preferred = await fetchVerify(id, preferredType);
          setResult(preferred);
          return;
        }

        const mahasiswa = await fetchVerify(id, "mahasiswa");
        if (mahasiswa.httpStatus !== 404 && mahasiswa.body?.status !== "NOT_FOUND") {
          setResult(mahasiswa);
          return;
        }

        setResult(await fetchVerify(id, "umum"));
      } catch {
        setError("Tidak dapat menghubungi server verifikasi. Pastikan perangkat berada di jaringan yang sama dengan server demo.");
      } finally {
        setLoading(false);
      }
    }

    run();
  }, [id, tipeQuery]);

  const pageData = useMemo(() => {
    const body = result?.body;
    const surat = body?.data;
    const ledger = body?.blockchain?.data;
    const status = body?.status || body?.blockchain?.reason || "UNKNOWN";
    const copy = statusCopy(status, body?.verified === true);

    return { body, surat, ledger, status, copy };
  }, [result]);

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} />;
  if (!result || result.httpStatus === 404 || pageData.body?.status === "NOT_FOUND") {
    return <ErrorState message="Surat tidak ditemukan di database maupun ledger blockchain." />;
  }

  const { body, surat, ledger, status, copy } = pageData;
  const StatusIcon = copy.icon;
  const hash = surat?.hash_blockchain || ledger?.hash;
  const toneClass = {
    valid: "border-teal-600 bg-teal-50 text-teal-900",
    expired: "border-amber-500 bg-amber-50 text-amber-950",
    invalid: "border-red-500 bg-red-50 text-red-950",
  }[copy.tone];

  return (
    <section className="px-5 py-10 md:py-14">
      <div className="mx-auto max-w-5xl">
        <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-teal-800 ring-1 ring-teal-700/15">
              <BadgeCheck size={14} />
              DipoVerify Public Check
            </div>
            <h1 className="text-3xl font-bold tracking-normal text-slate-900 md:text-4xl">
              Verifikasi Surat Keterangan Sakit
            </h1>
          </div>
          <div className="rounded-md bg-white/70 px-3 py-2 text-sm font-semibold text-slate-700 ring-1 ring-slate-300/60">
            {result.tipe === "umum" ? "Non Mahasiswa" : "Mahasiswa"}
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
          <div className={`border-l-4 p-5 md:p-6 ${toneClass}`}>
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-white/80">
                  <StatusIcon size={26} />
                </div>
                <div>
                  <h2 className="text-xl font-bold">{copy.title}</h2>
                  <p className="mt-1 max-w-2xl text-sm leading-6 opacity-90">{body?.message || copy.subtitle}</p>
                </div>
              </div>
              <div className="rounded-md bg-white/75 px-3 py-2 text-left md:text-right">
                <div className="text-xs font-semibold uppercase tracking-wide opacity-70">Status Ledger</div>
                <div className="text-sm font-bold">{status}</div>
              </div>
            </div>
          </div>

          <div className="grid gap-0 md:grid-cols-[1.1fr_0.9fr]">
            <div className="p-5 md:p-6">
              <div className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-700">
                <FileCheck2 size={17} className="text-teal-700" />
                Data Surat
              </div>
              <DetailRow icon={UserRound} label="Nama Pasien" value={surat?.nama_pasien || ledger?.pasienID || "-"} />
              {result.tipe === "mahasiswa" && (
                <DetailRow icon={Building2} label="Identitas Akademik" value={[surat?.nim, surat?.fakultas, surat?.jurusan].filter(Boolean).join(" / ") || "-"} />
              )}
              {result.tipe === "umum" && (
                <DetailRow icon={Building2} label="Alamat" value={surat?.alamat || "-"} />
              )}
              <DetailRow
                icon={CalendarDays}
                label="Periode Sakit"
                value={`${formatDate(surat?.tanggal_mulai)} s.d. ${formatDate(surat?.tanggal_selesai)}`}
              />
              <DetailRow
                icon={CalendarClock}
                label="Berlaku Sampai (Kadaluarsa)"
                value={formatDate(surat?.tanggal_selesai)}
                expired={isExpired(surat?.tanggal_selesai)}
              />
              <DetailRow icon={Stethoscope} label="Dokter Pemeriksa" value={surat?.nama_dokter || ledger?.dokterID || "-"} />
              <DetailRow icon={FileCheck2} label="Diagnosa" value={surat?.diagnosa || "-"} />
            </div>

            <div className="border-t border-slate-200 bg-slate-50 p-5 md:border-l md:border-t-0 md:p-6">
              <div className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-700">
                <Database size={17} className="text-teal-700" />
                Catatan Blockchain
              </div>
              <DetailRow icon={Hash} label="Hash Dokumen" value={shortHash(hash)} mono />
              <DetailRow icon={FileCheck2} label="ID Surat" value={ledger?.id || surat?.id || id} mono />
              <DetailRow icon={Building2} label="Klinik" value={ledger?.klinikID || "-"} />
              <DetailRow icon={CalendarDays} label="Tanggal Terbit" value={formatDate(ledger?.tanggalTerbit)} />
              <DetailRow icon={Database} label="Waktu Tercatat" value={formatDateTime(ledger?.createdAt || surat?.verified_at)} />
              <DetailRow icon={ShieldCheck} label="Integritas Hash" value={body?.hash_valid === false ? "Hash lokal tidak cocok" : "Hash cocok"} />
            </div>
          </div>

          {status === "REVOKED" && ledger?.revokeReason && (
            <div className="border-t border-red-100 bg-red-50 px-5 py-4 text-sm font-medium text-red-800 md:px-6">
              Alasan pencabutan: {ledger.revokeReason}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
