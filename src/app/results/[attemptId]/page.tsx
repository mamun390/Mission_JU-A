import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  MinusCircle,
  Trophy,
  XCircle,
} from "lucide-react";
import { getSessionUser } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import { formatDhakaDateTime, isResultReleased } from "@/lib/exam-lifecycle";
import { AppShell } from "@/components/layout/AppShell";
import { MathText } from "@/components/MathText";

export const dynamic = "force-dynamic";

const BN_LABEL: Record<string, string> = {
  A: "ক",
  B: "খ",
  C: "গ",
  D: "ঘ",
};

export default async function ResultDetailPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const [{ attemptId }, { user }] = await Promise.all([
    params,
    getSessionUser(),
  ]);
  if (!user) {
    redirect(`/login?next=/results/${attemptId}`);
  }

  const supabase = getSupabaseAdmin();
  const { data: attempt } = await supabase
    .from("exam_attempts")
    .select(
      "id, exam_id, user_id, attempt_type, status, submitted_at, correct_count, wrong_count, skipped_count, final_score, total_marks, exams(*)"
    )
    .eq("id", attemptId)
    .maybeSingle();

  if (!attempt || !attempt.exams) {
    notFound();
  }

  if (
    attempt.user_id !== user.id &&
    user.role !== "ADMIN" &&
    user.role !== "INSTRUCTOR"
  ) {
    notFound();
  }

  // Students do not see cancelled exams; staff still can.
  if (
    attempt.exams.status === "CANCELLED" &&
    user.role !== "ADMIN" &&
    user.role !== "INSTRUCTOR"
  ) {
    notFound();
  }

  if (attempt.status === "IN_PROGRESS") {
    redirect(`/exam/${attempt.exam_id}/attempt/${attempt.id}`);
  }

  const exam = attempt.exams;
  const released =
    attempt.attempt_type === "PRACTICE"
      ? true
      : isResultReleased(exam, new Date());

  let rank: number | null = null;
  let totalParticipants: number | null = null;

  if (
    released &&
    attempt.attempt_type === "OFFICIAL_LIVE" &&
    (attempt.status === "SUBMITTED" || attempt.status === "AUTO_SUBMITTED")
  ) {
    const { data: ranked } = await supabase
      .from("exam_attempts")
      .select("id")
      .eq("exam_id", attempt.exam_id)
      .eq("attempt_type", "OFFICIAL_LIVE")
      .in("status", ["SUBMITTED", "AUTO_SUBMITTED"])
      .order("final_score", { ascending: false })
      .order("submitted_at", { ascending: true })
      .order("id", { ascending: true });

    if (ranked) {
      totalParticipants = ranked.length;
      const idx = ranked.findIndex((r) => r.id === attempt.id);
      rank = idx >= 0 ? idx + 1 : null;
    }
  }

  const [{ data: snapshots }, { data: answers }] = released
    ? await Promise.all([
        supabase
          .from("attempt_question_snapshots")
          .select(
            "question_id, display_order, question_text_snapshot, options_snapshot, correct_option_snapshot, explanation_snapshot, tag_snapshot"
          )
          .eq("attempt_id", attempt.id)
          .order("display_order", { ascending: true }),
        supabase
          .from("attempt_answers")
          .select("question_id, selected_option, is_correct, awarded_marks")
          .eq("attempt_id", attempt.id),
      ])
    : [{ data: [] }, { data: [] }];

  const ansMap = new Map((answers ?? []).map((a) => [a.question_id, a]));

  return (
    <AppShell user={user}>
      <div className="mx-auto max-w-4xl px-4 py-8">
        <Link
          href="/my-results"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#7C2D1D] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          আমার রেজাল্টে ফিরে যান
        </Link>

        <div className="mt-4 rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9]/95 p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                attempt.attempt_type === "OFFICIAL_LIVE"
                  ? "bg-[#F5EBE6] text-[#7C2D1D]"
                  : "bg-sky-50 text-sky-800"
              }`}
            >
              {attempt.attempt_type === "OFFICIAL_LIVE"
                ? "অফিশিয়াল লাইভ রেজাল্ট"
                : "প্র্যাকটিস রেজাল্ট — মেরিট লিস্টে গণনা হয়নি"}
            </span>
            <span className="text-xs text-[#5C4D47]">
              সাবমিট: {formatDhakaDateTime(attempt.submitted_at)}
            </span>
          </div>

          <h1 className="mt-3 text-2xl font-bold text-[#7C2D1D]">
            {exam.title}
          </h1>

          {!released ? (
            <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
              <Clock className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-bold">আপনার পরীক্ষা সফলভাবে জমা হয়েছে।</p>
                <p className="mt-1">
                  রেজাল্ট এবং সমাধান প্রকাশিত হবে:{" "}
                  <strong>
                    {formatDhakaDateTime(
                      exam.result_release_at ?? exam.live_end_at
                    )}
                  </strong>
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div className="rounded-xl border border-[#E6DDD4] bg-[#F5EBE6]/70 p-4">
                  <p className="text-xs font-medium text-[#5C4D47]">প্রাপ্ত নম্বর</p>
                  <p className="mt-1 text-2xl font-extrabold text-[#7C2D1D]">
                    {attempt.final_score ?? 0}{" "}
                    <span className="text-sm font-semibold">
                      / {attempt.total_marks}
                    </span>
                  </p>
                </div>

                <div className="rounded-xl border border-green-200 bg-green-50 p-4">
                  <p className="text-xs font-medium text-green-800">সঠিক উত্তর</p>
                  <p className="mt-1 text-2xl font-extrabold text-green-700">
                    {attempt.correct_count ?? 0}
                  </p>
                </div>

                <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                  <p className="text-xs font-medium text-red-800">ভুল উত্তর</p>
                  <p className="mt-1 text-2xl font-extrabold text-red-700">
                    {attempt.wrong_count ?? 0}
                  </p>
                </div>

                <div className="rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] p-4">
                  <p className="text-xs font-medium text-[#5C4D47]">বাকি</p>
                  <p className="mt-1 text-2xl font-extrabold text-[#5C4D47]">
                    {attempt.skipped_count ?? 0}
                  </p>
                </div>

                <div className="rounded-xl border border-sky-200 bg-sky-50 p-4">
                  <p className="text-xs font-medium text-sky-800">মেরিট পজিশন</p>
                  <p className="mt-1 text-2xl font-extrabold text-sky-900">
                    {rank ? `#${rank}` : "—"}
                  </p>
                  {totalParticipants !== null && (
                    <p className="text-[11px] text-sky-700">
                      মোট {totalParticipants} জন
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                {attempt.attempt_type === "OFFICIAL_LIVE" && (
                  <Link
                    href={`/exams/${exam.id}/leaderboard`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#9E3E28] px-4 py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#7C2D1D]"
                  >
                    <Trophy className="h-4 w-4" />
                    পূর্ণাঙ্গ মেরিট লিস্ট দেখুন
                  </Link>
                )}
                <Link
                  href={`/exams/${exam.id}`}
                  className="rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-4 py-2.5 text-sm font-semibold text-[#7C2D1D]"
                >
                  এক্সাম পেজে যান
                </Link>
              </div>
            </>
          )}
        </div>

        {/* Solution Review */}
        {released && (snapshots ?? []).length > 0 && (
          <section className="mt-8 space-y-4">
            <h2 className="text-xl font-bold text-[#7C2D1D]">
              উত্তরপত্র ও ব্যাখ্যা পর্যালোচনা
            </h2>

            {(snapshots ?? []).map((q) => {
              const ans = ansMap.get(q.question_id);
              const selected = ans?.selected_option ?? null;
              const options = q.options_snapshot as Array<{
                key: string;
                text: string;
              }>;

              return (
                <div
                  key={q.question_id}
                  className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9]/95 p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-sm font-bold text-[#7C2D1D]">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#F5EBE6] text-xs">
                        {q.display_order}
                      </span>
                      প্রশ্ন #{q.display_order}
                    </span>

                    {ans?.is_correct === true ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-bold text-green-700">
                        <CheckCircle2 className="h-3.5 w-3.5" /> সঠিক (+
                        {ans.awarded_marks})
                      </span>
                    ) : ans?.is_correct === false ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-bold text-red-700">
                        <XCircle className="h-3.5 w-3.5" /> ভুল (
                        {ans.awarded_marks})
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                        <MinusCircle className="h-3.5 w-3.5" /> উত্তর দেওয়া হয়নি
                      </span>
                    )}
                  </div>

                  <p className="mt-3 whitespace-pre-line font-medium text-[#1F1715]">
                    <MathText text={q.question_text_snapshot} />
                  </p>

                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {options.map((opt) => {
                      const isCorrectOpt = opt.key === q.correct_option_snapshot;
                      const isUserSelected = opt.key === selected;

                      let cls = "border-[#E6DDD4] bg-[#FAF7F2]/60 text-[#1F1715]";
                      if (isCorrectOpt) {
                        cls =
                          "border-green-400 bg-green-50 font-semibold text-green-900";
                      } else if (isUserSelected && !isCorrectOpt) {
                        cls =
                          "border-red-400 bg-red-50 font-semibold text-red-900";
                      }

                      return (
                        <div
                          key={opt.key}
                          className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm ${cls}`}
                        >
                          <span className="font-bold">
                            {BN_LABEL[opt.key] ?? opt.key}.
                          </span>
                          <span className="flex-1"><MathText text={opt.text} /></span>
                          {isCorrectOpt && (
                            <span className="text-[11px] font-bold text-green-700">
                              সঠিক
                            </span>
                          )}
                          {isUserSelected && !isCorrectOpt && (
                            <span className="text-[11px] font-bold text-red-700">
                              আপনার উত্তর
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {q.explanation_snapshot && (
                    <div className="mt-3 rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-xs leading-relaxed text-sky-950 sm:text-sm">
                      <strong>ব্যাখ্যা:</strong> <MathText text={q.explanation_snapshot} />
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        )}
      </div>
    </AppShell>
  );
}
