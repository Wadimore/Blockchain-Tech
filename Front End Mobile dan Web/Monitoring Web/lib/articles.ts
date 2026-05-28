export interface Article {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  icon: "FileText" | "ShieldCheck" | "Users";
  content: string[];
  date: string;
}

export const articles: Article[] = [
  {
    id: "1",
    slug: "blockchain-kesehatan",
    title: "Implementasi Blockchain di Kesehatan",
    excerpt:
      "Bagaimana blockchain menjaga integritas data surat sakit agar mudah diverifikasi.",
    icon: "FileText",
    date: "26-02-2024",
    content: [
      "Teknologi blockchain membantu menjaga keaslian dokumen medis dengan menyimpan hash dokumen secara immutable.",
      "DipoVerify menggunakan Hyperledger Fabric untuk mencatat hash surat sakit yang sudah diverifikasi oleh klinik.",
      "Saat QR code dipindai, sistem mencocokkan data surat dengan hash yang tersimpan di ledger.",
      "Dengan pola ini, pihak akademik dapat memeriksa surat sakit tanpa harus membuka akses penuh ke data internal klinik.",
    ],
  },
  {
    id: "2",
    slug: "keamanan-data-medis",
    title: "Keamanan Data Medis",
    excerpt:
      "Prinsip keamanan data medis dalam proses verifikasi surat sakit digital.",
    icon: "ShieldCheck",
    date: "26-02-2024",
    content: [
      "Data medis adalah informasi sensitif yang harus dilindungi sejak proses pembuatan sampai verifikasi.",
      "DipoVerify memisahkan data operasional di database dengan bukti keaslian di blockchain.",
      "Penyimpanan hash di ledger membantu mendeteksi perubahan data tanpa mengekspos detail medis secara berlebihan.",
      "Autentikasi berbasis role memastikan admin, dokter, dan akademik hanya mengakses fitur sesuai kewenangannya.",
    ],
  },
  {
    id: "3",
    slug: "digitalisasi-surat-sakit",
    title: "Digitalisasi Surat Sakit",
    excerpt:
      "Transformasi surat sakit manual menjadi dokumen digital dengan QR code.",
    icon: "Users",
    date: "26-02-2024",
    content: [
      "Surat sakit digital mempercepat proses pembuatan, approval dokter, dan verifikasi oleh pihak akademik.",
      "QR code pada dokumen mengarah ke halaman publik yang menampilkan status validitas surat.",
      "Jika dokumen berubah setelah diverifikasi, hash yang dihitung ulang tidak akan cocok dengan hash di blockchain.",
      "Alur digital ini mengurangi risiko pemalsuan sekaligus membuat proses administrasi lebih ringkas.",
    ],
  },
];

export function getAllArticles() {
  return articles;
}

export function getArticleBySlug(slug: string) {
  return articles.find((article) => article.slug === slug);
}
