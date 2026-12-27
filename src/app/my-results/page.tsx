import Link from "next/link";
import { redirect } from "next/navigation";
import { Award } from "lucide-react";
import { getSessionUser } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import { formatDhakaDateTime, isResultReleased } from "@/lib/exam-lifecycle";
import { AppShell } from "@/components/layout/AppShell";

export const dynamic = "force-dynamic";

export default async function MyResultsPage() {
  const { user } = await getSessionUser();
  if (!user) {
    redirect("/login?next=/my-results");
  }

  const supabase = getSupabaseAdmin();
  const { data: attempts } = await supabase
    .from("exam_attempts")
    .select(
      "id, exam_id, attempt_type, status, started_at, submitted_at, final_score, total_marks, correct_count, wrong_count, skipped_count, exams!inner(title, exam_mode, status, live_end_at, result_policy, result_release_at)"
    )
    .eq("user_id", user.id)
    .neq("exams.status", "CANCELLED")
    .order("created_at", { ascending: false });

  const now = new Date();

  return (
    <AppShell user={user}>
      <div className="mx-auto max-w-5xl px-4 py-8">
        <div className="flex items-center gap-2.5">
          <Award className="h-7 w-7 text-[#9E3E28]" />
          <h1 className="text-2xl font-bold text-[#7C2D1D] sm:text-3xl">
            আমার রেজাল্ট
          </h1>
        </div>
        <p className="mt-1 text-sm text-[#5C4D47]">
          আপনার সকল অফিশিয়াল ও প্র্যাকটিস পরীক্ষার ইতিহাস
        </p>

        {attempts && attempts.length > 0 ? (
          <div className="mt-6 space-y-3">
            {attempts.map((a) => {
              const released =
                a.attempt_type === "PRACTICE" ||
                (a.exams ? isResultReleased(a.exams, now) : false);

              return (
                <div
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9]/95 p-5 shadow-sm"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          a.attempt_type === "OFFICIAL_LIVE"
                            ? "bg-[#F5EBE6] text-[#7C2D1D]"
                            : "bg-sky-50 text-sky-800"
                        }`}
                      >
                        {a.attempt_type === "OFFICIAL_LIVE"
                          ? "অফিশিয়াল"
                          : "প্র্যাকটিস"}
                      </span>
                      <span className="text-xs text-[#5C4D47]">
                        {formatDhakaDateTime(a.submitted_at ?? a.started_at)}
                      </span>
                    </div>
                    <h2 className="mt-1.5 text-lg font-bold text-[#7C2D1D]">
                      {a.exams?.title ?? "এক্সাম"}
                    </h2>
                    {released && a.status !== "IN_PROGRESS" && (
                      <p className="mt-1 text-xs text-[#5C4D47]">
                        সঠিক:{" "}
                        <strong className="text-green-700">
                          {a.correct_count ?? 0}
                        </strong>{" "}
                        • ভুল:{" "}
                        <strong className="text-red-700">
                          {a.wrong_count ?? 0}
                        </strong>{" "}
                        • বাকি: <strong>{a.skipped_count ?? 0}</strong>
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    {a.status === "IN_PROGRESS" ? (
                      <Link
                        href={`/exam/${a.exam_id}/attempt/${a.id}`}
                        className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white"
                      >
                        পরীক্ষা চালিয়ে যান
                      </Link>
                    ) : (
                      <>
                        <div className="text-right">
                          <p className="text-xs text-[#5C4D47]">স্কোর</p>
                          <p className="text-lg font-extrabold text-[#7C2D1D]">
                            {released
                              ? `${a.final_score ?? 0} / ${a.total_marks}`
                              : "অপেক্ষমাণ"}
                          </p>
                        </div>
                        <Link
                          href={`/results/${a.id}`}
                          className="rounded-xl bg-[#9E3E28] px-4 py-2.5 text-xs font-bold text-[#FAF7F2] hover:bg-[#7C2D1D]"
                        >
                          সমাধান ও রেজাল্ট
                        </Link>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9]/95 p-10 text-center">
            <p className="font-semibold text-[#7C2D1D]">
              এখনো কোনো রেজাল্ট নেই।
            </p>
            <Link
              href="/exams"
              className="mt-4 inline-block rounded-xl bg-[#9E3E28] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2]"
            >
              এক্সাম দিন
            </Link>
          </div>
        )}
      </div>
    </AppShell>
  );
}
