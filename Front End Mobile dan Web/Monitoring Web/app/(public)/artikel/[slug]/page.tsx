import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays } from "lucide-react";

import { getArticleBySlug } from "@/lib/articles";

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
    <div className="bg-gray-50 px-6 py-16">
      <article className="mx-auto max-w-4xl rounded-lg border border-gray-200 bg-white p-8 shadow-sm md:p-10">
        <div className="mb-6 flex items-center gap-2 text-sm text-gray-500">
          <CalendarDays className="h-4 w-4" />
          {article.date}
        </div>

        <h1 className="text-3xl font-bold text-gray-950 md:text-4xl">
          {article.title}
        </h1>

        <div className="mt-8 space-y-5">
          {article.content.map((paragraph) => (
            <p key={paragraph} className="text-sm leading-7 text-gray-700 md:text-base">
              {paragraph}
            </p>
          ))}
        </div>

        <div className="mt-10 border-t border-gray-100 pt-6">
          <Link
            href="/artikel"
            className="inline-flex h-10 items-center rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-900 hover:bg-gray-50"
          >
            Kembali ke Artikel
          </Link>
        </div>
      </article>
    </div>
  );
}
