"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Lock,
  Play,
  Sparkles,
  Trophy,
} from "lucide-react";
import type { ComputedExamLifecycle, ExamMode } from "@/lib/exam-lifecycle";
import { WhatsAppPaymentCard } from "@/components/packages/WhatsAppPaymentCard";

interface BriefingProps {
  examId: string;
  examMode: ExamMode;
  lifecycle: ComputedExamLifecycle;
  practiceAvailable: boolean;
  resultReleased: boolean;
  questionCount: number;
  packageInfo: {
    id: string;
    title: string;
    price_bdt: number;
  } | null;
  enrollmentStatus: "NONE" | "PENDING" | "APPROVED" | "REJECTED";
  whatsappNumber: string;
  viewer: {
    id: string;
    studentCode: string;
    name: string;
    phone: string;
    role: string;
    officialAttempt: {
      id: string;
      status: string;
      expires_at: string;
      final_score: number | null;
    } | null;
    activePracticeAttempt: {
      id: string;
      expires_at: string;
    } | null;
  } | null;
}

export function ExamBriefingClient({
  examId,
  examMode,
  lifecycle,
  practiceAvailable,
  resultReleased,
  questionCount,
  packageInfo,
  enrollmentStatus,
  whatsappNumber,
  viewer,
}: BriefingProps) {
  const router = useRouter();
  const [agreed, setAgreed] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function startFreeGuestExam() {
    setError(null);
    setLoading("FREE_GUEST");
    try {
      const res = await fetch(`/api/free-exams/${examId}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guestName }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message ?? "ফ্রি এক্সাম শুরু করা যায়নি।");
        return;
      }
      router.push(`/free-exam/${examId}/attempt/${data.guestAttemptId}`);
    } catch {
      setError("নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setLoading(null);
    }
  }

  async function startExam(mode: "OFFICIAL_LIVE" | "PRACTICE") {
    setError(null);
    setLoading(mode);
    try {
      const res = await fetch(`/api/exams/${examId}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 409 && data.attemptId) {
          router.push(`/results/${data.attemptId}`);
          return;
        }
        setError(data.message ?? "পরীক্ষা শুরু করা যায়নি।");
        return;
      }
      router.push(`/exam/${examId}/attempt/${data.attemptId}`);
    } catch {
      setError("নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setLoading(null);
    }
  }

  async function requestPackageEnroll() {
    if (!packageInfo) return;
    setError(null);
    setLoading("ENROLL");
    try {
      const res = await fetch("/api/enrollments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packageId: packageInfo.id }),
      });
      if (!res.ok) {
        const d = await res.json();
        setError(d.message ?? "এনরোল করা যায়নি।");
        return;
      }
      router.refresh();
    } finally {
      setLoading(null);
    }
  }

  if (lifecycle === "CANCELLED") {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-800">
        <p className="font-semibold">এই পরীক্ষাটি কর্তৃপক্ষ কর্তৃক বাতিল করা হয়েছে।</p>
      </div>
    );
  }

  // 1. FREE GUEST EXAM (No login required!)
  if (examMode === "FREE_GUEST") {
    return (
      <div className="space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="rounded-2xl border border-green-200 bg-green-50 p-4 text-sm text-green-900">
          এই পরীক্ষাটি সবার জন্য উন্মুক্ত—<strong>লগইন ছাড়াই</strong> আপনি এখনই পরীক্ষা দিতে পারবেন!
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#7C2D1D]">
            আপনার নাম (ঐচ্ছিক)
          </label>
          <input
            type="text"
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            placeholder="যেমন: রাকিব হাসান"
            className="mt-1 max-w-sm rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3.5 py-2 text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={loading !== null || questionCount === 0}
            onClick={() => void startFreeGuestExam()}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#9E3E28] px-6 py-3 text-sm font-bold text-[#FAF7F2] hover:bg-[#7C2D1D] disabled:opacity-50"
          >
            <Play className="h-4 w-4" />
            {loading === "FREE_GUEST"
              ? "প্রস্তুত হচ্ছে..."
              : "লগইন ছাড়াই ফ্রি এক্সাম শুরু করুন"}
          </button>

          <Link
            href="/packages"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#E6DDD4] bg-[#F5EBE6] px-5 py-3 text-sm font-bold text-[#7C2D1D] hover:bg-[#FAF7F2]"
          >
            <Sparkles className="h-4 w-4 text-[#9E3E28]" />
            আরও এক্সাম দিতে প্যাকেজে এনরোল করুন
          </Link>
        </div>
      </div>
    );
  }

  // 2. Requires Login
  if (!viewer) {
    const regUrl = packageInfo
      ? `/register?packageId=${packageInfo.id}&next=/exams/${examId}`
      : `/register?next=/exams/${examId}`;
    return (
      <div className="rounded-2xl border border-[#E6DDD4] bg-[#F5EBE6]/70 p-5">
        <p className="text-sm font-medium text-[#7C2D1D]">
          {packageInfo
            ? `এই পরীক্ষাটি "${packageInfo.title}" প্যাকেজের অন্তর্ভুক্ত। অংশ নিতে রেজিস্ট্রেশন বা লগইন করুন।`
            : "পরীক্ষায় অংশগ্রহণ করতে অনুগ্রহ করে লগইন বা রেজিস্ট্রেশন করুন।"}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            href={`/login?next=/exams/${examId}`}
            className="inline-flex items-center gap-2 rounded-xl bg-[#9E3E28] px-5 py-3 text-sm font-semibold text-[#FAF7F2] hover:bg-[#7C2D1D]"
          >
            লগইন করুন
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href={regUrl}
            className="inline-flex items-center rounded-xl border border-[#E6DDD4] bg-[#FFFDF9] px-5 py-3 text-sm font-semibold text-[#7C2D1D] hover:bg-[#FAF7F2]"
          >
            {packageInfo ? "প্যাকেজসহ রেজিস্ট্রেশন করুন" : "নতুন অ্যাকাউন্ট খুলুন"}
          </Link>
        </div>
      </div>
    );
  }

  // 3. Package Gate for Students
  const isStaff = viewer.role === "ADMIN" || viewer.role === "INSTRUCTOR";
  if (packageInfo && !isStaff && enrollmentStatus !== "APPROVED") {
    return (
      <div className="space-y-4">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
            {error}
          </div>
        )}

        {enrollmentStatus === "NONE" ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <p className="flex items-center gap-2 text-sm font-bold text-amber-950">
              <Lock className="h-4 w-4" />
              এই এক্সামটি শুধুমাত্র &ldquo;{packageInfo.title}&rdquo; প্যাকেজের অনুমোদিত শিক্ষার্থীদের জন্য।
            </p>
            <p className="mt-1 text-xs text-amber-900">
              আপনার স্টুডেন্ট ID: <strong>{viewer.studentCode}</strong>। এনরোল করে WhatsApp-এ পেমেন্ট সম্পন্ন করলে অ্যাডমিন আনলক করে দেবেন।
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={loading === "ENROLL"}
                onClick={() => void requestPackageEnroll()}
                className="rounded-xl bg-[#9E3E28] px-5 py-2.5 text-sm font-bold text-[#FAF7F2] hover:bg-[#7C2D1D]"
              >
                {loading === "ENROLL"
                  ? "এনরোল হচ্ছে..."
                  : `এই প্যাকেজে এনরোল করুন (৳${packageInfo.price_bdt})`}
              </button>
              <Link
                href="/packages"
                className="rounded-xl border border-[#E6DDD4] bg-white px-4 py-2.5 text-sm font-semibold text-[#7C2D1D]"
              >
                সব প্যাকেজ দেখুন
              </Link>
            </div>
          </div>
        ) : (
          <WhatsAppPaymentCard
            studentCode={viewer.studentCode}
            studentName={viewer.name}
            phone={viewer.phone}
            packageTitle={packageInfo.title}
            priceBdt={packageInfo.price_bdt}
            status={enrollmentStatus}
            whatsappNumber={whatsappNumber}
          />
        )}
      </div>
    );
  }

  // 4. Approved / Unlocked Exam Start Controls
  const official = viewer.officialAttempt;
  const officialInProgress = official?.status === "IN_PROGRESS";
  const officialDone =
    official &&
    (official.status === "SUBMITTED" || official.status === "AUTO_SUBMITTED");

  const canStartLive = examMode === "SCHEDULED_LIVE" && lifecycle === "LIVE" && !officialDone;
  const canStartSelfOrPractice =
    examMode === "SELF_TEST" ||
    (examMode === "SCHEDULED_LIVE" && practiceAvailable);

  return (
    <div className="space-y-4">
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {questionCount === 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-800">
          এই এক্সামে এখনো প্রশ্ন যুক্ত করা হয়নি।
        </div>
      )}

      {officialDone && examMode === "SCHEDULED_LIVE" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 text-green-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span className="text-sm font-semibold">
              আপনার অফিশিয়াল লাইভ পরীক্ষা সম্পন্ন হয়েছে।
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/results/${official.id}`}
              className="rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800"
            >
              আমার রেজাল্ট দেখুন
            </Link>
            {resultReleased && (
              <Link
                href={`/exams/${examId}/leaderboard`}
                className="inline-flex items-center gap-1 rounded-xl border border-green-300 bg-white px-4 py-2 text-xs font-semibold text-green-800"
              >
                <Trophy className="h-3.5 w-3.5" />
                মেরিট লিস্ট
              </Link>
            )}
          </div>
        </div>
      )}

      {(canStartLive || canStartSelfOrPractice) && (
        <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-4 py-3 text-sm font-medium text-[#1F1715]">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="h-5 w-5 accent-[#9E3E28]"
          />
          <span>আমি নির্দেশনাগুলো পড়েছি এবং নিয়ম মেনে পরীক্ষা দিতে প্রস্তুত।</span>
        </label>
      )}

      <div className="flex flex-wrap gap-3">
        {canStartLive && (
          <button
            type="button"
            disabled={!agreed || loading !== null || questionCount === 0}
            onClick={() =>
              officialInProgress
                ? router.push(`/exam/${examId}/attempt/${official.id}`)
                : startExam("OFFICIAL_LIVE")
            }
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#9E3E28] px-6 py-3 text-sm font-bold text-[#FAF7F2] shadow-sm transition hover:bg-[#7C2D1D] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Play className="h-4 w-4" />
            {loading === "OFFICIAL_LIVE"
              ? "প্রস্তুত হচ্ছে..."
              : officialInProgress
                ? "চলমান লাইভ এক্সাম চালিয়ে যান"
                : "অফিশিয়াল লাইভ এক্সাম শুরু করুন"}
          </button>
        )}

        {examMode === "SCHEDULED_LIVE" && lifecycle === "UPCOMING" && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
            লাইভ এক্সাম নির্ধারিত সময়ে শুরু হবে। সময় হলে এখানে স্টার্ট বাটন চালু হবে।
          </div>
        )}

        {canStartSelfOrPractice && (
          <button
            type="button"
            disabled={!agreed || loading !== null || questionCount === 0}
            onClick={() =>
              viewer.activePracticeAttempt
                ? router.push(
                    `/exam/${examId}/attempt/${viewer.activePracticeAttempt.id}`
                  )
                : startExam("PRACTICE")
            }
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-sky-300 bg-sky-50 px-6 py-3 text-sm font-bold text-sky-900 transition hover:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Play className="h-4 w-4" />
            {loading === "PRACTICE"
              ? "প্রস্তুত হচ্ছে..."
              : viewer.activePracticeAttempt
                ? "চলমান পরীক্ষা চালিয়ে যান"
                : examMode === "SELF_TEST"
                  ? "সেল্ফ টেস্ট শুরু করুন (যেকোনো সময়)"
                  : "রি-এক্সাম / প্র্যাকটিস শুরু করুন (যেকোনো সময়)"}
          </button>
        )}

        {examMode === "SCHEDULED_LIVE" && resultReleased && (
          <Link
            href={`/exams/${examId}/leaderboard`}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#E6DDD4] bg-[#FFFDF9] px-5 py-3 text-sm font-semibold text-[#7C2D1D] hover:bg-[#F5EBE6]"
          >
            <Trophy className="h-4 w-4 text-[#9E3E28]" />
            অফিশিয়াল মেরিট লিস্ট
          </Link>
        )}
      </div>
    </div>
  );
}
