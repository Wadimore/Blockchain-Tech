import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RekamMedis - Blockchain Medical Records",
  description: "Secure blockchain-based medical record management system",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
