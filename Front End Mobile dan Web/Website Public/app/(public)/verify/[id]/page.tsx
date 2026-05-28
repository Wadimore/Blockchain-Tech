import Link from "next/link";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  FileText,
  Hash,
  ShieldAlert,
  ShieldCheck,
  UserRound,
  XCircle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

type LetterType = "mahasiswa" | "umum";

interface PageProps {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<{
    tipe?: string | string[];
  }>;
}

interface SuratData {
  id?: string;
  nama_pasien?: string;
  nim?: string;
  fakultas?: string;
  jurusan?: string;
  alamat?: string;
  telp?: string;
  email?: string;
  email_pasien?: string;
  tanggal_mulai?: string;
  tanggal_selesai?: string;
  tanggal_periksa?: string;
  diagnosa?: string;
  keluhan?: string;
  tindakan?: string;
  keterangan?: string;
  nama_dokter?: string;
  nama_verifikator?: string;
  status?: string;
  hash_blockchain?: string;
  verified_at?: string;
  created_at?: string;
  updated_at?: string;
  blockchain_status?: string;
  revoked_reason?: string;
  revoked_at?: string;
}

interface BlockchainData {
  valid?: boolean;
  reason?: string;
  revokeReason?: string;
  data?: {
    id?: string;
    hash?: string;
    dokterID?: string;
    klinikID?: string;
    pasienID?: string;
    tanggalTerbit?: string;
    status?: string;
    createdAt?: string;
  };
}

interface VerifyResponse {
  success?: boolean;
  verified?: boolean;
  status?: string;
  message?: string;
  detail?: string;
  error?: string;
  hash_valid?: boolean;
  blockchain?: BlockchainData;
  data?: SuratData;
  source?: string;
}

interface VerifyResult {
  body: VerifyResponse;
  httpStatus: number;
  type: LetterType;
}

const rawApiBaseUrl =
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  process.env.API_BASE_URL ||
  "http://localhost:3001";

function getApiBaseUrl() {
  const baseUrl = rawApiBaseUrl.replace(/\/$/, "");
  return baseUrl.endsWith("/api") ? baseUrl : `${baseUrl}/api`;
}

function getVerifyEndpoint(id: string, type: LetterType) {
  const encodedId = encodeURIComponent(id);
  if (type === "umum") {
    return `${getApiBaseUrl()}/surat-sakit-umum/${encodedId}/verify`;
  }

  return `${getApiBaseUrl()}/surat-sakit/${encodedId}/verify`;
}

function normalizeType(value?: string | string[]): LetterType | null {
  const selected = Array.isArray(value) ? value[0] : value;
  if (selected === "umum") return "umum";
  if (selected === "mahasiswa") return "mahasiswa";
  return null;
}

async function fetchVerification(id: string, type: LetterType): Promise<VerifyResult> {
  let response: Response;

  try {
    response = await fetch(getVerifyEndpoint(id, type), {
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
    });
  } catch (error) {
    return {
      body: {
        success: false,
        verified: false,
        status: "BACKEND_UNAVAILABLE",
        message: "Layanan verifikasi belum dapat dihubungi.",
        detail: error instanceof Error ? error.message : String(error),
      },
      httpStatus: 0,
      type,
    };
  }

  let body: VerifyResponse;
  try {
    body = await response.json();
  } catch {
    body = {
      success: false,
      verified: false,
      status: "UNREADABLE_RESPONSE",
      message: "Respons backend tidak dapat dibaca.",
    };
  }

  return {
    body,
    httpStatus: response.status,
    type,
  };
}

async function getVerification(id: string, requestedType: LetterType | null) {
  const candidates: LetterType[] = requestedType
    ? [requestedType]
    : ["mahasiswa", "umum"];

  let fallback: VerifyResult | null = null;

  for (const type of candidates) {
    const result = await fetchVerification(id, type);
    fallback = result;

    if (result.httpStatus !== 404) {
      return result;
    }
  }

  return fallback;
}

