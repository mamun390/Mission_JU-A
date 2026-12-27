import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Medal, Trophy } from "lucide-react";
import { getSessionUser } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import { formatDhakaDateTime, isResultReleased } from "@/lib/exam-lifecycle";
import { formatDisplayName } from "@/lib/validation/phone";
import { AppShell } from "@/components/layout/AppShell";

export const dynamic = "force-dynamic";

export default async function LeaderboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ examId: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const [{ examId }, sp, { user }] = await Promise.all([
    params,
    searchParams,
    getSessionUser(),
  ]);

  const page = Math.max(1, Number(sp.page || "1"));
  const pageSize = 50;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const supabase = getSupabaseAdmin();
  const { data: exam } = await supabase
    .from("exams")
    .select("id, title, status, exam_mode, live_end_at, result_policy, result_release_at")
    .eq("id", examId)
    .maybeSingle();

  if (!exam || exam.status !== "PUBLISHED") {
    notFound();
  }

  const released = isResultReleased(exam, new Date());

  const { data: rows, count } = released
    ? await supabase
        .from("exam_attempts")
        .select(
          "id, final_score, total_marks, correct_count, wrong_count, submitted_at, users(name)",
          { count: "exact" }
        )
        .eq("exam_id", examId)
        .eq("attempt_type", "OFFICIAL_LIVE")
        .in("status", ["SUBMITTED", "AUTO_SUBMITTED"])
        .order("final_score", { ascending: false })
        .order("submitted_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to)
    : { data: [], count: 0 };

  const totalCount = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const entries = (rows ?? []).map((r, i) => ({
    rank: from + i + 1,
    id: r.id,
    name: formatDisplayName(r.users?.name ?? "শিক্ষার্থী"),
    score: r.final_score ?? 0,
    totalMarks: r.total_marks,
    correct: r.correct_count ?? 0,
    wrong: r.wrong_count ?? 0,
    submittedAt: r.submitted_at,
  }));

  return (
    <AppShell user={user}>
      <div className="mx-auto max-w-4xl px-4 py-8">
        <Link
          href={`/exams/${examId}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#7C2D1D] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          এক্সামে ফিরে যান
        </Link>

        <div className="mt-4 rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9]/95 p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#9E3E28]">
                <Trophy className="h-4 w-4" />
                অফিশিয়াল মেরিট লিস্ট
              </div>
              <h1 className="mt-1 text-2xl font-bold text-[#7C2D1D]">
                {exam.title}
              </h1>
            </div>
            {released && (
              <span className="rounded-full bg-[#F5EBE6] px-3 py-1 text-xs font-bold text-[#7C2D1D]">
                মোট পরীক্ষার্থী: {totalCount} জন
              </span>
            )}
          </div>

          {!released ? (
            <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
              রেজাল্ট এখনো প্রকাশিত হয়নি। প্রকাশের সময়:{" "}
              <strong>
                {formatDhakaDateTime(exam.result_release_at ?? exam.live_end_at)}
              </strong>
            </div>
          ) : entries.length === 0 ? (
            <div className="mt-6 rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] p-8 text-center text-sm text-[#5C4D47]">
              এই পরীক্ষায় এখনো কোনো অফিশিয়াল সাবমিশন জমা হয়নি।
            </div>
          ) : (
            <>
              {page === 1 && entries.length >= 1 && (
                <div className="mt-6 grid gap-3 sm:grid-cols-3">
                  {entries.slice(0, 3).map((top) => (
                    <div
                      key={top.id}
                      className="rounded-xl border border-[#E6DDD4] bg-[#F5EBE6]/70 p-4 text-center"
                    >
                      <Medal className="mx-auto h-6 w-6 text-[#9E3E28]" />
                      <p className="mt-1 text-xs font-bold text-[#9E3E28]">
                        র‍্যাংক #{top.rank}
                      </p>
                      <p className="mt-0.5 truncate text-base font-bold text-[#7C2D1D]">
                        {top.name}
                      </p>
                      <p className="mt-1 text-lg font-extrabold text-[#1F1715]">
                        {top.score} / {top.totalMarks}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-6 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E6DDD4] text-xs font-bold text-[#5C4D47]">
                      <th className="py-3 pr-3">র‍্যাংক</th>
                      <th className="py-3 pr-3">নাম</th>
                      <th className="py-3 pr-3">স্কোর</th>
                      <th className="py-3 pr-3">সঠিক / ভুল</th>
                      <th className="py-3">সাবমিটের সময়</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6DDD4]">
                    {entries.map((row) => (
                      <tr key={row.id} className="hover:bg-[#FAF7F2]/60">
                        <td className="py-3 pr-3 font-bold text-[#9E3E28]">
                          #{row.rank}
                        </td>
                        <td className="py-3 pr-3 font-semibold text-[#1F1715]">
                          {row.name}
                        </td>
                        <td className="py-3 pr-3 font-bold text-[#7C2D1D]">
                          {row.score} / {row.totalMarks}
                        </td>
                        <td className="py-3 pr-3 text-xs">
                          <span className="font-semibold text-green-700">
                            {row.correct}
                          </span>{" "}
                          /{" "}
                          <span className="font-semibold text-red-700">
                            {row.wrong}
                          </span>
                        </td>
                        <td className="py-3 text-xs text-[#5C4D47]">
                          {formatDhakaDateTime(row.submittedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <div className="mt-6 flex items-center justify-between">
                  <Link
                    href={`/exams/${examId}/leaderboard?page=${Math.max(1, page - 1)}`}
                    className={`rounded-xl border border-[#E6DDD4] px-4 py-2 text-xs font-semibold ${
                      page <= 1 ? "pointer-events-none opacity-40" : "hover:bg-[#F5EBE6]"
                    }`}
                  >
                    পূর্ববর্তী
                  </Link>
                  <span className="text-xs text-[#5C4D47]">
                    পৃষ্ঠা {page} / {totalPages}
                  </span>
                  <Link
                    href={`/exams/${examId}/leaderboard?page=${Math.min(totalPages, page + 1)}`}
                    className={`rounded-xl border border-[#E6DDD4] px-4 py-2 text-xs font-semibold ${
                      page >= totalPages
                        ? "pointer-events-none opacity-40"
                        : "hover:bg-[#F5EBE6]"
                    }`}
                  >
                    পরবর্তী
                  </Link>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
}
