import Link from "next/link";
import { FileText, ShieldCheck, Users } from "lucide-react";

import { articles } from "@/lib/articles";

const iconMap = {
  FileText,
  ShieldCheck,
  Users,
};

export default function ArtikelPage() {
  return (
    <div className="bg-gray-50 px-6 py-16">
      <div className="mx-auto max-w-6xl">
        <div className="mb-12 max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-normal text-teal-700">
            Artikel
          </p>
          <h1 className="mt-3 text-4xl font-bold text-gray-950">
            Artikel DipoVerify
          </h1>
          <p className="mt-4 text-sm leading-7 text-gray-600">
            Kumpulan ringkasan edukasi tentang blockchain, keamanan data medis,
            dan digitalisasi surat sakit.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {articles.map((article) => {
            const Icon = iconMap[article.icon];
            return (
              <Link
                key={article.id}
                href={`/artikel/${article.slug}`}
                className="rounded-lg border border-gray-200 bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-lg bg-neutral-950 text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="text-xs font-semibold text-gray-500">
                  {article.date}
                </div>
                <h2 className="mt-3 text-lg font-semibold text-gray-950">
                  {article.title}
                </h2>
                <p className="mt-3 text-sm leading-6 text-gray-600">
                  {article.excerpt}
                </p>
              </Link>
            );
          })}
        </div>

        <div className="mt-10">
          <Link
            href="/#artikel"
            className="inline-flex h-10 items-center rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-900 hover:bg-gray-50"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
