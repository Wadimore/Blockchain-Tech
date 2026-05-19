// app/(public)/page.tsx
import Image from "next/image"
import Link from "next/link"

export default function Home() {
  return (
    <div className="font-sans">

      {/* ── HERO ─────────────────────────────────────────────────── */}
      <section className="min-h-screen flex items-center relative overflow-hidden" style={{ backgroundColor: "#b8cfd8" }}>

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
