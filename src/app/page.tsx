import Link from "next/link";
import { BookOpenCheck, Clock, ShieldCheck, Trophy } from "lucide-react";

export default function HomePage() {
  return (
    <main className="min-h-screen">
      <header className="border-b border-[#E6DDD4] bg-[#FFFDF9]/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#9E3E28] text-lg font-bold text-[#FAF7F2] shadow-sm">
              JU
            </span>
            <span className="text-xl font-bold text-[#7C2D1D]">
              Mission_JU-A
            </span>
          </Link>
          <span className="rounded-full border border-[#E6DDD4] bg-[#F5EBE6] px-3 py-1 text-xs font-semibold text-[#7C2D1D]">
            JU A Unit
          </span>
        </div>
      </header>

      <section className="relative overflow-hidden border-b border-[#E6DDD4] bg-[#9E3E28] px-4 py-16 text-[#FAF7F2]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-20 mix-blend-multiply"
          style={{
            backgroundImage: "url('/images/ju-shaheed-minar.jpg')",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#7C2D1D]/85 via-[#9E3E28]/75 to-[#5C1F14]/90"
        />

        <div className="relative mx-auto max-w-4xl text-center">
          <p className="mb-3 inline-block rounded-full border border-[#FAF7F2]/25 bg-[#FAF7F2]/10 px-4 py-1 text-sm font-medium text-[#FAF7F2]">
            জাহাঙ্গীরনগর বিশ্ববিদ্যালয় ভর্তি প্রস্তুতি
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-[#FAF7F2] sm:text-5xl">
            JU A Unit Admission Preparation
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-[#F5EBE6] sm:text-lg">
            সময়-নিয়ন্ত্রিত লাইভ MCQ পরীক্ষা, অটো-সেভ, তাৎক্ষণিক ব্যাখ্যাসহ
            ফলাফল এবং অফিশিয়াল মেরিট লিস্ট।
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <span className="rounded-xl bg-[#FAF7F2] px-6 py-3 text-sm font-bold text-[#7C2D1D] shadow-sm">
              এক্সামসমূহ দেখুন
            </span>
            <span className="rounded-xl border border-[#FAF7F2]/40 bg-[#FAF7F2]/10 px-6 py-3 text-sm font-semibold text-[#FAF7F2]">
              লগইন / রেজিস্ট্রেশন
            </span>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9]/95 p-6 shadow-sm">
          <div className="inline-flex rounded-xl bg-[#F5EBE6] p-2.5">
            <Clock className="h-6 w-6 text-[#9E3E28]" />
          </div>
          <h2 className="mt-3 text-lg font-semibold text-[#7C2D1D]">
            সার্ভার-নিয়ন্ত্রিত টাইমার
          </h2>
          <p className="mt-1 text-sm text-[#5C4D47]">
            লাইভ এক্সামে সার্ভার সময় অনুযায়ী টাইমার ও অটো-সাবমিট।
          </p>
          <span className="mt-3 inline-block rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
            লাইভ সতর্কতা
          </span>
        </div>

        <div className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9]/95 p-6 shadow-sm">
          <div className="inline-flex rounded-xl bg-[#F5EBE6] p-2.5">
            <ShieldCheck className="h-6 w-6 text-[#9E3E28]" />
          </div>
          <h2 className="mt-3 text-lg font-semibold text-[#7C2D1D]">
            নিরাপদ অটো-সেভ
          </h2>
          <p className="mt-1 text-sm text-[#5C4D47]">
            ইন্টারনেট বিচ্ছিন্ন হলেও ডিভাইসে উত্তর সংরক্ষিত থাকে।
          </p>
          <span className="mt-3 inline-block rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-green-700">
            সব উত্তর সেভ হয়েছে
          </span>
        </div>

        <div className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9]/95 p-6 shadow-sm">
          <div className="inline-flex rounded-xl bg-[#F5EBE6] p-2.5">
            <BookOpenCheck className="h-6 w-6 text-[#9E3E28]" />
          </div>
          <h2 className="mt-3 text-lg font-semibold text-[#7C2D1D]">
            ব্যাখ্যাসহ প্র্যাকটিস
          </h2>
          <p className="mt-1 text-sm text-[#5C4D47]">
            লাইভ শেষে আনলিমিটেড প্র্যাকটিস ও সমাধান পর্যালোচনা।
          </p>
          <span className="mt-3 inline-block rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700">
            প্র্যাকটিস মোড
          </span>
        </div>

        <div className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9]/95 p-6 shadow-sm">
          <div className="inline-flex rounded-xl bg-[#F5EBE6] p-2.5">
            <Trophy className="h-6 w-6 text-[#9E3E28]" />
          </div>
          <h2 className="mt-3 text-lg font-semibold text-[#7C2D1D]">
            অফিশিয়াল মেরিট লিস্ট
          </h2>
          <p className="mt-1 text-sm text-[#5C4D47]">
            একটি অফিশিয়াল লাইভ অ্যাটাম্পট ও স্বচ্ছ র‍্যাংকিং।
          </p>
          <span className="mt-3 inline-block rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
            পরে দেখব / রিভিউ
          </span>
        </div>
      </section>
    </main>
  );
}
