// app/(public)/page.tsx
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ShieldCheck, FileText, Users, CheckCircle } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { articles } from "@/lib/articles"

export default function Home() {
  return (
    <div>
      {/* HERO (gelap) */}
      <section id="beranda" className="relative overflow-hidden bg-neutral-950 text-white">
        {/* background pattern */}
        <div className="absolute inset-0 opacity-25 [background-image:radial-gradient(circle_at_top,rgba(255,255,255,0.12),transparent_55%)]" />
        <div className="absolute inset-0 opacity-15 [background-image:linear-gradient(to_right,rgba(255,255,255,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.08)_1px,transparent_1px)] [background-size:56px_56px]" />

        {/* BACKGROUND layer - full width backdrop */}
        <div className="absolute inset-0">
          <Image
            src="/doctor.png"
            alt="Doctor background"
            fill
            sizes="100vw"
            className="object-cover object-center opacity-30 scale-105 blur-[1px]"
          />
        </div>

        {/* Overlay gelap tipis */}
        <div className="absolute inset-0 bg-black/45" />

        {/* FOREGROUND layer - container tengah */}
        <div className="relative mx-auto w-full max-w-[1100px] h-[520px] md:h-[660px]">
          <Image
            src="/doctor.png"
            alt="Doctor"
            fill
            priority
            quality={100}
            sizes="(min-width: 1024px) 1100px, 100vw"
            className="object-contain object-center"
          />
        </div>

        {/* Teks kecil di atas gambar */}
        <p className="absolute top-24 left-1/2 -translate-x-1/2 z-20 max-w-2xl px-4 text-center text-sm text-white/70">
          DipoVerify adalah website yang digunakan untuk melihat statistik dan mengolah data surat sakit
        </p>

        {/* Strip putih transisi */}
        <div className="absolute bottom-0 left-0 right-0 h-2 bg-white"></div>
      </section>

      {/* FITUR */}
      <section id="fitur" className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">Fitur DipoVerify</h2>
            <p className="text-gray-600 max-w-2xl mx-auto">
              Platform lengkap untuk verifikasi dan pengelolaan surat keterangan sakit dengan teknologi blockchain
            </p>
          </div>

          {/* Grid 2 kartu atas */}
          <div className="grid md:grid-cols-2 gap-8 mb-8">
            <Card className="bg-gray-50 border-0 rounded-lg">
              <CardHeader>
                <ShieldCheck className="h-12 w-12 text-primary mb-4" />
                <CardTitle>Verifikasi Blockchain</CardTitle>
                <CardDescription>
                  Pastikan keaslian surat sakit dengan hash yang tersimpan di blockchain Hyperledger Fabric
                </CardDescription>
              </CardHeader>
            </Card>
            <Card className="bg-gray-50 border-0 rounded-lg">
              <CardHeader>
                <FileText className="h-12 w-12 text-primary mb-4" />
                <CardTitle>Generate PDF + QR Code</CardTitle>
                <CardDescription>
                  Buat surat sakit dalam format PDF dengan QR code yang berisi hash untuk verifikasi mudah
                </CardDescription>
              </CardHeader>
            </Card>
          </div>

          {/* Grid 3 kartu bawah */}
          <div className="grid md:grid-cols-3 gap-8">
            <Card className="bg-gray-50 border-0 rounded-lg">
              <CardHeader>
                <Users className="h-12 w-12 text-primary mb-4" />
                <CardTitle>Multi Role Access</CardTitle>
                <CardDescription>
                  Sistem role-based untuk admin klinik dan akademik dengan akses terpisah
                </CardDescription>
              </CardHeader>
            </Card>
            <Card className="bg-gray-50 border-0 rounded-lg">
              <CardHeader>
                <CheckCircle className="h-12 w-12 text-primary mb-4" />
                <CardTitle>Data Immutable</CardTitle>
                <CardDescription>
                  Data surat sakit yang tersimpan di blockchain tidak dapat diubah atau dihapus
                </CardDescription>
              </CardHeader>
            </Card>
            <Card className="bg-gray-50 border-0 rounded-lg">
              <CardHeader>
                <ShieldCheck className="h-12 w-12 text-primary mb-4" />
                <CardTitle>Secure & Private</CardTitle>
                <CardDescription>
                  Enkripsi data dan autentikasi JWT untuk keamanan maksimal
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* ARTIKEL */}
      <section id="artikel" className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">Artikel</h2>
          </div>

          {/* Garis horizontal + bulatan 1-2-3 */}
          <div className="flex justify-center mb-12">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-black rounded-full flex items-center justify-center text-white text-sm font-bold">1</div>
              <div className="w-16 h-px bg-black mx-4"></div>
              <div className="w-8 h-8 bg-black rounded-full flex items-center justify-center text-white text-sm font-bold">2</div>
              <div className="w-16 h-px bg-black mx-4"></div>
              <div className="w-8 h-8 bg-black rounded-full flex items-center justify-center text-white text-sm font-bold">3</div>
            </div>
          </div>

          {/* 3 kartu artikel */}
          <div className="grid md:grid-cols-3 gap-8">
            <Card className="bg-white border-0 rounded-lg overflow-hidden">
              <div className="relative h-48 w-full bg-gray-200">
                <Image
                  src="/artikel.png"
                  alt="Gambar Artikel"
                  fill
                  sizes="(min-width: 768px) 33vw, 100vw"
                  className="object-cover object-center"
                  priority={false}
                />
              </div>
              <CardHeader>
                <CardTitle className="text-lg">Implementasi Blockchain di Kesehatan</CardTitle>
                <CardDescription>
                  Bagaimana teknologi blockchain merevolusi sistem kesehatan dengan data yang immutable dan transparan.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link href={`/artikel/${articles[0].slug}`} className="w-full border rounded-lg py-3 font-medium hover:bg-gray-50 transition inline-block text-center">
                  Selengkapnya
                </Link>
              </CardContent>
            </Card>

            <Card className="bg-white border-0 rounded-lg overflow-hidden">
              <div className="relative h-48 w-full bg-gray-200">
                <Image
                  src="/artikel.png"
                  alt="Gambar Artikel"
                  fill
                  sizes="(min-width: 768px) 33vw, 100vw"
                  className="object-cover object-center"
                  priority={false}
                />
              </div>
              <CardHeader>
                <CardTitle className="text-lg">Keamanan Data Medis</CardTitle>
                <CardDescription>
                  Pentingnya keamanan data medis dan bagaimana blockchain memberikan solusi yang efektif.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link href={`/artikel/${articles[1].slug}`} className="w-full border rounded-lg py-3 font-medium hover:bg-gray-50 transition inline-block text-center">
                  Selengkapnya
                </Link>
              </CardContent>
            </Card>

            <Card className="bg-white border-0 rounded-lg overflow-hidden">
              <div className="relative h-48 w-full bg-gray-200">
                <Image
                  src="/artikel.png"
                  alt="Gambar Artikel"
                  fill
                  sizes="(min-width: 768px) 33vw, 100vw"
                  className="object-cover object-center"
                  priority={false}
                />
              </div>
              <CardHeader>
                <CardTitle className="text-lg">Digitalisasi Surat Sakit</CardTitle>
                <CardDescription>
                  Transformasi dari sistem manual ke digital dengan QR code dan verifikasi blockchain.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link href={`/artikel/${articles[2].slug}`} className="w-full border rounded-lg py-3 font-medium hover:bg-gray-50 transition inline-block text-center">
                  Selengkapnya
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* TENTANG (placeholder) */}
      <section id="tentang" className="py-20 bg-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-8">Tentang DipoVerify</h2>
          <p className="text-gray-600 max-w-3xl mx-auto">
            DipoVerify adalah platform inovatif yang menggabungkan teknologi blockchain untuk memverifikasi keaslian surat keterangan sakit.
            Dengan Hyperledger Fabric sebagai backbone, sistem ini memastikan data medis tetap aman, transparan, dan tidak dapat dimanipulasi.
          </p>
        </div>
      </section>
    </div>
  )
}
