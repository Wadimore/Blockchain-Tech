// app/(public)/layout.tsx
import Link from "next/link"
import Image from "next/image"

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white">
      {/* HEADER (DipoVerify-style) */}
      <header className="bg-neutral-950 text-white">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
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
            <span className="text-lg font-semibold">DipoVerify</span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm text-white/80">
            <a href="#beranda" className="hover:text-white">Beranda</a>
            <a href="#fitur" className="hover:text-white">Fitur</a>
            <a href="#tentang" className="hover:text-white">Tentang</a>
            <Link href="/artikel" className="hover:text-white">Artikel</Link>
          </nav>

          <Link href="/buat-janji" className="rounded-full bg-white text-neutral-900 hover:bg-white/90 px-4 py-2 inline-block font-medium">
            Buat Janji
          </Link>
        </div>
      </header>

      <main>{children}</main>

      {/* FOOTER (DipoVerify-style) */}
      <footer className="bg-neutral-950 text-white">
        <div className="container mx-auto px-4 py-12">
          <div className="grid gap-10 md:grid-cols-3">
            <div>
              <div className="flex items-center gap-3">
                <Image
                  src="/logo.png"
                  alt="DipoVerify Logo"
                  width={40}
                  height={40}
                  className="rounded-sm"
                  style={{ width: 40, height: "auto" }}
                />
                <span className="text-lg font-semibold">DipoVerify</span>
              </div>
              <p className="mt-3 max-w-sm text-sm text-white/70">
                DipoVerify adalah website yang digunakan untuk melihat statistik dan mengolah data surat sakit
              </p>

              <div className="mt-6 text-xs text-white/60">collaborator with</div>
              <div className="mt-2 w-28 rounded-xl bg-white/10 p-3 text-center text-[11px] text-white/70 ring-1 ring-white/10">
                Logo Partner
              </div>
            </div>

            <div>
              <div className="text-sm font-semibold">Links</div>
              <div className="my-3 h-px w-full bg-white/10" />
              <ul className="space-y-2 text-sm text-white/70">
                <li><a href="#beranda" className="hover:text-white">Beranda</a></li>
                <li><a href="#fitur" className="hover:text-white">Fitur</a></li>
                <li><a href="#tentang" className="hover:text-white">Tentang</a></li>
                <li><Link href="/artikel" className="hover:text-white">Artikel</Link></li>
              </ul>
            </div>

            <div>
              <div className="text-sm font-semibold">Other</div>
              <div className="my-3 h-px w-full bg-white/10" />
              <ul className="space-y-2 text-sm text-white/70">
                <li><a href="#" className="hover:text-white">Download App</a></li>
                <li><a href="#" className="hover:text-white">Terms of Service</a></li>
                <li><a href="#" className="hover:text-white">Privacy Policy</a></li>
              </ul>
            </div>
          </div>

          <div className="mt-10 border-t border-white/10 pt-6 text-center text-xs text-white/50">
            © {new Date().getFullYear()} DipoVerify. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  )
}
