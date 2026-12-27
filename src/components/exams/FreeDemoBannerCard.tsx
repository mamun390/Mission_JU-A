import Link from "next/link";
import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";

export function FreeDemoBannerCard({ freeCount }: { freeCount: number }) {
  return (
    <Link
      href="/exams?filter=free"
      className="group block rounded-2xl border-2 border-emerald-300 bg-emerald-50/95 p-6 shadow-sm transition hover:border-emerald-500 hover:bg-emerald-100/70 hover:shadow-md"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white">
              <Sparkles className="h-3.5 w-3.5" />
              সম্পূর্ণ ফ্রি • কোনো এনরোলমেন্ট লাগবে না
            </span>
            <span className="rounded-full border border-emerald-300 bg-white px-3 py-0.5 text-xs font-bold text-emerald-800">
              {freeCount > 0 ? `${freeCount}টি ফ্রি এক্সাম উন্মুক্ত` : "ফ্রি ডেমো সেকশন"}
            </span>
          </div>

          <h2 className="text-xl font-extrabold text-emerald-950 sm:text-2xl">
            ফ্রি ডেমো এক্সাম
          </h2>
          <p className="max-w-2xl text-sm text-emerald-900">
            কোনো টাকা বা এনরোলমেন্ট ছাড়াই সরাসরি দেখে নিন কী কী ফ্রি পরীক্ষা আছে এবং যতবার ইচ্ছা পরীক্ষা দিয়ে নিজের প্রস্তুতি যাচাই করুন।
          </p>

          <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs font-semibold text-emerald-800">
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              লগইন বা রেজিস্ট্রেশন ছাড়াই
            </span>
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              একাধিকবার (Multiple Time) চেষ্টা করা যাবে
            </span>
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              তাৎক্ষণিক নম্বর ও ব্যাখ্যা
            </span>
          </div>
        </div>

        <div className="shrink-0">
          <span className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition group-hover:bg-emerald-700">
            ফ্রি এক্সাম দেখুন ও দিন
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}
