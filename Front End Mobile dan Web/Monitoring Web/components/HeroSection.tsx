import Image from "next/image";

export default function HeroSection() {
  return (
    <section
      id="beranda"
      style={{
        position: "relative",
        minHeight: "100vh",
        paddingTop: 64,
        overflow: "hidden",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#0a0a0a",
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='800'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.55' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='800' height='800' filter='url(%23n)' opacity='0.3'/%3E%3C/svg%3E")`,
        backgroundSize: "cover",
      }}
    >
      {/* Teks deskripsi tengah atas */}
      <div
        style={{
          position: "absolute",
          top: 110,
          left: 0,
          right: 0,
          textAlign: "center",
          zIndex: 10,
          padding: "0 24px",
        }}
      >
        <p
          style={{
            color: "rgba(255,255,255,0.8)",
            fontSize: 15,
            maxWidth: 520,
            margin: "0 auto",
            lineHeight: 1.7,
          }}
        >
          DipoVerify dilengkapi dengan berbagai fitur canggih yang dirancang untuk
          membantu penderita stroke dalam berkomunikasi dengan lebih efektif.
        </p>
      </div>

      {/* Ilustrasi dokter - tengah halaman */}
      <div
        style={{
          position: "relative",
          zIndex: 10,
          marginTop: 80,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: "100%",
          maxWidth: 700,
        }}
      >
        {/*
          Ganti "dokter.png" dengan nama file gambar Anda yang ada di /public
          Contoh: jika file bernama "hero-doctor.png" → src="/hero-doctor.png"
        */}
        <Image
          src="/doktor.png"
          alt="Ilustrasi Dokter DipoVerify"
          width={600}
          height={580}
          style={{ objectFit: "contain" }}
          priority
        />
      </div>
    </section>
  );
}