import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Award, BadgeCheck, BookOpen, CheckCircle2, Package } from "lucide-react";
import { getSessionUser } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import {
  canTakePractice,
  computeExamLifecycle,
  formatDhakaDateTime,
  isResultReleased,
} from "@/lib/exam-lifecycle";
import { AppShell } from "@/components/layout/AppShell";
import { ExamCard, type MyExamStatus, type PublicExamCardItem } from "@/components/exams/ExamCard";
import { compareExamTitles } from "@/lib/exams/grouping";
import { isStaffRole } from "@/lib/exams/access";

export const dynamic = "force-dynamic";

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const toBn = (n: number) => String(n).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);

/** One enrolled course: only this package's exams and the student's own results in it. */
export default async function CoursePage({
  params,
}: {
  params: Promise<{ packageId: string }>;
}) {
  const [{ packageId }, { user }] = await Promise.all([params, getSessionUser()]);
  if (!user) {
    redirect(`/login?next=/courses/${packageId}`);
  }
  if (!/^[0-9a-f-]{36}$/i.test(packageId)) {
    notFound();
  }

  const supabase = getSupabaseAdmin();
  const [{ data: pkg }, { data: enrollment }] = await Promise.all([
    supabase
      .from("exam_packages")
      .select("id, title, subjects")
      .eq("id", packageId)
      .maybeSingle(),
    supabase
      .from("package_enrollments")
      .select("status")
      .eq("user_id", user.id)
      .eq("package_id", packageId)
      .maybeSingle(),
  ]);

  if (!pkg) {
    notFound();
  }
  // Only students approved in this package (and staff) can open its course page.
  if (!isStaffRole(user.role) && enrollment?.status !== "APPROVED") {
    redirect("/dashboard");
  }

  const now = new Date();
  // questions(count) is counted in the database; fetching question rows instead is capped at 1000 rows.
  const [{ data: exams }, { data: attempts }] = await Promise.all([
    supabase
      .from("exams")
      .select(
        "id, title, description, category, exam_mode, package_id, live_start_at, live_end_at, duration_minutes, marks_per_question, negative_marking_enabled, negative_mark_value, result_policy, result_release_at, status, questions(count)"
      )
      .eq("package_id", packageId)
      .eq("status", "PUBLISHED"),
    supabase
      .from("exam_attempts")
      .select(
        "id, exam_id, attempt_type, status, started_at, submitted_at, expires_at, final_score, total_marks, exams!inner(title, exam_mode, status, package_id, live_end_at, result_policy, result_release_at)"
      )
      .eq("user_id", user.id)
      .eq("exams.package_id", packageId)
      .eq("exams.status", "PUBLISHED")
      .order("created_at", { ascending: false }),
  ]);

  const courseExams: PublicExamCardItem[] = (exams ?? [])
    .map(({ questions, ...exam }) => {
      const qCount = questions[0]?.count ?? 0;
      return {
        ...exam,
        packageTitle: pkg.title,
        questionCount: qCount,
        totalMarks: Number((qCount * exam.marks_per_question).toFixed(3)),
        lifecycle: computeExamLifecycle(exam, now),
        practiceAvailable: canTakePractice(exam, now),
        resultReleased: isResultReleased(exam, now),
      };
    })
    .sort(compareExamTitles);

  const myStatus = new Map<string, MyExamStatus>();
  for (const a of attempts ?? []) {
    if (a.status === "IN_PROGRESS") {
      if (new Date(a.expires_at).getTime() > now.getTime() && !myStatus.has(a.exam_id)) {
        myStatus.set(a.exam_id, "IN_PROGRESS");
      }
    } else if (a.status !== "VOIDED") {
      myStatus.set(a.exam_id, "DONE");
    }
  }
  const doneCount = courseExams.filter((e) => myStatus.get(e.id) === "DONE").length;
  const results = (attempts ?? []).filter((a) => a.status !== "VOIDED");

  return (
    <AppShell user={user}>
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#7C2D1D] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          আমার কোর্সসমূহ
        </Link>

        <header className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9]/95 p-6 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-green-200 bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-green-700">
              <BadgeCheck className="h-3.5 w-3.5" />
              {isStaffRole(user.role) && enrollment?.status !== "APPROVED" ? "স্টাফ প্রিভিউ" : "এনরোলড"}
            </span>
            {pkg.subjects && (
              <span className="rounded-full bg-[#F5EBE6] px-2.5 py-0.5 text-xs font-medium text-[#7C2D1D]">
                {pkg.subjects}
              </span>
            )}
          </div>
          <h1 className="mt-2 flex items-center gap-2 text-2xl font-bold text-[#7C2D1D] sm:text-3xl">
            <Package className="h-7 w-7 shrink-0 text-[#9E3E28]" />
            {pkg.title}
          </h1>
          <dl className="mt-5 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] p-3">
              <dt className="text-xs text-[#5C4D47]">মোট এক্সাম</dt>
              <dd className="mt-0.5 text-xl font-extrabold text-[#7C2D1D]">{toBn(courseExams.length)}</dd>
            </div>
            <div className="rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] p-3">
              <dt className="text-xs text-[#5C4D47]">দেওয়া হয়েছে</dt>
              <dd className="mt-0.5 text-xl font-extrabold text-green-700">{toBn(doneCount)}</dd>
            </div>
            <div className="rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] p-3">
              <dt className="text-xs text-[#5C4D47]">বাকি</dt>
              <dd className="mt-0.5 text-xl font-extrabold text-[#9E3E28]">
                {toBn(Math.max(courseExams.length - doneCount, 0))}
              </dd>
            </div>
          </dl>
        </header>

        <section>
          <h2 className="flex items-center gap-2 text-xl font-bold text-[#7C2D1D]">
            <BookOpen className="h-5 w-5 text-[#9E3E28]" />
            এই কোর্সের এক্সামসমূহ
          </h2>
          {courseExams.length > 0 ? (
            <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {courseExams.map((exam) => (
                <ExamCard key={exam.id} exam={exam} myStatus={myStatus.get(exam.id)} hidePackage />
              ))}
            </div>
          ) : (
            <div className="mt-4 rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-6 text-sm text-[#5C4D47]">
              এই কোর্সে এখনো কোনো এক্সাম প্রকাশিত হয়নি।
            </div>
          )}
        </section>

        <section>
          <h2 className="flex items-center gap-2 text-xl font-bold text-[#7C2D1D]">
            <Award className="h-5 w-5 text-[#9E3E28]" />
            এই কোর্সে আমার রেজাল্ট
          </h2>
          {results.length > 0 ? (
            <div className="mt-4 space-y-3">
              {results.map((a) => {
                const released =
                  a.attempt_type === "PRACTICE" || (a.exams ? isResultReleased(a.exams, now) : false);
                return (
                  <div
                    key={a.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-4 shadow-sm"
                  >
                    <div>
                      <p className="font-bold text-[#7C2D1D]">{a.exams?.title ?? "এক্সাম"}</p>
                      <p className="mt-0.5 text-xs text-[#5C4D47]">
                        {a.attempt_type === "OFFICIAL_LIVE" ? "অফিশিয়াল লাইভ" : "রি-এক্সাম / সেল্ফ টেস্ট"} •{" "}
                        {formatDhakaDateTime(a.submitted_at ?? a.started_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      {a.status === "IN_PROGRESS" ? (
                        <Link
                          href={`/exam/${a.exam_id}/attempt/${a.id}`}
                          className="rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold text-white"
                        >
                          চালিয়ে যান
                        </Link>
                      ) : (
                        <>
                          <span className="inline-flex items-center gap-1 text-sm font-bold text-[#1F1715]">
                            <CheckCircle2 className="h-4 w-4 text-green-700" />
                            {released ? `${a.final_score ?? 0} / ${a.total_marks}` : "অপেক্ষমাণ"}
                          </span>
                          <Link
                            href={`/results/${a.id}`}
                            className="rounded-xl bg-[#9E3E28] px-3.5 py-2 text-xs font-semibold text-[#FAF7F2]"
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
            <div className="mt-4 rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-6 text-sm text-[#5C4D47]">
              এই কোর্সে আপনি এখনো কোনো পরীক্ষা দেননি।
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
