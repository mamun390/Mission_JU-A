import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

function FortyPercentBadge({
  compact = false,
  pinned = false,
}: {
  compact?: boolean;
  pinned?: boolean;
}) {
  const sizeClass = pinned
    ? "h-12 w-12 sm:h-16 sm:w-16"
    : compact
      ? "h-24 w-24"
      : "h-24 w-24 sm:h-28 sm:w-28";
  return (
    <div className={`relative flex shrink-0 items-center justify-center ${sizeClass}`}>
      <div
        aria-hidden="true"
        className="absolute inset-1 rounded-full bg-amber-400/30 blur-xl"
      />
      <svg
        viewBox="0 0 120 120"
        className="relative h-full w-full drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="promoGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFF0A8" />
            <stop offset="45%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
          <radialGradient id="promoInnerRed" cx="50%" cy="40%" r="65%">
            <stop offset="0%" stopColor="#B83B23" />
            <stop offset="100%" stopColor="#65160A" />
          </radialGradient>
        </defs>

        {/* Radiating golden light burst lines */}
        <g stroke="#FDE68A" strokeWidth="1.6" strokeLinecap="round" opacity="0.85">
          <line x1="60" y1="3" x2="60" y2="11" />
          <line x1="60" y1="109" x2="60" y2="117" />
          <line x1="3" y1="60" x2="11" y2="60" />
          <line x1="109" y1="60" x2="117" y2="60" />
          <line x1="19" y1="19" x2="25" y2="25" />
          <line x1="95" y1="95" x2="101" y2="101" />
          <line x1="101" y1="19" x2="95" y2="25" />
          <line x1="25" y1="95" x2="19" y2="101" />
        </g>

        {/* Scalloped starburst outer gold ring */}
        <path
          d="M60 12 L67 17 L76 14 L81 22 L90 22 L92 31 L100 35 L98 44 L105 51 L100 60 L105 69 L98 76 L100 85 L92 89 L90 98 L81 98 L76 106 L67 103 L60 108 L53 103 L44 106 L39 98 L30 98 L28 89 L20 85 L22 76 L15 69 L20 60 L15 51 L22 44 L20 35 L28 31 L30 22 L39 22 L44 14 L53 17 Z"
          fill="url(#promoGoldGrad)"
          stroke="#FEF3C7"
          strokeWidth="1.5"
        />

        {/* Inner seal */}
        <circle
          cx="60"
          cy="60"
          r="35"
          fill="url(#promoInnerRed)"
          stroke="url(#promoGoldGrad)"
          strokeWidth="2.5"
        />

        <text
          x="60"
          y="58"
          textAnchor="middle"
          fill="url(#promoGoldGrad)"
          fontSize="27"
          fontWeight="900"
          fontFamily="system-ui, sans-serif"
        >
          40%
        </text>
        <text
          x="60"
          y="78"
          textAnchor="middle"
          fill="#FEF3C7"
          fontSize="14"
          fontWeight="800"
          letterSpacing="1.2"
          fontFamily="system-ui, sans-serif"
        >
          OFF
        </text>
      </svg>
    </div>
  );
}

