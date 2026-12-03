import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Award, BookOpen, IdCard, Package } from "lucide-react";
import { getSessionUser } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import {
  canTakePractice,
  computeExamLifecycle,
  formatDhakaDateTime,
  isResultReleased,
} from "@/lib/exam-lifecycle";
import { AppShell } from "@/components/layout/AppShell";
import { ExamCard, type PublicExamCardItem } from "@/components/exams/ExamCard";
import { WhatsAppPaymentCard } from "@/components/packages/WhatsAppPaymentCard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { user } = await getSessionUser();
  if (!user) {
    redirect("/login?next=/dashboard");
  }

  const supabase = getSupabaseAdmin();
  const now = new Date();

  const [
    { data: exams },
    { data: recentAttempts },
    { data: enrollments },
    { data: waSetting },
  ] = await Promise.all([
    supabase
      .from("exams")
      .select(
        "id, title, description, category, exam_mode, package_id, live_start_at, live_end_at, duration_minutes, marks_per_question, negative_marking_enabled, negative_mark_value, result_policy, result_release_at, status, exam_packages(id, title)"
      )
      .eq("status", "PUBLISHED")
      .order("live_start_at", { ascending: false })
      .limit(15),
    supabase
      .from("exam_attempts")
      .select(
        "id, exam_id, attempt_type, status, final_score, total_marks, submitted_at, exams(title, exam_mode, status, live_end_at, result_policy, result_release_at)"
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("package_enrollments")
      .select(
        "id, package_id, status, exam_packages(id, title, price_bdt)"
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("site_settings")
      .select("value")
      .eq("key", "whatsapp_number")
      .maybeSingle(),
  ]);

  const examIds = (exams ?? []).map((e) => e.id);
  const qCountMap = new Map<string, number>();
  if (examIds.length > 0) {
    const { data: qRows } = await supabase
      .from("questions")
      .select("exam_id")
      .in("exam_id", examIds);
    for (const r of qRows ?? []) {
      qCountMap.set(r.exam_id, (qCountMap.get(r.exam_id) ?? 0) + 1);
    }
  }

  const enriched: PublicExamCardItem[] = (exams ?? []).map((exam) => {
    const qCount = qCountMap.get(exam.id) ?? 0;
    return {
      ...exam,
      packageTitle: exam.exam_packages?.title ?? null,
      questionCount: qCount,
      totalMarks: Number((qCount * exam.marks_per_question).toFixed(2)),
      lifecycle: computeExamLifecycle(exam, now),
      practiceAvailable: canTakePractice(exam, now),
      resultReleased: isResultReleased(exam, now),
    };
  });

  const liveOrUpcoming = enriched.filter(
    (e) =>
      e.lifecycle === "LIVE" ||
      e.lifecycle === "UPCOMING" ||
      e.lifecycle === "SELF_TEST_OPEN"
  );
  const whatsappNumber = waSetting?.value ?? "";

  return (
    <AppShell user={user}>
      <div className="mx-auto max-w-6xl space-y-10 px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9]/95 p-6 shadow-sm">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-bold uppercase text-[#9E3E28]">
                স্বাগতম
              </p>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F5EBE6] px-2.5 py-0.5 font-mono text-xs font-bold text-[#7C2D1D]">
                <IdCard className="h-3.5 w-3.5" />
                ID: {user.studentCode}
              </span>
            </div>
            <h1 className="mt-1 text-2xl font-bold text-[#7C2D1D]">
              {user.name}
            </h1>
            <p className="mt-0.5 text-sm text-[#5C4D47]">
              JU A Unit ভর্তি প্রস্তুতি ড্যাশবোর্ড
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/packages"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DDD4] bg-[#F5EBE6] px-4 py-2.5 text-sm font-semibold text-[#7C2D1D]"
            >
              <Package className="h-4 w-4" />
              প্যাকেজসমূহ
            </Link>
            <Link
              href="/exams"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#9E3E28] px-4 py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#7C2D1D]"
            >
              <BookOpen className="h-4 w-4" />
              সব এক্সাম
            </Link>
            <Link
              href="/my-results"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-4 py-2.5 text-sm font-semibold text-[#7C2D1D]"
            >
              <Award className="h-4 w-4" />
              আমার রেজাল্ট
            </Link>
          </div>
        </div>

        {/* Enrollments & WhatsApp Payment */}
        <section>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-[#7C2D1D]">
              আমার প্যাকেজ এনরোলমেন্ট
            </h2>
            <Link
              href="/packages"
              className="text-xs font-semibold text-[#9E3E28] hover:underline"
            >
              নতুন প্যাকেজে এনরোল করুন →
            </Link>
          </div>

          {enrollments && enrollments.length > 0 ? (
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {enrollments.map((enr) => (
                <WhatsAppPaymentCard
                  key={enr.id}
                  studentCode={user.studentCode}
                  studentName={user.name}
                  phone={user.phone}
                  packageTitle={enr.exam_packages?.title ?? "প্যাকেজ"}
                  priceBdt={enr.exam_packages?.price_bdt ?? 0}
                  status={enr.status}
                  whatsappNumber={whatsappNumber}
                />
              ))}
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-5 text-sm">
              <p className="text-[#5C4D47]">
                আপনি এখনো কোনো এক্সাম প্যাকেজে এনরোল করেননি। আপনার স্টুডেন্ট ID:{" "}
                <strong className="font-mono text-[#7C2D1D]">
                  {user.studentCode}
                </strong>
              </p>
              <Link
                href="/packages"
                className="rounded-xl bg-[#9E3E28] px-4 py-2 text-xs font-bold text-[#FAF7F2]"
              >
                প্যাকেজ বেছে নিন
              </Link>
            </div>
          )}
        </section>

        <section>
          <h2 className="text-xl font-bold text-[#7C2D1D]">
            লাইভ, আসন্ন ও সেল্ফ টেস্ট
          </h2>
          {liveOrUpcoming.length > 0 ? (
            <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {liveOrUpcoming.map((exam) => (
                <ExamCard key={exam.id} exam={exam} />
              ))}
            </div>
          ) : (
            <div className="mt-4 rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-6 text-sm text-[#5C4D47]">
              বর্তমানে কোনো লাইভ বা সেল্ফ টেস্ট পরীক্ষা প্রকাশিত নেই।
            </div>
          )}
        </section>

        <section>
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-[#7C2D1D]">
              সাম্প্রতিক রেজাল্ট
            </h2>
            <Link
              href="/my-results"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#9E3E28] hover:underline"
            >
              সম্পূর্ণ ইতিহাস <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {recentAttempts && recentAttempts.length > 0 ? (
            <div className="mt-4 space-y-3">
              {recentAttempts.map((a) => {
                const released =
                  a.attempt_type === "PRACTICE" ||
                  (a.exams ? isResultReleased(a.exams, now) : false);
                return (
                  <div
                    key={a.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-4 shadow-sm"
                  >
                    <div>
                      <p className="font-bold text-[#7C2D1D]">
                        {a.exams?.title ?? "এক্সাম"}
                      </p>
                      <p className="mt-0.5 text-xs text-[#5C4D47]">
                        {a.attempt_type === "OFFICIAL_LIVE"
                          ? "অফিশিয়াল লাইভ"
                          : "প্র্যাকটিস / সেল্ফ টেস্ট"}{" "}
                        • {formatDhakaDateTime(a.submitted_at)}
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
                          <span className="text-sm font-bold text-[#1F1715]">
                            {released
                              ? `${a.final_score ?? 0} / ${a.total_marks}`
                              : "অপেক্ষমাণ"}
                          </span>
                          <Link
                            href={`/results/${a.id}`}
                            className="rounded-xl bg-[#9E3E28] px-3.5 py-2 text-xs font-semibold text-[#FAF7F2]"
                          >
                            বিস্তারিত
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
              আপনি এখনো কোনো পরীক্ষায় অংশগ্রহণ করেননি।
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
