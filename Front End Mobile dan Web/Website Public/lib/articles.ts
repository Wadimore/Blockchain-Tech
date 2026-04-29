export interface Article {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  icon: string;
  content: string[];
  date: string;
  attachmentUrl?: string;
  attachmentLabel?: string;
}

export const articles: Article[] = [
  {
    id: "1",
    slug: "blockchain-kesehatan",
    title: "Implementasi Blockchain di Kesehatan",
    excerpt: "Bagaimana teknologi blockchain merevolusi sistem kesehatan dengan data yang immutable dan transparan.",
    icon: "FileText",
    content: [
      "Teknologi blockchain telah merevolusi berbagai industri, termasuk sektor kesehatan. Dengan kemampuan untuk menyimpan data secara immutable dan transparan, blockchain menawarkan solusi inovatif untuk masalah keamanan data medis.",
      "Blockchain memungkinkan penyimpanan data medis yang tidak dapat diubah atau dihapus, memastikan integritas informasi kesehatan pasien. Setiap transaksi tercatat dalam blok yang saling terhubung, menciptakan rantai yang aman.",
      "Platform DipoVerify menggunakan Hyperledger Fabric untuk memverifikasi keaslian surat sakit. Setiap dokumen di-hash dan disimpan di blockchain, memungkinkan verifikasi instan melalui QR code.",
      "Dengan teknologi ini, rumah sakit dan institusi pendidikan dapat memastikan keaslian dokumen medis tanpa khawatir akan pemalsuan atau manipulasi data.",
      "Implementasi blockchain di kesehatan membawa manfaat signifikan dalam hal transparansi, keamanan, dan efisiensi. Pasien dapat memiliki kontrol lebih besar atas data kesehatan mereka, sementara penyedia layanan kesehatan dapat mengurangi risiko kesalahan dan penipuan."
    ],
    date: "26-02-2024",
    attachmentUrl: "/sample-article.pdf",
    attachmentLabel: "Unduh PDF Artikel"
  },
  {
    id: "2",
    slug: "keamanan-data-medis",
    title: "Keamanan Data Medis",
    excerpt: "Pentingnya keamanan data medis dan bagaimana blockchain memberikan solusi yang efektif.",
    icon: "ShieldCheck",
    content: [
      "Data medis merupakan salah satu jenis data paling sensitif yang ada. Pelanggaran keamanan data medis dapat berdampak serius pada privasi pasien dan kepercayaan terhadap sistem kesehatan.",
      "Data medis sering kali tersebar di berbagai sistem dan platform, membuatnya rentan terhadap serangan cyber. Kasus pelanggaran data medis telah meningkat drastis dalam beberapa tahun terakhir.",
      "Blockchain menawarkan pendekatan baru untuk keamanan data dengan desain yang terdesentralisasi. Data tidak disimpan di satu lokasi, melainkan didistribusikan di seluruh jaringan node.",
      "Teknologi enkripsi dan konsensus yang digunakan dalam blockchain memastikan bahwa data tetap aman dan hanya dapat diakses oleh pihak yang berwenang.",
      "Dengan blockchain, rumah sakit dapat berbagi data medis secara aman antar institusi, memfasilitasi diagnosis yang lebih akurat dan perawatan yang lebih baik.",
      "Keamanan data medis adalah prioritas utama dalam era digital saat ini. Blockchain memberikan fondasi yang kuat untuk melindungi informasi kesehatan pasien dari ancaman cyber."
    ],
    date: "26-02-2024",
    attachmentUrl: "/medical-security-guide.pdf",
    attachmentLabel: "Unduh Panduan Keamanan"
  },
  {
    id: "3",
    slug: "digitalisasi-surat-sakit",
    title: "Digitalisasi Surat Sakit",
    excerpt: "Transformasi dari sistem manual ke digital dengan QR code dan verifikasi blockchain.",
    icon: "Users",
    content: [
      "Digitalisasi surat sakit merupakan langkah penting dalam modernisasi sistem kesehatan. Dengan teknologi digital, proses verifikasi dan validasi dokumen medis menjadi lebih efisien dan aman.",
      "Sistem manual dalam pengelolaan surat sakit sering kali memakan waktu dan rentan terhadap kesalahan. Proses verifikasi memerlukan pemeriksaan fisik dan kontak dengan pihak terkait.",
      "Sistem digital memungkinkan verifikasi instan melalui QR code yang terintegrasi dengan blockchain. Setiap surat sakit memiliki hash unik yang dapat diverifikasi secara real-time.",
      "Dengan menyimpan hash dokumen di blockchain, sistem memastikan bahwa surat sakit tidak dapat dipalsukan. Setiap upaya manipulasi akan terdeteksi karena perubahan hash akan memutus rantai blok.",
      "Platform seperti DipoVerify memanfaatkan teknologi ini untuk menciptakan ekosistem kesehatan yang lebih transparan dan dapat dipercaya.",
      "Digitalisasi surat sakit hanyalah awal dari transformasi digital di sektor kesehatan. Dengan adopsi teknologi blockchain, kita dapat menciptakan sistem kesehatan yang lebih efisien, aman, dan transparan.",
      "Pasien dan institusi pendidikan akan mendapatkan manfaat dari sistem yang lebih cepat dan akurat dalam verifikasi dokumen medis."
    ],
    date: "26-02-2024"
  }
];

export function getArticleBySlug(slug: string): Article | undefined {
  return articles.find(article => article.slug === slug);
}