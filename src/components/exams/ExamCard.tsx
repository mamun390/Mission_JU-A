import Link from "next/link";
import { Calendar, CheckCircle2, Clock, FileQuestion, Package, Trophy } from "lucide-react";
import {
  formatDhakaDateTime,
  lifecycleLabelBn,
  type ComputedExamLifecycle,
  type ExamMode,
} from "@/lib/exam-lifecycle";

export interface PublicExamCardItem {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  exam_mode?: ExamMode;
  package_id?: string | null;
  packageTitle?: string | null;
  live_start_at: string | null;
  live_end_at: string | null;
  duration_minutes: number;
  marks_per_question: number;
  negative_marking_enabled: boolean;
  negative_mark_value: number;
  questionCount: number;
  totalMarks: number;
  lifecycle: ComputedExamLifecycle;
  practiceAvailable: boolean;
  resultReleased: boolean;
}

function badgeClasses(state: ComputedExamLifecycle): string {
  switch (state) {
    case "LIVE":
      return "border-red-200 bg-red-50 text-red-700";
    case "FREE_OPEN":
      return "border-green-200 bg-green-50 text-green-700";
    case "SELF_TEST_OPEN":
      return "border-sky-200 bg-sky-50 text-sky-800";
    case "UPCOMING":
      return "border-amber-200 bg-amber-50 text-amber-800";
    case "RESULT_PENDING":
      return "border-amber-200 bg-amber-50 text-amber-800";
    case "RESULT_PUBLISHED":
      return "border-sky-200 bg-sky-50 text-sky-800";
    case "CANCELLED":
      return "border-red-200 bg-red-50 text-red-700";
    default:
      return "border-[#E6DDD4] bg-[#F5EBE6] text-[#7C2D1D]";
  }
}

/** The viewer's own progress on this exam, shown as a small badge. */
export type MyExamStatus = "DONE" | "IN_PROGRESS";

export function ExamCard({
  exam,
  myStatus,
  hidePackage = false,
}: {
  exam: PublicExamCardItem;
  myStatus?: MyExamStatus;
  hidePackage?: boolean;
}) {
  const ctaLabel =
    exam.lifecycle === "FREE_OPEN"
      ? "লগইন ছাড়াই এক্সাম দিন"
      : exam.lifecycle === "SELF_TEST_OPEN"
        ? "সেল্ফ টেস্ট দিন"
        : exam.lifecycle === "LIVE"
          ? "লাইভ এক্সাম দিন"
          : exam.practiceAvailable
            ? "প্র্যাকটিস / বিস্তারিত"
            : "বিস্তারিত দেখুন";

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9]/95 p-5 shadow-sm transition hover:border-[#9E3E28]/50 hover:shadow-md">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeClasses(
              exam.lifecycle
            )}`}
          >
            {exam.lifecycle === "LIVE" && (
              <span className="h-2 w-2 animate-pulse rounded-full bg-red-600" />
            )}
            {lifecycleLabelBn(exam.lifecycle)}
          </span>
          {myStatus === "DONE" ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-green-200 bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-green-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              দেওয়া হয়েছে
            </span>
          ) : myStatus === "IN_PROGRESS" ? (
            <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
              চলমান
            </span>
          ) : (
            exam.category && (
              <span className="rounded-full bg-[#F5EBE6] px-2.5 py-0.5 text-xs font-medium text-[#7C2D1D]">
                {exam.category}
              </span>
            )
          )}
        </div>

        {exam.packageTitle && !hidePackage && (
          <div className="mt-2 inline-flex items-center gap-1 rounded-lg bg-[#F5EBE6]/80 px-2 py-0.5 text-[11px] font-bold text-[#7C2D1D]">
            <Package className="h-3 w-3" />
            প্যাকেজ: {exam.packageTitle}
          </div>
        )}

        <h3 className="mt-2.5 text-lg font-bold text-[#7C2D1D]">
          <Link href={`/exams/${exam.id}`} className="hover:underline">
            {exam.title}
          </Link>
        </h3>

        {exam.description && (
          <p className="mt-1.5 line-clamp-2 text-sm text-[#5C4D47]">
            {exam.description}
          </p>
        )}

        <dl className="mt-4 grid grid-cols-2 gap-2.5 text-xs text-[#5C4D47]">
          <div className="flex items-center gap-1.5">
            <Calendar className="h-4 w-4 shrink-0 text-[#9E3E28]" />
            <span className="truncate">
              {exam.exam_mode === "FREE_GUEST" || exam.exam_mode === "SELF_TEST"
                ? "যেকোনো সময় উন্মুক্ত"
                : formatDhakaDateTime(exam.live_start_at)}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="h-4 w-4 shrink-0 text-[#9E3E28]" />
            <span>{exam.duration_minutes} মিনিট</span>
          </div>
          <div className="flex items-center gap-1.5">
            <FileQuestion className="h-4 w-4 shrink-0 text-[#9E3E28]" />
            <span>
              {exam.questionCount}টি প্রশ্ন ({exam.totalMarks} নম্বর)
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className={`rounded px-1.5 py-0.5 font-semibold ${
                exam.negative_marking_enabled
                  ? "bg-red-50 text-red-700"
                  : "bg-green-50 text-green-700"
              }`}
            >
              {exam.negative_marking_enabled
                ? `নেগেটিভ -${exam.negative_mark_value}`
                : "নেগেটিভ মার্ক নেই"}
            </span>
          </div>
        </dl>
      </div>

      <div className="mt-5 flex items-center gap-2 border-t border-[#E6DDD4] pt-4">
        <Link
          href={`/exams/${exam.id}`}
          className="inline-flex flex-1 items-center justify-center rounded-xl bg-[#9E3E28] px-4 py-2.5 text-sm font-semibold text-[#FAF7F2] transition hover:bg-[#7C2D1D]"
        >
          {ctaLabel}
        </Link>
        {exam.exam_mode === "SCHEDULED_LIVE" && exam.resultReleased && (
          <Link
            href={`/exams/${exam.id}/leaderboard`}
            className="inline-flex items-center gap-1 rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3 py-2.5 text-sm font-semibold text-[#7C2D1D] hover:bg-[#F5EBE6]"
            title="মেরিট লিস্ট"
          >
            <Trophy className="h-4 w-4 text-[#9E3E28]" />
            <span className="hidden sm:inline">মেরিট</span>
          </Link>
        )}
      </div>
    </article>
  );
}
