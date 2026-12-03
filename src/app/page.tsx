import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  Clock,
  Megaphone,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import { getSessionUser } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import {
  canTakePractice,
  computeExamLifecycle,
  isResultReleased,
} from "@/lib/exam-lifecycle";
import { AppShell } from "@/components/layout/AppShell";
import { ExamCard, type PublicExamCardItem } from "@/components/exams/ExamCard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [{ user }, supabase] = await Promise.all([
    getSessionUser(),
    Promise.resolve(getSupabaseAdmin()),
  ]);

  const now = new Date();
  const [{ data: exams }, { data: notices }] = await Promise.all([
    supabase
      .from("exams")
      .select(
        "id, title, description, category, live_start_at, live_end_at, duration_minutes, marks_per_question, negative_marking_enabled, negative_mark_value, result_policy, result_release_at, status"
      )
      .eq("status", "PUBLISHED")
      .order("live_start_at", { ascending: false })
      .limit(12),
    supabase
      .from("notices")
      .select("id, title, body")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(1),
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
      questionCount: qCount,
      totalMarks: Number((qCount * exam.marks_per_question).toFixed(2)),
      lifecycle: computeExamLifecycle(exam, now),
      practiceAvailable: canTakePractice(exam, now),
      resultReleased: isResultReleased(exam, now),
    };
  });

  const liveOrUpcoming = enriched
    .filter((e) => e.lifecycle === "LIVE" || e.lifecycle === "UPCOMING")
    .slice(0, 6);
  const practiceExams = enriched
    .filter((e) => e.practiceAvailable)
    .slice(0, 3);
  const activeNotice = notices?.[0] ?? null;

  return (
    <AppShell user={user}>
      {/* Optional Notice Banner */}
      {activeNotice && (
        <div className="border-b border-amber-200 bg-amber-50/95 px-4 py-2.5 text-amber-950">
          <div className="mx-auto flex max-w-6xl items-center gap-2 text-xs sm:text-sm">
            <Megaphone className="h-4 w-4 shrink-0 text-amber-700" />
            <span className="font-bold">{activeNotice.title}:</span>
            <span className="truncate">{activeNotice.body}</span>
          </div>
        </div>
      )}

      {/* Hero Section with JU Shaheed Minar */}
      <section className="relative overflow-hidden border-b border-[#E6DDD4] bg-[#9E3E28] px-4 py-14 text-[#FAF7F2] sm:py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-30"
          style={{
            backgroundImage: "url('/images/ju-shaheed-minar.jpg')",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#7C2D1D]/85 via-[#9E3E28]/75 to-[#5C1F14]/90"
        />

        <div className="relative mx-auto max-w-4xl text-center">
          <p className="mb-3 inline-block rounded-full border border-[#FAF7F2]/30 bg-[#FAF7F2]/10 px-4 py-1 text-xs font-semibold text-[#FAF7F2] sm:text-sm">
            জাহাঙ্গীরনগর বিশ্ববিদ্যালয় ভর্তি প্রস্তুতি
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-[#FAF7F2] sm:text-5xl">
            JU A Unit Admission Preparation
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-[#F5EBE6] sm:text-lg">
            সময়-নিয়ন্ত্রিত লাইভ MCQ পরীক্ষা, অটো-সেভ, তাৎক্ষণিক ব্যাখ্যাসহ
            ফলাফল এবং অফিশিয়াল মেরিট লিস্ট।
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/exams"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#FAF7F2] px-6 py-3 text-sm font-bold text-[#7C2D1D] shadow-sm transition hover:bg-[#F5EBE6]"
            >
              এক্সামসমূহ দেখুন
              <ArrowRight className="h-4 w-4" />
            </Link>
            {user ? (
              <Link
                href={
                  user.role === "ADMIN" || user.role === "INSTRUCTOR"
                    ? "/admin"
                    : "/dashboard"
                }
                className="inline-flex min-h-[48px] items-center rounded-xl border border-[#FAF7F2]/50 bg-[#FAF7F2]/15 px-6 py-3 text-sm font-semibold text-[#FAF7F2] transition hover:bg-[#FAF7F2]/25"
              >
                {user.role === "ADMIN" || user.role === "INSTRUCTOR"
                  ? "অ্যাডমিন প্যানেলে যান"
                  : "আমার ড্যাশবোর্ড"}
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex min-h-[48px] items-center rounded-xl border border-[#FAF7F2]/50 bg-[#FAF7F2]/15 px-6 py-3 text-sm font-semibold text-[#FAF7F2] transition hover:bg-[#FAF7F2]/25"
              >
                লগইন / রেজিস্ট্রেশন
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Live & Upcoming Exams */}
      <section className="mx-auto max-w-6xl px-4 pt-12">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-[#7C2D1D]">
              লাইভ ও আসন্ন এক্সামসমূহ
            </h2>
            <p className="text-sm text-[#5C4D47]">
              নির্ধারিত সময়ে অংশগ্রহণ করুন এবং অফিশিয়াল মেরিট লিস্টে স্থান করে নিন।
            </p>
          </div>
          <Link
            href="/exams"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#9E3E28] hover:underline"
          >
            সব এক্সাম দেখুন
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {liveOrUpcoming.length > 0 ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {liveOrUpcoming.map((exam) => (
              <ExamCard key={exam.id} exam={exam} />
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9]/90 p-8 text-center">
            <p className="font-semibold text-[#7C2D1D]">
              এই মুহূর্তে কোনো লাইভ বা আসন্ন এক্সাম নির্ধারিত নেই।
            </p>
            <p className="mt-1 text-sm text-[#5C4D47]">
              {user?.role === "ADMIN" || user?.role === "INSTRUCTOR"
                ? "অ্যাডমিন প্যানেল থেকে নতুন এক্সাম তৈরি ও প্রকাশ করুন।"
                : "শীঘ্রই নতুন পরীক্ষা যুক্ত হবে অথবা নিচে প্র্যাকটিস এক্সামগুলো দেখুন।"}
            </p>
            <div className="mt-4 flex justify-center gap-3">
              <Link
                href="/exams"
                className="rounded-xl bg-[#9E3E28] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#7C2D1D]"
              >
                সব এক্সাম ব্রাউজ করুন
              </Link>
              {(user?.role === "ADMIN" || user?.role === "INSTRUCTOR") && (
                <Link
                  href="/admin/exams/new"
                  className="rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-5 py-2.5 text-sm font-semibold text-[#7C2D1D]"
                >
                  নতুন এক্সাম তৈরি করুন
                </Link>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Practice Exams */}
      {practiceExams.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-12">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-[#7C2D1D]">
                সাম্প্রতিক প্র্যাকটিস এক্সাম
              </h2>
              <p className="text-sm text-[#5C4D47]">
                লাইভ শেষ হওয়া পরীক্ষায় যতবার ইচ্ছা অনুশীলন করুন।
              </p>
            </div>
            <Link
              href="/exams?filter=practice"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#9E3E28] hover:underline"
            >
              আরও প্র্যাকটিস
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {practiceExams.map((exam) => (
              <ExamCard key={exam.id} exam={exam} />
            ))}
          </div>
        </section>
      )}

      {/* How to take an exam + core capabilities */}
      <section className="mx-auto max-w-6xl px-4 pt-14">
        <h2 className="text-2xl font-bold text-[#7C2D1D]">
          কীভাবে পরীক্ষা দেবেন
        </h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9]/95 p-5 shadow-sm">
            <div className="inline-flex rounded-xl bg-[#F5EBE6] p-2.5">
              <Clock className="h-6 w-6 text-[#9E3E28]" />
            </div>
            <h3 className="mt-3 text-base font-bold text-[#7C2D1D]">
              ১. অ্যাকাউন্ট ও সময়সূচি
            </h3>
            <p className="mt-1 text-sm text-[#5C4D47]">
              মোবাইল নম্বর দিয়ে রেজিস্ট্রেশন করুন এবং লাইভ সময়ে এক্সাম শুরু করুন।
            </p>
            <span className="mt-3 inline-block rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
              সার্ভার টাইমার
            </span>
          </div>

          <div className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9]/95 p-5 shadow-sm">
            <div className="inline-flex rounded-xl bg-[#F5EBE6] p-2.5">
              <ShieldCheck className="h-6 w-6 text-[#9E3E28]" />
            </div>
            <h3 className="mt-3 text-base font-bold text-[#7C2D1D]">
              ২. অটো-সেভ ও রিকভারি
            </h3>
            <p className="mt-1 text-sm text-[#5C4D47]">
              প্রতিটি উত্তর ডিভাইসে ও সার্ভারে সেভ থাকে—নেটওয়ার্ক গেলে হারায় না।
            </p>
            <span className="mt-3 inline-block rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-green-700">
              সব উত্তর সেভ হয়েছে
            </span>
          </div>

          <div className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9]/95 p-5 shadow-sm">
            <div className="inline-flex rounded-xl bg-[#F5EBE6] p-2.5">
              <BookOpenCheck className="h-6 w-6 text-[#9E3E28]" />
            </div>
            <h3 className="mt-3 text-base font-bold text-[#7C2D1D]">
              ৩. প্রশ্ন প্যালেট ও রিভিউ
            </h3>
            <p className="mt-1 text-sm text-[#5C4D47]">
              কঠিন প্রশ্ন "পরে দেখব" চিহ্নিত করুন এবং যেকোনো প্রশ্নে দ্রুত যান।
            </p>
            <span className="mt-3 inline-block rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
              পরে দেখব / রিভিউ
            </span>
          </div>

          <div className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9]/95 p-5 shadow-sm">
            <div className="inline-flex rounded-xl bg-[#F5EBE6] p-2.5">
              <Trophy className="h-6 w-6 text-[#9E3E28]" />
            </div>
            <h3 className="mt-3 text-base font-bold text-[#7C2D1D]">
              ৪. ফলাফল ও মেরিট লিস্ট
            </h3>
            <p className="mt-1 text-sm text-[#5C4D47]">
              সঠিক ব্যাখ্যা, স্কোর বিশ্লেষণ, মেরিট র‍্যাংক ও আনলিমিটেড প্র্যাকটিস।
            </p>
            <span className="mt-3 inline-block rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-800">
              প্র্যাকটিস মোড
            </span>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
