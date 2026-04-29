"use client"

// app/(public)/layout.tsx
import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isVerifyPage = pathname?.startsWith("/verify")

  if (isVerifyPage) {
    return (
      <div className="min-h-screen" style={{ backgroundColor: "#b8cfd8" }}>
        <main>{children}</main>
      </div>
    )
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#b8cfd8" }}>

      {/* HEADER */}
      <header style={{ backgroundColor: "#b8cfd8" }}>
        <div className="container mx-auto px-8 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/logo.png"
              alt="DipoVerify Logo"
              width={40}
              height={40}
              priority
              className="rounded-sm"
              style={{ width: 40, height: "auto" }}
            />
            <span className="text-lg font-semibold text-gray-800">Dipoverify</span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm text-gray-700">
            <Link href="/#beranda" className="hover:text-teal-700 transition-colors">Beranda</Link>
            <Link href="/#fitur" className="hover:text-teal-700 transition-colors">Fitur</Link>
            <Link href="/#tentang" className="hover:text-teal-700 transition-colors">Tentang</Link>
          </nav>

          <Link href="/login">
            <button className="px-6 py-2 rounded-full border border-gray-400 bg-white/60 text-gray-800 text-sm font-medium hover:bg-white transition-all">
              Login
            </button>
          </Link>
        </div>
      </header>

      <main>{children}</main>

      {/* FOOTER */}
      <footer style={{ backgroundColor: "#8aacb8" }} className="text-gray-800">
        <div className="container mx-auto px-8 py-12">
          <div className="grid gap-10 md:grid-cols-3">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <Image
                  src="/logo.png"
                  alt="DipoVerify Logo"
                  width={36}
                  height={36}
                  className="rounded-sm"
                  style={{ width: 36, height: "auto" }}
                />
                <span className="text-base font-semibold">DipoVerify</span>
              </div>
              <p className="text-sm text-gray-700 max-w-xs leading-relaxed">
                DipoVerify adalah website yang digunakan untuk melihat statistik dan mengolah data surat sakit dari klinik Medika Pratama.
              </p>
            </div>

            <div>
              <div className="text-sm font-semibold mb-3">Links</div>
              <div className="h-px bg-gray-400/40 mb-3" />
              <ul className="space-y-2 text-sm text-gray-700">
                <li><Link href="/#beranda" className="hover:text-teal-700">Beranda</Link></li>
                <li><Link href="/#fitur" className="hover:text-teal-700">Fitur</Link></li>
                <li><Link href="/#tentang" className="hover:text-teal-700">Tentang</Link></li>
              </ul>
            </div>

            <div>
              <div className="text-sm font-semibold mb-3">Demo</div>
              <div className="h-px bg-gray-400/40 mb-3" />
              <p className="text-sm leading-6 text-gray-700">
                Untuk verifikasi QR, buka tautan dari PDF surat sakit yang sudah disetujui dokter.
              </p>
            </div>
          </div>

          <div className="mt-10 border-t border-gray-400/30 pt-6 text-center text-xs text-gray-600">
            © {new Date().getFullYear()} DipoVerify. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  )
}
