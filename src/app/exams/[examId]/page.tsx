import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Clock,
  FileQuestion,
  Package,
  ShieldAlert,
} from "lucide-react";
import { getSessionUser } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import {
  canTakePractice,
  computeExamLifecycle,
  examModeLabelBn,
  formatDhakaDateTime,
  isResultReleased,
  lifecycleLabelBn,
} from "@/lib/exam-lifecycle";
import { AppShell } from "@/components/layout/AppShell";
import { ExamBriefingClient } from "@/components/exams/ExamBriefingClient";

export const dynamic = "force-dynamic";

export default async function ExamBriefingPage({
  params,
}: {
  params: Promise<{ examId: string }>;
}) {
  const [{ examId }, { user }] = await Promise.all([params, getSessionUser()]);
  const supabase = getSupabaseAdmin();
  const now = new Date();

  const { data: exam } = await supabase
    .from("exams")
    .select("*, exam_packages(id, title, price_bdt)")
    .eq("id", examId)
    .maybeSingle();

  if (!exam || exam.status !== "PUBLISHED") {
    notFound();
  }

  const [{ count: questionCount }, { data: waSetting }] = await Promise.all([
    supabase
      .from("questions")
      .select("id", { count: "exact", head: true })
      .eq("exam_id", exam.id),
    supabase
      .from("site_settings")
      .select("value")
      .eq("key", "whatsapp_number")
      .maybeSingle(),
  ]);

  let officialAttempt: {
    id: string;
    status: string;
    expires_at: string;
    final_score: number | null;
  } | null = null;
  let activePracticeAttempt: { id: string; expires_at: string } | null = null;
  let enrollmentStatus: "NONE" | "PENDING" | "APPROVED" | "REJECTED" = "NONE";
  // The Combine package the student is approved in, which unlocks every package's exams.
  let combinePackageId: string | null = null;

  if (user) {
    const [{ data: attempts }, enrollmentRes, { data: combine }] = await Promise.all([
      supabase
        .from("exam_attempts")
        .select("id, attempt_type, status, expires_at, final_score")
        .eq("exam_id", exam.id)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      exam.package_id
        ? supabase
            .from("package_enrollments")
            .select("status")
            .eq("user_id", user.id)
            .eq("package_id", exam.package_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      exam.package_id
        ? supabase
            .from("package_enrollments")
            .select("package_id, exam_packages!inner(includes_all_packages)")
            .eq("user_id", user.id)
            .eq("status", "APPROVED")
            .eq("exam_packages.includes_all_packages", true)
            .limit(1)
        : Promise.resolve({ data: [] }),
    ]);
    combinePackageId = combine?.[0]?.package_id ?? null;

    if (enrollmentRes.data?.status) {
      enrollmentStatus = enrollmentRes.data.status;
    }
    if (combinePackageId && enrollmentStatus !== "APPROVED") {
      enrollmentStatus = "APPROVED";
    } else {
      combinePackageId = null;
    }

    for (const a of attempts ?? []) {
      if (a.attempt_type === "OFFICIAL_LIVE" && !officialAttempt) {
        officialAttempt = {
          id: a.id,
          status: a.status,
          expires_at: a.expires_at,
          final_score: a.final_score,
        };
      }
      if (
        a.attempt_type === "PRACTICE" &&
        a.status === "IN_PROGRESS" &&
        new Date(a.expires_at).getTime() > now.getTime() &&
        !activePracticeAttempt
      ) {
        activePracticeAttempt = { id: a.id, expires_at: a.expires_at };
      }
    }
  }

  const qCount = questionCount ?? 0;
  const totalMarks = Number((qCount * exam.marks_per_question).toFixed(2));
  const lifecycle = computeExamLifecycle(exam, now);
  const practiceAvailable = canTakePractice(exam, now);
  const resultReleased = isResultReleased(exam, now);
  // An exam of the student's own course leads back to that course (or to the Combine
  // course that unlocked it), not to the full list.
  const courseHref =
    exam.package_id && enrollmentStatus === "APPROVED"
      ? `/courses/${combinePackageId ?? exam.package_id}`
      : null;

  return (
    <AppShell user={user}>
      <div className="mx-auto max-w-4xl px-4 py-8">
        <Link
          href={courseHref ?? "/exams"}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#7C2D1D] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          {courseHref ? "কোর্সে ফিরে যান" : "এক্সামসমূহে ফিরে যান"}
        </Link>

        <div className="mt-4 rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9]/95 p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#F5EBE6] px-3 py-1 text-xs font-bold text-[#7C2D1D]">
              {lifecycleLabelBn(lifecycle)}
            </span>
            <span className="rounded-full border border-[#E6DDD4] bg-[#FAF7F2] px-3 py-1 text-xs font-semibold text-[#5C4D47]">
              {examModeLabelBn(exam.exam_mode)}
            </span>
            {exam.category && (
              <span className="rounded-full border border-[#E6DDD4] bg-[#FAF7F2] px-3 py-1 text-xs font-medium text-[#5C4D47]">
                {exam.category}
              </span>
            )}
            {exam.exam_packages && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900">
                <Package className="h-3.5 w-3.5" />
                প্যাকেজ: {exam.exam_packages.title}
              </span>
            )}
          </div>

          <h1 className="mt-3 text-2xl font-bold text-[#7C2D1D] sm:text-3xl">
            {exam.title}
          </h1>
          {exam.description && (
            <p className="mt-2 text-sm leading-relaxed text-[#5C4D47] sm:text-base">
              {exam.description}
            </p>
          )}

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#5C4D47]">
                <Calendar className="h-4 w-4 text-[#9E3E28]" />
                সময়সূচি
              </div>
              {exam.exam_mode === "SCHEDULED_LIVE" ? (
                <>
                  <p className="mt-1 text-xs font-bold text-[#1F1715]">
                    শুরু: {formatDhakaDateTime(exam.live_start_at)}
                  </p>
                  <p className="text-xs font-bold text-[#1F1715]">
                    শেষ: {formatDhakaDateTime(exam.live_end_at)}
                  </p>
                </>
              ) : (
                <p className="mt-1 text-sm font-bold text-green-700">
                  যেকোনো সময় দেওয়া যাবে
                </p>
              )}
            </div>

            <div className="rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#5C4D47]">
                <Clock className="h-4 w-4 text-[#9E3E28]" />
                সময়সীমা
              </div>
              <p className="mt-1 text-lg font-bold text-[#7C2D1D]">
                {exam.duration_minutes} মিনিট
              </p>
            </div>

            <div className="rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#5C4D47]">
                <FileQuestion className="h-4 w-4 text-[#9E3E28]" />
                প্রশ্ন ও মোট নম্বর
              </div>
              <p className="mt-1 text-lg font-bold text-[#7C2D1D]">
                {qCount}টি প্রশ্ন • {totalMarks} নম্বর
              </p>
            </div>

            <div className="rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#5C4D47]">
                <ShieldAlert className="h-4 w-4 text-red-600" />
                নেগেটিভ মার্কিং
              </div>
              <p className="mt-1 text-sm font-bold text-red-700">
                {exam.negative_marking_enabled
                  ? `প্রতি ভুল উত্তরে -${exam.negative_mark_value} নম্বর কাটা যাবে`
                  : "নেগেটিভ মার্কিং নেই"}
              </p>
            </div>
          </div>

          {exam.syllabus && (
            <div className="mt-6 rounded-xl border border-[#E6DDD4] bg-[#FAF7F2]/70 p-4">
              <h2 className="text-sm font-bold text-[#7C2D1D]">সিলেবাস</h2>
              <p className="mt-1 whitespace-pre-line text-sm text-[#5C4D47]">
                {exam.syllabus}
              </p>
            </div>
          )}

          <div className="mt-4 rounded-xl border border-[#E6DDD4] bg-[#FAF7F2]/70 p-4">
            <h2 className="text-sm font-bold text-[#7C2D1D]">পরীক্ষার নিয়মাবলি</h2>
            {exam.instructions && (
              <p className="mt-1 whitespace-pre-line text-sm text-[#5C4D47]">
                {exam.instructions}
              </p>
            )}
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#5C4D47]">
              <li>সাবমিট করার পর আর উত্তর পরিবর্তন করা যাবে না।</li>
              <li>সঠিক উত্তর ও ব্যাখ্যা ফলাফলের সাথে দেখতে পারবেন।</li>
            </ul>
          </div>

          <div className="mt-6">
            <ExamBriefingClient
              examId={exam.id}
              examMode={exam.exam_mode}
              lifecycle={lifecycle}
              practiceAvailable={practiceAvailable}
              resultReleased={resultReleased}
              questionCount={qCount}
              packageInfo={exam.exam_packages}
              enrollmentStatus={enrollmentStatus}
              whatsappNumber={waSetting?.value ?? ""}
              viewer={
                user
                  ? {
                      id: user.id,
                      studentCode: user.studentCode,
                      name: user.name,
                      phone: user.phone,
                      role: user.role,
                      officialAttempt,
                      activePracticeAttempt,
                    }
                  : null
              }
            />
          </div>
        </div>
      </div>
    </AppShell>
  );
}
