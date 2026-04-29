import Link from "next/link";
import { Star } from "lucide-react";

const linkMenu = ["Beranda", "Fitur", "Artikel", "Tentang"];
const otherMenu = ["Download App", "Terms of Service", "Privacy Policy"];

export default function Footer() {
  return (
    <footer
      className="py-12 px-8"
      style={{ backgroundColor: "#0f0f1a" }}
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-10 max-w-5xl mx-auto">

        {/* KOLOM KIRI - Branding */}
        <div>
          {/* Logo */}
          <div className="flex items-center gap-2 mb-3">
            <div
              className="w-8 h-8 rounded-md flex items-center justify-center"
              style={{
                background: "linear-gradient(135deg, #4ade80, #3b82f6)",
              }}
            >
              <Star className="w-4 h-4 text-white fill-white" />
            </div>
            <span className="text-white font-bold text-lg">Dipoverify</span>
          </div>

          {/* Deskripsi */}
          <p className="text-sm leading-relaxed max-w-xs"
            style={{ color: "#9ca3af" }}>
            Dipoverify adalah website yang digunakan untuk melihat statistik
            dan mencatat data secara efisien dari rekam medis rumah sakit.
          </p>

          {/* Collaboration */}
          <p className="text-xs mt-4" style={{ color: "#6b7280" }}>
            Collaboration with:
          </p>
          <div
            className="w-14 h-14 rounded-full bg-white flex items-center justify-center mt-2 border"
            style={{ borderColor: "#d1d5db" }}
          >
            <span className="font-bold text-lg" style={{ color: "#4b5563" }}>
              D
            </span>
          </div>
        </div>

        {/* KOLOM TENGAH - Link */}
        <div>
          <h4 className="text-white font-semibold mb-4">Link</h4>
          <ul className="space-y-2">
            {linkMenu.map((item) => (
              <li key={item}>
                <Link
                  href={`#${item.toLowerCase()}`}
                  className="text-sm transition-colors duration-200"
                  style={{ color: "#9ca3af" }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.color = "#ffffff")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.color = "#9ca3af")
                  }
                >
                  {item}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* KOLOM KANAN - Other */}
        <div>
          <h4 className="text-white font-semibold mb-4">Other</h4>
          <ul className="space-y-2">
            {otherMenu.map((item) => (
              <li key={item}>
                <span
                  className="text-sm cursor-pointer transition-colors duration-200"
                  style={{ color: "#9ca3af" }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.color = "#ffffff")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.color = "#9ca3af")
                  }
                >
                  {item}
                </span>
              </li>
            ))}
          </ul>
        </div>

      </div>

      {/* Garis bawah & copyright */}
      <div
        className="max-w-5xl mx-auto mt-10 pt-6 text-center text-xs"
        style={{
          borderTop: "1px solid rgba(255,255,255,0.08)",
          color: "#6b7280",
        }}
      >
        © {new Date().getFullYear()} DipoVerify. All rights reserved.
      </div>
    </footer>
  );
}