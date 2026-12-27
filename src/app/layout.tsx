import type { Metadata } from "next";
import { Hind_Siliguri } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-hind-siliguri",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Mission JU-A Unit — JU A Unit Admission Preparation",
  description:
    "জাহাঙ্গীরনগর বিশ্ববিদ্যালয় A ইউনিট ভর্তি প্রস্তুতির অনলাইন MCQ পরীক্ষা ও মেরিট প্ল্যাটফর্ম।",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="bn" className={hindSiliguri.variable}>
      <body className="relative min-h-screen bg-[#FAF7F2] text-[#1F1715] antialiased">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 bg-cover bg-center bg-no-repeat opacity-[0.12]"
          style={{
            backgroundImage: "url('/images/ju-shaheed-minar.jpg')",
          }}
        />
        {children}
      </body>
    </html>
  );
}
