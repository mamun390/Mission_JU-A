import Link from "next/link";
import { BookOpenCheck, Clock, ShieldCheck, Trophy } from "lucide-react";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-white">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#38B6FF] text-lg font-bold text-white">
              JU
            </span>
            <span className="text-xl font-bold text-[#0F3D6E]">
              Mission_JU-A
            </span>
          </Link>
          <span className="rounded-full bg-[#F0F9FF] px-3 py-1 text-xs font-semibold text-[#0F3D6E]">
            Setup Ready
          </span>
        </div>
      </header>

      <section
        className="px-4 py-16 text-white"
        style={{
          background:
            "linear-gradient(135deg, #38B6FF 0%, #0284C7 55%, #0F3D6E 100%)",
        }}
      >
        <div className="mx-auto max-w-4xl text-center">
          <p className="mb-3 inline-block rounded-full bg-white/15 px-4 py-1 text-sm font-medium">
            জাহাঙ্গীরনগর বিশ্ববিদ্যালয় ভর্তি প্রস্তুতি
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
            JU A Unit Admission Preparation
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-sky-50 sm:text-lg">
            সময়-নিয়ন্ত্রিত লাইভ MCQ পরীক্ষা, অটো-সেভ, তাৎক্ষণিক ব্যাখ্যাসহ
            ফলাফল এবং অফিশিয়াল মেরিট লিস্ট।
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-[#F0F9FF] p-6">
          <Clock className="h-7 w-7 text-[#0F3D6E]" />
          <h2 className="mt-3 text-lg font-semibold text-[#0F3D6E]">
            সার্ভার-নিয়ন্ত্রিত টাইমার
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            লাইভ এক্সামে সার্ভার সময় অনুযায়ী টাইমার ও অটো-সাবমিট।
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-[#F0F9FF] p-6">
          <ShieldCheck className="h-7 w-7 text-[#0F3D6E]" />
          <h2 className="mt-3 text-lg font-semibold text-[#0F3D6E]">
            নিরাপদ অটো-সেভ
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            ইন্টারনেট বিচ্ছিন্ন হলেও ডিভাইসে উত্তর সংরক্ষিত থাকে।
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-[#F0F9FF] p-6">
          <BookOpenCheck className="h-7 w-7 text-[#0F3D6E]" />
          <h2 className="mt-3 text-lg font-semibold text-[#0F3D6E]">
            ব্যাখ্যাসহ প্র্যাকটিস
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            লাইভ শেষে আনলিমিটেড প্র্যাকটিস ও সমাধান পর্যালোচনা।
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-[#F0F9FF] p-6">
          <Trophy className="h-7 w-7 text-[#0F3D6E]" />
          <h2 className="mt-3 text-lg font-semibold text-[#0F3D6E]">
            অফিশিয়াল মেরিট লিস্ট
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            একটি অফিশিয়াল লাইভ অ্যাটাম্পট ও স্বচ্ছ র‍্যাংকিং।
          </p>
        </div>
      </section>
    </main>
  );
}
