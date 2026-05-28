// app/(public)/page.tsx
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import { ArrowRight, FileText, QrCode, ShieldCheck, Users } from "lucide-react"

import { articles } from "@/lib/articles"

function dashboardForRole(role?: string) {
  if (role === "admin") return "/dashboard-admin"
  if (role === "akademik") return "/dashboard-akademik"
  if (role === "dokter") return "/dashboard-dokter"
  return null
}

export default async function Home() {
  const cookieStore = await cookies()
  const token = cookieStore.get("token")?.value
  const role = decodeURIComponent(cookieStore.get("role")?.value || "")
  const dashboardHref = dashboardForRole(role)

  if (token && dashboardHref) {
    redirect(dashboardHref)
  }

  return (
    <div className="font-sans">

      {/* ── HERO ─────────────────────────────────────────────────── */}
      <section id="beranda" className="min-h-screen flex items-center relative overflow-hidden" style={{ backgroundColor: "#b8cfd8" }}>

        <div className="container mx-auto px-8 flex items-center justify-between gap-8 min-h-screen py-8">

          {/* LEFT — teks */}
          <div className="flex-1 max-w-lg animate-[slideLeft_0.8s_ease_both]">
            <div className="flex items-center gap-3 mb-8">
              <Image
                src="/logo.png"
                alt="DipoVerify"
                width={61}
                height={44}
                className="object-contain"
                style={{ width: 61, height: "auto" }}
              />
              <span className="text-xl font-bold text-gray-800">Dipoverify</span>
            </div>

            <h1 className="text-5xl font-extrabold text-teal-700 leading-tight mb-5">
              Monitoring Rekam Data Medis
            </h1>

            <p className="text-gray-700 text-sm leading-relaxed mb-10 max-w-sm">
              DipoVerify adalah website yang digunakan untuk melihat statistik dan mengolah data surat sakit dari Klinik Medika Pratama.
            </p>

            <Link href="/login">
              <button className="px-8 py-3 rounded-full border border-gray-500 bg-white/50 text-gray-800 text-sm font-medium hover:bg-white transition-all hover:-translate-y-0.5 duration-200">
                Login
              </button>
            </Link>
          </div>

          {/* RIGHT — gambar dalam kotak */}
          <div className="flex-none w-[520px] animate-[slideRight_0.8s_ease_0.2s_both]">
            <div className="bg-[#e8e4dc] rounded-2xl border-2 border-gray-300/60 overflow-hidden relative" style={{ height: 480 }}>
              <Image
                src="/Beranda.png"
                alt="Ilustrasi"
                fill
                priority
                className="object-contain object-center p-4"
              />
            </div>
          </div>
        </div>
      </section>

      <section id="fitur" className="bg-white px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12 max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-normal text-teal-700">
              Fitur
            </p>
            <h2 className="mt-3 text-3xl font-bold text-gray-950">
              Verifikasi surat sakit dari pembuatan sampai scan QR
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: "Approval Dokter",
                desc: "Surat sakit divalidasi dokter sebelum disimpan ke blockchain.",
                icon: ShieldCheck,
              },
              {
                title: "Hash SHA-256",
                desc: "Data surat dibuat menjadi hash untuk mendeteksi perubahan.",
                icon: FileText,
              },
              {
                title: "QR Publik",
                desc: "QR membuka halaman verifikasi tanpa harus login dashboard.",
                icon: QrCode,
              },
              {
                title: "Multi Role",
                desc: "Admin, dokter, dan akademik punya akses sesuai kebutuhan.",
                icon: Users,
              },
            ].map((item) => {
              const Icon = item.icon
              return (
                <div key={item.title} className="rounded-lg border border-gray-200 bg-gray-50 p-5">
                  <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-teal-600 text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold text-gray-950">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-gray-600">{item.desc}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      <section id="tentang" className="bg-[#edf5f7] px-6 py-20">
        <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-[0.9fr_1.1fr] md:items-center">
          <div className="relative min-h-80 overflow-hidden rounded-2xl border border-gray-300 bg-[#e8e4dc]">
            <Image
              src="/doctor.png"
              alt="Dokter Klinik Medika Pratama"
              fill
              className="object-contain object-center p-6"
              sizes="(min-width: 768px) 45vw, 100vw"
            />
          </div>

          <div>
            <p className="text-sm font-semibold uppercase tracking-normal text-teal-700">
              Tentang
            </p>
            <h2 className="mt-3 text-3xl font-bold text-gray-950">
              DipoVerify untuk Klinik Medika Pratama
            </h2>
            <p className="mt-5 text-sm leading-7 text-gray-700">
              DipoVerify membantu klinik mengelola rekam medis, membuat surat
              sakit, melakukan approval dokter, dan menyediakan verifikasi publik
              berbasis QR code. Hash surat dicatat di Hyperledger Fabric sehingga
              keaslian dokumen dapat dicek ulang kapan pun.
            </p>
            <div className="mt-6 grid gap-3 text-sm text-gray-800 sm:grid-cols-2">
              <div className="rounded-lg bg-white p-4">Data operasional tetap di MySQL.</div>
              <div className="rounded-lg bg-white p-4">Bukti keaslian disimpan di blockchain.</div>
            </div>
          </div>
        </div>
      </section>

      <section id="artikel" className="bg-white px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-normal text-teal-700">
                Artikel
              </p>
              <h2 className="mt-3 text-3xl font-bold text-gray-950">
                Edukasi verifikasi medis digital
              </h2>
            </div>
            <Link
              href="/artikel"
              className="inline-flex items-center gap-2 text-sm font-semibold text-teal-700 hover:text-teal-900"
            >
              Lihat semua
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {articles.map((article) => (
              <Link
                key={article.id}
                href={`/artikel/${article.slug}`}
                className="rounded-lg border border-gray-200 bg-gray-50 p-5 transition hover:-translate-y-0.5 hover:bg-white hover:shadow-md"
              >
                <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-lg bg-neutral-950 text-white">
                  <FileText className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-semibold text-gray-950">{article.title}</h3>
                <p className="mt-3 text-sm leading-6 text-gray-600">{article.excerpt}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ANIMATIONS */}
      <style>{`
        @keyframes slideLeft {
          from { opacity: 0; transform: translateX(-40px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        @keyframes slideRight {
          from { opacity: 0; transform: translateX(40px); }
          to   { opacity: 1; transform: translateX(0); }
        }
      `}</style>
    </div>
  )
}