function getStatusConfig(result: VerifyResult | null) {
  const status = (result?.body.status || "").toUpperCase();
  const verified = Boolean(result?.body.verified);

  if (verified || status === "VALID") {
    return {
      label: "Terverifikasi",
      tone: "green",
      icon: CheckCircle2,
      className: "border-emerald-200 bg-emerald-50 text-emerald-800",
      badgeClassName: "bg-emerald-600 text-white hover:bg-emerald-600",
    };
  }

  if (status === "EXPIRED") {
    return {
      label: "Kadaluarsa",
      tone: "amber",
      icon: AlertTriangle,
      className: "border-amber-200 bg-amber-50 text-amber-800",
      badgeClassName: "bg-amber-500 text-white hover:bg-amber-500",
    };
  }

  if (status === "REVOKED" || status === "DICABUT") {
    return {
      label: "Dicabut",
      tone: "red",
      icon: XCircle,
      className: "border-red-200 bg-red-50 text-red-800",
      badgeClassName: "bg-red-600 text-white hover:bg-red-600",
    };
  }

  if (status === "NOT_REGISTERED") {
    return {
      label: "Belum Terdaftar",
      tone: "gray",
      icon: ShieldAlert,
      className: "border-gray-200 bg-white text-gray-800",
      badgeClassName: "bg-gray-700 text-white hover:bg-gray-700",
    };
  }

  if (status === "NOT_FOUND" || result?.httpStatus === 404) {
    return {
      label: "Tidak Ditemukan",
      tone: "gray",
      icon: ShieldAlert,
      className: "border-gray-200 bg-white text-gray-800",
      badgeClassName: "bg-gray-700 text-white hover:bg-gray-700",
    };
  }

  if (status === "BACKEND_UNAVAILABLE" || result?.httpStatus === 0) {
    return {
      label: "Layanan Tidak Tersedia",
      tone: "amber",
      icon: AlertTriangle,
      className: "border-amber-200 bg-amber-50 text-amber-800",
      badgeClassName: "bg-amber-500 text-white hover:bg-amber-500",
    };
  }

  return {
    label: "Tidak Valid",
    tone: "red",
    icon: XCircle,
    className: "border-red-200 bg-red-50 text-red-800",
    badgeClassName: "bg-red-600 text-white hover:bg-red-600",
  };
}

function formatDate(value?: string) {
  if (!value) return "-";

  const dateOnly = value.slice(0, 10);
  const match = dateOnly.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const date = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatType(type?: LetterType) {
  return type === "umum" ? "Pasien Umum" : "Mahasiswa";
}

function formatBoolean(value?: boolean) {
  if (value === true) return "Valid";
  if (value === false) return "Tidak valid";
  return "-";
}

function shortHash(hash?: string) {
  if (!hash) return "-";
  if (hash.length <= 24) return hash;
  return `${hash.slice(0, 14)}...${hash.slice(-10)}`;
}

function InfoRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value?: string | number | null;
  mono?: boolean;
}) {
  return (
    <div className="grid gap-1 border-b border-gray-100 py-3 last:border-b-0 sm:grid-cols-[180px_1fr] sm:gap-4">
      <div className="text-sm font-medium text-gray-500">{label}</div>
      <div
        className={cn(
          "min-w-0 break-words text-sm font-semibold text-gray-900",
          mono && "font-mono text-xs"
        )}
      >
        {value || "-"}
      </div>
    </div>
  );
}

