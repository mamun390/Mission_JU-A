import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ExamFormClient } from "@/components/admin/ExamFormClient";

export default function NewExamPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <Link
        href="/admin"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#7C2D1D] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        ড্যাশবোর্ডে ফিরে যান
      </Link>
      <h1 className="mt-3 text-2xl font-bold text-[#7C2D1D]">
        নতুন এক্সাম তৈরি করুন
      </h1>
      <div className="mt-5">
        <ExamFormClient />
      </div>
    </div>
  );
}
