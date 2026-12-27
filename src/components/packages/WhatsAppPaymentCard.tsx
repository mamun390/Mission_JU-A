"use client";

import { useState } from "react";
import { Check, CheckCircle2, Clock, Copy, MessageCircle, XCircle } from "lucide-react";
import { buildWhatsAppPaymentUrl } from "@/lib/exam-lifecycle";

export function WhatsAppPaymentCard({
  studentCode,
  studentName,
  phone,
  packageTitle,
  priceBdt,
  status,
  whatsappNumber,
}: {
  studentCode: string;
  studentName: string;
  phone: string;
  packageTitle: string;
  priceBdt: number;
  status: "PENDING" | "APPROVED" | "REJECTED";
  whatsappNumber: string;
}) {
  const [copied, setCopied] = useState(false);

  const waUrl = buildWhatsAppPaymentUrl(whatsappNumber, {
    studentCode,
    studentName,
    phone,
    packageTitle,
    priceBdt,
  });

  function copyId() {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(studentCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-[#9E3E28]">
            {packageTitle}
          </p>
          <p className="mt-0.5 text-lg font-extrabold text-[#7C2D1D]">
            ফি: ৳{priceBdt}
          </p>
        </div>

        {status === "APPROVED" ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-green-200 bg-green-50 px-3 py-1 text-xs font-bold text-green-700">
            <CheckCircle2 className="h-4 w-4" />
            অনুমোদিত (সব এক্সাম চালু)
          </span>
        ) : status === "REJECTED" ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-bold text-red-700">
            <XCircle className="h-4 w-4" />
            বাতিলকৃত
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
            <Clock className="h-4 w-4" />
            অ্যাডমিন অনুমোদনের অপেক্ষায়
          </span>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E6DDD4] bg-[#F5EBE6]/70 px-4 py-3">
        <div>
          <p className="text-[11px] font-medium text-[#5C4D47]">
            আপনার স্টুডেন্ট ID নম্বর
          </p>
          <p className="font-mono text-lg font-extrabold text-[#7C2D1D]">
            {studentCode}
          </p>
        </div>
        <button
          type="button"
          onClick={copyId}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6DDD4] bg-[#FFFDF9] px-3 py-1.5 text-xs font-semibold text-[#7C2D1D] hover:bg-[#FAF7F2]"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-green-700" /> কপি হয়েছে
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" /> ID কপি করুন
            </>
          )}
        </button>
      </div>

      {status !== "APPROVED" && (
        <div className="mt-4 space-y-3">
          <p className="text-xs leading-relaxed text-[#5C4D47]">
            এই ID নম্বরটি (<strong>{studentCode}</strong>) ব্যবহার করে পেমেন্ট
            সম্পন্ন করতে নিচের WhatsApp আইকনে ক্লিক করে কথা বলুন (Communicate on
            WhatsApp)। পেমেন্ট যাচাইয়ের পর অ্যাডমিন অনুমোদন করলে এই প্যাকেজের সব
            পরীক্ষা দিতে পারবেন।
          </p>

          {waUrl ? (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-green-700"
            >
              <MessageCircle className="h-5 w-5" />
              Communicate on WhatsApp — মেসেজ পাঠান
            </a>
          ) : (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              অ্যাডমিন এখনো WhatsApp নম্বর সেট করেননি। অনুগ্রহ করে অ্যাডমিনের সাথে আপনার
              ID (<strong>{studentCode}</strong>) শেয়ার করুন।
            </div>
          )}
        </div>
      )}
    </div>
  );
}