export function DiscountPromoCard({
  compact = false,
  pinned = false,
}: {
  compact?: boolean;
  pinned?: boolean;
}) {
  return (
    <aside
      aria-label="৪০% ডিসকাউন্ট অফার"
      className={`relative overflow-hidden rounded-2xl border border-amber-400/50 bg-gradient-to-br from-[#9C341E] via-[#7A2112] to-[#4E1208] text-[#FAF7F2] shadow-md ${
        pinned
          ? "px-3.5 py-2.5 sm:px-5 sm:py-3"
          : compact
            ? "p-5 sm:rounded-3xl shadow-lg"
            : "px-5 py-5 sm:rounded-3xl sm:px-8 sm:py-6 shadow-lg"
      }`}
    >
      {/* Decorative diagonal light streaks & subtle geometric circles matching ad banner */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-12 h-56 w-56 rounded-full bg-amber-400/15 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-16 bottom-0 h-44 w-44 rounded-full bg-[#D97706]/20 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "radial-gradient(circle at 82% 35%, rgba(253,224,71,0.35) 0%, transparent 45%), linear-gradient(125deg, transparent 38%, rgba(251,191,36,0.22) 48%, transparent 56%)",
        }}
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 400 180"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-15"
      >
        <circle cx="365" cy="25" r="70" fill="none" stroke="#FDE68A" strokeWidth="1" />
        <circle cx="365" cy="25" r="95" fill="none" stroke="#FDE68A" strokeWidth="0.7" />
        <circle cx="25" cy="160" r="65" fill="none" stroke="#FDE68A" strokeWidth="1" />
        <path d="M290 0 V180 M330 0 V180 M370 0 V180 M260 40 H400 M260 80 H400 M260 120 H400" stroke="#FDE68A" strokeWidth="0.6" />
      </svg>

      <div
        className={`relative flex items-center justify-between ${
          pinned
            ? "flex-col gap-2.5 md:flex-row md:gap-4"
            : compact
              ? "flex-col gap-5 text-center"
              : "flex-col gap-5 md:flex-row"
        }`}
      >
        {/* Left copy */}
        <div
          className={`${
            pinned
              ? "space-y-1 max-w-3xl"
              : compact
                ? "flex flex-col items-center space-y-2.5"
                : "max-w-2xl space-y-2.5"
          }`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#FDE047] via-[#FACC15] to-[#F59E0B] font-extrabold tracking-wide text-[#4A1408] shadow-[0_0_12px_rgba(250,204,21,0.45)] ${
                pinned
                  ? "px-2.5 py-0.5 text-[10px] sm:text-[11px]"
                  : "px-3.5 py-1 text-[11px] sm:text-xs"
              }`}
            >
              <Sparkles className="h-3 w-3" />
              সীমিত সময়ের অফার • SPECIAL OFFER
            </span>

            {pinned && (
              <h2 className="text-base font-extrabold tracking-tight text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)] sm:text-xl">
                ৪০% ডিসকাউন্ট!
              </h2>
            )}
          </div>

          {!pinned && (
            <h2
              className={`font-extrabold tracking-tight text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)] ${
                compact ? "text-2xl" : "text-2xl sm:text-4xl"
              }`}
            >
              ৪০% ডিসকাউন্ট!
            </h2>
          )}

          <p
            className={`text-[#FFF3E8] ${
              pinned
                ? "text-[11px] leading-snug sm:text-xs"
                : compact
                  ? "text-xs leading-relaxed"
                  : "text-sm leading-relaxed sm:text-base"
            }`}
          >
            আপনি যেকোনো একটি প্যাকেজ এনরোল করে থাকলে অন্য আরেকটি প্যাকেজ
            এনরোলমেন্টে পাচ্ছেন{" "}
            <strong className="font-extrabold text-[#FDE047]">
              ৪০% ডিসকাউন্ট
            </strong>
            । অফারটি সীমিত সময়ের জন্য — আর দেরি করবেন না, আজই এনরোল করুন
            পছন্দের আরেকটি প্যাকেজ!
          </p>
        </div>

        {/* Right starburst seal + emerald CTA button */}
        <div
          className={`flex shrink-0 items-center ${
            pinned
              ? "w-full justify-between gap-2.5 md:w-auto md:justify-end"
              : compact
                ? "w-full flex-col gap-3"
                : "flex-col gap-3 sm:flex-row md:flex-col"
          }`}
        >
          <FortyPercentBadge compact={compact} pinned={pinned} />

          <Link
            href="/packages"
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-300/50 bg-gradient-to-b from-[#16A34A] to-[#0B7433] font-extrabold text-white shadow-[0_4px_14px_rgba(16,185,129,0.4)] transition hover:from-[#22C55E] hover:to-[#15803D] ${
              pinned
                ? "px-4 py-2 text-xs sm:text-sm"
                : compact
                  ? "w-full px-5 py-2.5 text-xs sm:text-sm"
                  : "min-w-[195px] px-5 py-2.5 text-xs sm:text-sm"
            }`}
          >
            প্যাকেজ এনরোল করুন
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </aside>
  );
}
