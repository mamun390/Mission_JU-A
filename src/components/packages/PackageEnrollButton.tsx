"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Clock } from "lucide-react";

export function PackageEnrollButton({
  packageId,
  isLoggedIn,
  enrollmentStatus,
}: {
  packageId: string;
  isLoggedIn: boolean;
  enrollmentStatus: "NONE" | "PENDING" | "APPROVED" | "REJECTED";
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  if (!isLoggedIn) {
    return (
      <Link
        href={`/register?packageId=${packageId}`}
        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#9E3E28] px-4 py-2.5 text-sm font-bold text-[#FAF7F2] hover:bg-[#7C2D1D]"
      >
        এই প্যাকেজে রেজিস্ট্রেশন করুন
        <ArrowRight className="h-4 w-4" />
      </Link>
    );
  }

  if (enrollmentStatus === "APPROVED") {
    return (
      <Link
        href="/exams"
        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-green-300 bg-green-50 px-4 py-2.5 text-sm font-bold text-green-800"
      >
        <CheckCircle2 className="h-4 w-4" />
        অনুমোদিত — এক্সামসমূহ দেখুন
      </Link>
    );
  }

  if (enrollmentStatus === "PENDING") {
    return (
      <Link
        href="/dashboard"
        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-bold text-amber-900"
      >
        <Clock className="h-4 w-4" />
        অপেক্ষমাণ — ড্যাশবোর্ডে পেমেন্ট করুন
      </Link>
    );
  }

  async function enroll() {
    setLoading(true);
    try {
      const res = await fetch("/api/enrollments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packageId }),
      });
      if (res.ok) {
        router.push("/dashboard");
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      disabled={loading}
      onClick={() => void enroll()}
      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#9E3E28] px-4 py-2.5 text-sm font-bold text-[#FAF7F2] hover:bg-[#7C2D1D] disabled:opacity-50"
    >
      {loading ? "এনরোল হচ্ছে..." : "এই প্যাকেজে এনরোল করুন"}
      <ArrowRight className="h-4 w-4" />
    </button>
  );
}
