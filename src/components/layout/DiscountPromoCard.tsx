import Link from "next/link";
import { ArrowRight, BadgePercent, Sparkles } from "lucide-react";

export function DiscountPromoCard({
  compact = false,
}: {
  compact?: boolean;
}) {
  return (
    <aside
      aria-label="৪০% ডিসকাউন্ট অফার"
      className={`relative overflow-hidden rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-[#FFFDF9] via-amber-50/90 to-[#F5EBE6] shadow-sm ${
        compact ? "p-4" : "px-4 py-3.5 sm:px-5 sm:py-4"
      }`}
    >
      <div
        className={`flex gap-3 ${
          compact
            ? "flex-col items-start"
            : "flex-col justify-between sm:flex-row sm:items-center"
        }`}
      >
        <div className="flex items-start gap-3">
          <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#9E3E28] text-amber-200 shadow-sm">
            <BadgePercent className="h-5 w-5" />
          </span>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/90 px-2.5 py-0.5 text-[11px] font-extrabold text-[#5C1F14]">
                <Sparkles className="h-3 w-3" />
                সীমিত সময়ের অফার • ৪০% ডিসকাউন্ট
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#9E3E28]">
                Special Offer
              </span>
            </div>

            <p className="text-xs leading-relaxed text-[#1F1715] sm:text-sm">
              আপনি যেকোনো একটি প্যাকেজ এনরোল করে থাকলে অন্য আরেকটি প্যাকেজ
              এনরোলমেন্টে পাচ্ছেন{" "}
              <strong className="font-extrabold text-[#9E3E28]">
                ৪০% ডিসকাউন্ট
              </strong>
              । অফারটি সীমিত সময়ের জন্য—আর দেরি করবেন না, আজই এনরোল করুন
              পছন্দের আরেকটি প্যাকেজ!
            </p>
          </div>
        </div>

        <Link
          href="/packages"
          className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#9E3E28] px-4 py-2.5 text-xs font-bold text-[#FAF7F2] shadow-sm transition hover:bg-[#7C2D1D] sm:text-sm ${
            compact ? "w-full" : ""
          }`}
        >
          প্যাকেজ এনরোল করুন
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </aside>
  );
}
