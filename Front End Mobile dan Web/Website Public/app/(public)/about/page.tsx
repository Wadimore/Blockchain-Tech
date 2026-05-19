// app/(public)/about/page.tsx
import Link from "next/link"

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-neutral-900 to-neutral-800 text-white py-20">
        <div className="container mx-auto px-4">
          <h1 className="text-5xl font-bold mb-4">Tentang DipoVerify</h1>
          <p className="text-xl text-gray-300 max-w-2xl">
            Platform inovatif yang menggabungkan teknologi blockchain untuk memverifikasi keaslian surat keterangan sakit.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="prose prose-lg max-w-none">
            <h2 className="text-3xl font-bold mb-6">Visi & Misi</h2>
            <p className="text-gray-600 mb-8">
              DipoVerify hadir dengan visi menjadi platform terdepan dalam verifikasi dokumen medis digital menggunakan teknologi blockchain. 
              Kami berkomitmen untuk meningkatkan keamanan, transparansi, dan efisiensi dalam pengelolaan surat keterangan sakit.
            </p>

            <h2 className="text-3xl font-bold mb-6 mt-12">Fitur Utama</h2>
            <ul className="list-disc list-inside text-gray-600 space-y-3 mb-8">
              <li>Verifikasi blockchain untuk memastikan keaslian dokumen</li>
              <li>Generate PDF dan QR code otomatis</li>
              <li>Sistem role-based access control (RBAC)</li>
              <li>Data immutable yang tersimpan di blockchain</li>
              <li>Keamanan tingkat enterprise dengan enkripsi</li>
              <li>Interface user-friendly untuk semua pengguna</li>
            </ul>

            <h2 className="text-3xl font-bold mb-6 mt-12">Teknologi yang Digunakan</h2>
            <p className="text-gray-600 mb-8">
              DipoVerify dibangun dengan teknologi terkini termasuk:
            </p>
            <ul className="list-disc list-inside text-gray-600 space-y-2 mb-8">
              <li><strong>Hyperledger Fabric</strong> - Blockchain framework untuk enterprise</li>
              <li><strong>Next.js</strong> - React framework untuk frontend yang cepat dan responsive</li>
              <li><strong>Node.js</strong> - Backend API untuk layanan backend</li>
              <li><strong>PostgreSQL</strong> - Database untuk penyimpanan data</li>
              <li><strong>JWT</strong> - Autentikasi aman untuk API</li>
            </ul>

            <h2 className="text-3xl font-bold mb-6 mt-12">Keunggulan Kompetitif</h2>
            <p className="text-gray-600 mb-8">
              Kami memberikan solusi yang aman, transparan, dan efisien untuk verifikasi dokumen medis. Dengan teknologi blockchain, 
              setiap dokumen yang dihasilkan dijamin keasliannya dan tidak dapat dimanipulasi.
            </p>

            <h2 className="text-3xl font-bold mb-6 mt-12">Hubungi Kami</h2>
            <p className="text-gray-600 mb-8">
              Untuk informasi lebih lanjut atau pertanyaan, silakan hubungi tim kami melalui form kontak atau email di bawah ini.
            </p>
          </div>

          <div className="mt-12 pt-8 border-t border-gray-200">
            <Link href="/" className="text-blue-600 hover:text-blue-800 font-medium">
              ← Kembali ke Beranda
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
