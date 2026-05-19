import Link from "next/link";
import { notFound } from "next/navigation";
import { getArticleBySlug } from "@/lib/articles";
import { Calendar, Download } from "lucide-react";

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
}

export default async function ArtikelDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);

  if (!article) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="max-w-5xl mx-auto px-4 py-10">
        <div className="rounded-3xl shadow-md bg-white p-10">
          <h1 className="text-4xl font-extrabold mb-6">{article.title}</h1>
          
          <div className="flex items-center gap-2 text-gray-600 mb-8">
            <Calendar className="h-5 w-5" />
            <span>{article.date}</span>
          </div>

          <div className="flex items-center gap-3 mb-8">
            <span className="text-gray-700 font-medium">Lampiran berita terkait:</span>
            {article.attachmentUrl ? (
              <a
                href={article.attachmentUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition text-sm font-medium"
              >
                <Download className="h-4 w-4" />
                {article.attachmentLabel || "Unduh"}
              </a>
            ) : (
              <span className="text-gray-500 text-sm">Tidak ada</span>
            )}
          </div>

          <div className="space-y-6">
            {article.content.map((paragraph, index) => (
              <p key={index} className="text-lg leading-relaxed text-gray-800">
                {paragraph}
              </p>
            ))}
          </div>

          <div className="mt-12 pt-8 border-t border-gray-200">
            <Link href="/artikel" className="text-blue-600 hover:text-blue-800 font-medium">
              ← Kembali ke Artikel
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}