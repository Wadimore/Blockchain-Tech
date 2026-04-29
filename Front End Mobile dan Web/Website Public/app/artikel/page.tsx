import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, ShieldCheck, Users } from "lucide-react";
import { articles } from "@/lib/articles";

const iconMap = {
  FileText: FileText,
  ShieldCheck: ShieldCheck,
  Users: Users,
};

export default function ArtikelPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-bold mb-4">Artikel</h1>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Pelajari lebih dalam tentang teknologi blockchain dalam kesehatan dan inovasi digitalisasi medis.
          </p>
        </div>

        {/* Step indicator */}
        <div className="flex justify-center mb-12">
          <div className="flex items-center">
            <div className="w-8 h-8 bg-black rounded-full flex items-center justify-center text-white text-sm font-bold">1</div>
            <div className="w-16 h-px bg-black mx-4"></div>
            <div className="w-8 h-8 bg-black rounded-full flex items-center justify-center text-white text-sm font-bold">2</div>
            <div className="w-16 h-px bg-black mx-4"></div>
            <div className="w-8 h-8 bg-black rounded-full flex items-center justify-center text-white text-sm font-bold">3</div>
          </div>
        </div>

        {/* Articles grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {articles.map((article) => {
            const IconComponent = iconMap[article.icon as keyof typeof iconMap];
            return (
              <Card key={article.id} className="rounded-xl overflow-hidden border shadow-sm bg-white">
                <div className="h-40 bg-gray-200 flex items-center justify-center">
                  <IconComponent className="h-12 w-12 text-gray-500" />
                </div>
                <CardHeader className="p-6">
                  <CardTitle className="text-lg font-bold">{article.title}</CardTitle>
                  <CardDescription className="text-gray-600">
                    {article.excerpt}
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-6 pt-0">
                  <Link
                    href={`/artikel/${article.slug}`}
                    className="w-full border rounded-lg py-3 font-medium hover:bg-gray-50 transition inline-block text-center"
                  >
                    Selengkapnya
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="text-center mt-12">
          <Link href="/" className="text-blue-600 hover:text-blue-800 font-medium">
            ← Kembali ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}