function SummaryItem({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof FileText;
  label: string;
  value?: string;
}) {
  return (
    <Card className="rounded-lg border-gray-200 bg-white shadow-sm">
      <CardContent className="flex min-h-28 items-center gap-4 p-5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-neutral-950 text-white">
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <div className="text-xs font-medium uppercase tracking-normal text-gray-500">
            {label}
          </div>
          <div className="mt-1 break-words text-sm font-semibold text-gray-950">
            {value || "-"}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default async function VerifyPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const query = await searchParams;
  const requestedType = normalizeType(query.tipe);
  const result = await getVerification(id, requestedType);
  const statusConfig = getStatusConfig(result);
  const StatusIcon = statusConfig.icon;
  const body = result?.body || {
    success: false,
    verified: false,
    status: "NOT_FOUND",
    message: "Surat tidak ditemukan.",
  };
  const data = body.data;
  const blockchain = body.blockchain;
  const blockchainData = blockchain?.data;
  const message =
    body.message ||
    body.error ||
    body.detail ||
    "Hasil verifikasi surat sakit berhasil dibaca.";

  return (
    <div className="min-h-screen bg-gray-50">
      <section className="bg-neutral-950 text-white">
        <div className="container mx-auto px-4 py-14">
          <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <div className="max-w-3xl">
              <div className="mb-5 inline-flex items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm text-white/80">
                <ShieldCheck className="h-4 w-4" />
                DipoVerify Public Check
              </div>
              <h1 className="text-3xl font-bold leading-tight md:text-5xl">
                Hasil Verifikasi Surat Sakit
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-white/70 md:text-base">
                {message}
              </p>
            </div>

            <div
              className={cn(
                "inline-flex w-fit items-center gap-3 rounded-lg border px-4 py-3 text-sm font-semibold",
                statusConfig.className
              )}
            >
              <StatusIcon className="h-5 w-5" />
              {statusConfig.label}
            </div>
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 py-10">
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <Badge className={statusConfig.badgeClassName}>{body.status || statusConfig.label}</Badge>
          <Badge variant="outline" className="border-gray-300 bg-white">
            {formatType(result?.type)}
          </Badge>
          <Badge variant="outline" className="border-gray-300 bg-white">
            HTTP {result?.httpStatus || "-"}
          </Badge>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <Card className="rounded-lg border-gray-200 bg-white shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <FileText className="h-5 w-5 text-emerald-700" />
                Identitas Surat
              </CardTitle>
            </CardHeader>
            <CardContent>
              <InfoRow label="ID Surat" value={data?.id || id} mono />
              <InfoRow label="Tipe Surat" value={formatType(result?.type)} />
              <InfoRow label="Status Database" value={data?.status} />
              <InfoRow label="Nama Pasien" value={data?.nama_pasien} />
              <InfoRow label="NIM" value={data?.nim} />
              <InfoRow label="Fakultas" value={data?.fakultas} />
              <InfoRow label="Jurusan" value={data?.jurusan} />
              <InfoRow label="Dokter" value={data?.nama_dokter} />
              <InfoRow label="Verifikator" value={data?.nama_verifikator} />
            </CardContent>
          </Card>

          <Card className="rounded-lg border-gray-200 bg-white shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <ShieldCheck className="h-5 w-5 text-emerald-700" />
                Status Blockchain
              </CardTitle>
            </CardHeader>
            <CardContent>
              <InfoRow label="Hasil Verifikasi" value={statusConfig.label} />
              <InfoRow label="Hash Lokal" value={formatBoolean(body.hash_valid)} />
              <InfoRow label="Reason Ledger" value={blockchain?.reason || body.status} />
              <InfoRow label="Status Ledger" value={blockchainData?.status} />
              <InfoRow label="Klinik ID" value={blockchainData?.klinikID} />
              <InfoRow label="Dokter ID" value={blockchainData?.dokterID} />
              <InfoRow label="Pasien ID" value={blockchainData?.pasienID} />
              <InfoRow label="Tanggal Terbit" value={formatDate(blockchainData?.tanggalTerbit)} />
            </CardContent>
          </Card>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-3">
          <SummaryItem
            icon={CalendarDays}
            label="Periode Istirahat"
            value={`${formatDate(data?.tanggal_mulai)} - ${formatDate(data?.tanggal_selesai)}`}
          />
          <SummaryItem
            icon={UserRound}
            label="Pasien"
            value={data?.nama_pasien || blockchainData?.pasienID}
          />
          <SummaryItem
            icon={Hash}
            label="Hash Blockchain"
            value={shortHash(data?.hash_blockchain || blockchainData?.hash)}
          />
        </div>

        <Card className="mt-6 rounded-lg border-gray-200 bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl">Detail Medis</CardTitle>
          </CardHeader>
          <CardContent>
            <InfoRow label="Tanggal Periksa" value={formatDate(data?.tanggal_periksa)} />
            <InfoRow label="Diagnosa" value={data?.diagnosa} />
            <InfoRow label="Keluhan" value={data?.keluhan} />
            <InfoRow label="Tindakan" value={data?.tindakan} />
            <InfoRow label="Keterangan" value={data?.keterangan} />
          </CardContent>
        </Card>

        {body.detail ? (
          <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            {body.detail}
          </div>
        ) : null}

        <div className="mt-8">
          <Button asChild variant="outline">
            <Link href="/">Kembali ke Beranda</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
