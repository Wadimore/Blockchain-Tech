// app/(public)/page.tsx
import Image from "next/image"
import Link from "next/link"

export default function Home() {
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
                width={44}
                height={44}
                className="object-contain"
                style={{ width: 44, height: "auto" }}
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
                sizes="(min-width: 1024px) 520px, 100vw"
                priority
                className="object-contain object-center p-4"
              />
            </div>
          </div>
        </div>
      </section>

      <section id="fitur" className="px-8 py-20" style={{ backgroundColor: "#d9e7ec" }}>
        <div className="container mx-auto">
          <div className="mb-10 max-w-2xl">
            <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-teal-700">Fitur utama</p>
            <h2 className="text-3xl font-bold text-gray-900">Monitoring surat sakit dan verifikasi blockchain</h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {[
              {
                title: "Dashboard Admin",
                body: "Mengelola data mahasiswa, pasien non mahasiswa, rekam medis, dan pembuatan surat sakit.",
              },
              {
                title: "Approval Dokter",
                body: "Dokter memverifikasi surat sebelum hash dokumen dicatat ke ledger blockchain.",
              },
              {
                title: "Public Verify",
                body: "QR pada PDF membuka halaman validasi publik yang menampilkan status keaslian surat.",
              },
            ].map((item) => (
              <div key={item.title} className="rounded-lg border border-white/60 bg-white/70 p-6 shadow-sm">
                <h3 className="mb-3 text-lg font-bold text-gray-900">{item.title}</h3>
                <p className="text-sm leading-6 text-gray-700">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="tentang" className="px-8 py-20" style={{ backgroundColor: "#b8cfd8" }}>
        <div className="container mx-auto grid gap-8 md:grid-cols-[1fr_0.8fr] md:items-center">
          <div>
            <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-teal-700">Tentang</p>
            <h2 className="mb-4 text-3xl font-bold text-gray-900">DipoVerify untuk demo klinik digital</h2>
            <p className="max-w-2xl text-sm leading-7 text-gray-700">
              Sistem ini menghubungkan data rekam medis, penerbitan surat sakit, approval dokter,
              dan verifikasi publik melalui QR. Data operasional tetap berada di MySQL, sedangkan
              hash surat yang sudah disetujui dicatat ke Hyperledger Fabric.
            </p>
          </div>

          <div className="rounded-lg border border-teal-900/10 bg-white/65 p-6 shadow-sm">
            <div className="mb-2 text-sm font-semibold text-gray-600">Masuk dashboard</div>
            <p className="mb-5 text-sm leading-6 text-gray-700">
              Gunakan akun demo admin, dokter, atau akademik untuk menjalankan alur pembuatan dan verifikasi surat.
            </p>
            <Link href="/login">
              <button className="rounded-full bg-teal-700 px-6 py-2 text-sm font-semibold text-white transition-all hover:bg-teal-800">
                Login
              </button>
            </Link>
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
