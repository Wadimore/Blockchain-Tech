// app/(public)/layout.tsx
import { cookies } from "next/headers"
import Link from "next/link"
import Image from "next/image"

function dashboardForRole(role?: string) {
  if (role === "admin") return "/dashboard-admin"
  if (role === "akademik") return "/dashboard-akademik"
  if (role === "dokter") return "/dashboard-dokter"
  return "/login"
}

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies()
  const token = cookieStore.get("token")?.value
  const role = decodeURIComponent(cookieStore.get("role")?.value || "")
  const actionHref = token ? dashboardForRole(role) : "/login"
  const actionLabel = token ? "Dashboard" : "Login"

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#b8cfd8" }}>

      {/* HEADER */}
      <header style={{ backgroundColor: "#b8cfd8" }}>
        <div className="container mx-auto px-8 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/logo.png"
              alt="DipoVerify Logo"
              width={56}
              height={40}
              priority
              className="rounded-sm"
              style={{ width: 56, height: "auto" }}
            />
            <span className="text-lg font-semibold text-gray-800">Dipoverify</span>
          </Link>

          <Link href={actionHref}>
            <button className="px-6 py-2 rounded-full border border-gray-400 bg-white/60 text-gray-800 text-sm font-medium hover:bg-white transition-all">
              {actionLabel}
            </button>
          </Link>
        </div>
      </header>

      <main>{children}</main>

      {/* FOOTER */}
      <footer style={{ backgroundColor: "#8aacb8" }} className="text-gray-800">
        <div className="container mx-auto px-8 py-12">
          <div className="grid gap-10 md:grid-cols-2">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <Image
                  src="/logo.png"
                  alt="DipoVerify Logo"
                  width={50}
                  height={36}
                  className="rounded-sm"
                  style={{ width: 50, height: "auto" }}
                />
                <span className="text-base font-semibold">DipoVerify</span>
              </div>
              <p className="text-sm text-gray-700 max-w-xs leading-relaxed">
                DipoVerify adalah website yang digunakan untuk melihat statistik dan mengolah data surat sakit dari klinik Medika Pratama.
              </p>
            </div>

            <div>
              <div className="text-sm font-semibold mb-3">Other</div>
              <div className="h-px bg-gray-400/40 mb-3" />
              <ul className="space-y-2 text-sm text-gray-700">
                <li><a href="#" className="hover:text-teal-700">Terms of Service</a></li>
                <li><a href="#" className="hover:text-teal-700">Privacy Policy</a></li>
              </ul>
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
