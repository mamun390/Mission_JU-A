"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Clock, MessageCircle } from "lucide-react";
import { buildWhatsAppPaymentUrl } from "@/lib/exam-lifecycle";

export function PackageEnrollButton({
  packageId,
  packageTitle,
  priceBdt,
  isLoggedIn,
  enrollmentStatus,
  studentCode,
  studentName,
  phone,
  whatsappNumber = "",
}: {
  packageId: string;
  packageTitle: string;
  priceBdt: number;
  isLoggedIn: boolean;
  enrollmentStatus: "NONE" | "PENDING" | "APPROVED" | "REJECTED";
  studentCode?: string;
  studentName?: string;
  phone?: string;
  whatsappNumber?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(enrollmentStatus);
  const [error, setError] = useState<string | null>(null);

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

  if (status === "APPROVED") {
    return (
      <Link
        href={`/courses/${packageId}`}
        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-green-300 bg-green-50 px-4 py-2.5 text-sm font-bold text-green-800"
      >
        <CheckCircle2 className="h-4 w-4" />
        অনুমোদিত — কোর্সে প্রবেশ করুন
      </Link>
    );
  }

  const waUrl = buildWhatsAppPaymentUrl(whatsappNumber, {
    studentCode: studentCode ?? "",
    studentName: studentName ?? "",
    phone: phone ?? "",
    packageTitle,
    priceBdt,
  });

  if (status === "PENDING") {
    return (
      <div className="space-y-2.5 rounded-xl border border-amber-200 bg-amber-50/90 p-3">
        <div className="flex items-center justify-between gap-2 text-xs font-bold text-amber-900">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 shrink-0" />
            Communicate to the WhatsApp
          </span>
          {studentCode && (
            <span className="rounded bg-white px-2 py-0.5 font-mono text-[11px] text-[#7C2D1D]">
              ID: {studentCode}
            </span>
          )}
        </div>
        <p className="text-[11px] leading-relaxed text-amber-900">
          পেমেন্ট সম্পন্ন ও প্যাকেজ অ্যাক্টিভ করতে নিচের WhatsApp আইকনে ক্লিক করে মেসেজ পাঠান।
        </p>
        {waUrl ? (
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-green-700"
          >
            <MessageCircle className="h-5 w-5" />
            WhatsApp-এ মেসেজ পাঠান
          </a>
        ) : (
          <Link
            href="/dashboard"
            className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#9E3E28] px-4 py-2 text-xs font-bold text-[#FAF7F2]"
          >
            ড্যাশবোর্ডে দেখুন
          </Link>
        )}
      </div>
    );
  }

  async function enroll() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/enrollments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packageId }),
      });
      if (res.ok) {
        setStatus("PENDING");
        router.refresh();
      } else {
        setError("এনরোলমেন্ট অনুরোধ পাঠানো যায়নি। আবার চেষ্টা করুন।");
      }
    } catch {
      setError("নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      {error && (
        <p className="text-xs font-medium text-red-700">{error}</p>
      )}
      <button
        type="button"
        disabled={loading}
        onClick={() => void enroll()}
        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#9E3E28] px-4 py-2.5 text-sm font-bold text-[#FAF7F2] hover:bg-[#7C2D1D] disabled:opacity-50"
      >
        {loading ? "এনরোল হচ্ছে..." : "এই প্যাকেজে এনরোল করুন"}
        <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );
}
