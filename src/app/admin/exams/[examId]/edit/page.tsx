import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import { ExamFormClient } from "@/components/admin/ExamFormClient";

export const dynamic = "force-dynamic";

export default async function EditExamPage({
  params,
}: {
  params: Promise<{ examId: string }>;
}) {
  const { examId } = await params;
  const supabase = getSupabaseAdmin();

  const [{ data: exam }, { count: attemptCount }] = await Promise.all([
    supabase.from("exams").select("*").eq("id", examId).maybeSingle(),
    supabase
      .from("exam_attempts")
      .select("id", { count: "exact", head: true })
      .eq("exam_id", examId),
  ]);

  if (!exam) notFound();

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
        এক্সাম সেটিংস সম্পাদনা
      </h1>
      <div className="mt-5">
        <ExamFormClient initial={exam} locked={(attemptCount ?? 0) > 0} />
      </div>
    </div>
  );
}
