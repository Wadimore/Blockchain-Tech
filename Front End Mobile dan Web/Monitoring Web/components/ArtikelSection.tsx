"use client";

import React from "react";

const artikel = [
  {
    id: 1,
    judul:
      "Klinik Medika Pratama Mendapat Capaian Kinerja dan Kemsidusikan B",
    seed: "medis1",
  },
  {
    id: 2,
    judul:
      "Klinik Medika Pratama Mendapat Capaian Kinerja dan Kemsidusikan B",
    seed: "medis2",
  },
  {
    id: 3,
    judul:
      "Klinik Medika Pratama Mendapat Capaian Kinerja dan Kemsidusikan B",
    seed: "medis3",
  },
];

export default function ArtikelSection() {
  return (
    <section
      id="artikel"
      className="py-20 px-6"
      style={{ backgroundColor: "#f9fafb" }}
    >
      {/* Judul Section */}
      <h2
        className="text-center font-black text-gray-900 mb-12"
        style={{ fontSize: "2.25rem" }}
      >
        Artikel
      </h2>

      {/* Stepper 1-2-3 */}
      <div className="flex items-center justify-center max-w-xs mx-auto mb-10">
        {[1, 2, 3].map((num, i) => (
          <React.Fragment key={num}>
            <div
              className="w-8 h-8 rounded-full border-2 flex items-center justify-center text-sm font-semibold bg-white"
              style={{ borderColor: "#9ca3af", color: "#4b5563" }}
            >
              {num}
            </div>
            {i < 2 && (
              <div
                className="flex-1 mx-2"
                style={{ height: "1px", backgroundColor: "#d1d5db" }}
              />
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Grid Kartu Artikel */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
        {artikel.map((item) => (
          <div
            key={item.id}
            className="bg-white rounded-lg border overflow-hidden"
            style={{
              borderColor: "#e5e7eb",
              boxShadow: "0 1px 3px rgba(0,0,0,0.07)",
            }}
          >
            {/* Gambar Artikel */}
            {/* 
              Untuk gambar nyata dari API/database, ganti img di bawah dengan:
              <Image
                src={item.imageUrl}
                alt={item.judul}
                width={400}
                height={160}
                className="w-full h-40 object-cover"
              />
            */}
            <img
              src={`https://picsum.photos/seed/${item.seed}/400/200`}
              alt={item.judul}
              className="w-full object-cover"
              style={{ height: "10rem" }}
            />

            {/* Konten Kartu */}
            <div className="p-4">
              <p className="text-sm font-medium leading-snug"
                style={{ color: "#1f2937" }}>
                {item.judul}
              </p>
              <p
                className="font-bold text-sm mt-3 cursor-pointer transition-colors duration-200"
                style={{ color: "#4f46e5" }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.color = "#3730a3")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.color = "#4f46e5")
                }
              >
                Selengkapnya →
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}