"use client";

import Link from "next/link";
import { Star } from "lucide-react";

export default function Navbar() {
  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50 h-14 flex items-center justify-between px-6"
      style={{
        backgroundColor: "#0f0f1a",
        borderBottom: "1px solid rgba(255,255,255,0.08)",
      }}
    >
      {/* KIRI - Logo */}
      <Link href="/home" className="flex items-center gap-2">
        <div
          className="w-7 h-7 rounded-md flex items-center justify-center"
          style={{
            background: "linear-gradient(135deg, #4ade80, #3b82f6)",
          }}
        >
          <Star className="w-4 h-4 text-white fill-white" />
        </div>
        <span className="text-white font-bold text-base">DipoVerify</span>
      </Link>

      {/* TENGAH - Menu navigasi */}
      <nav className="hidden md:flex items-center gap-8">
        {[
          { label: "Beranda", href: "#beranda" },
          { label: "Fitur", href: "#fitur" },
          { label: "Tentang", href: "#tentang" },
          { label: "Artikel", href: "#artikel" },
        ].map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="text-sm transition-colors duration-200"
            style={{ color: "rgba(255,255,255,0.7)" }}
            onMouseEnter={(e) =>
              (e.currentTarget.style.color = "rgba(255,255,255,1)")
            }
            onMouseLeave={(e) =>
              (e.currentTarget.style.color = "rgba(255,255,255,0.7)")
            }
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {/* KANAN - Tombol Login */}
      <Link href="/login">
        <button
          className="px-4 py-1.5 text-sm rounded border transition-all duration-200"
          style={{
            borderColor: "#818cf8",
            color: "#818cf8",
            backgroundColor: "transparent",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = "#4f46e5";
            e.currentTarget.style.color = "#ffffff";
            e.currentTarget.style.borderColor = "#4f46e5";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = "transparent";
            e.currentTarget.style.color = "#818cf8";
            e.currentTarget.style.borderColor = "#818cf8";
          }}
        >
          Login
        </button>
      </Link>
    </nav>
  );
}