import Link from "next/link";
import { Sparkles } from "lucide-react";
import { getSessionUser } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import {
  canTakePractice,
  computeExamLifecycle,
  isResultReleased,
} from "@/lib/exam-lifecycle";
import { AppShell } from "@/components/layout/AppShell";
import type { PublicExamCardItem } from "@/components/exams/ExamCard";
import { ExamPackageSections } from "@/components/exams/ExamPackageSections";
import { groupExamsByPackage } from "@/lib/exams/grouping";
import {
  buildPackageAccess,
  canAccessPackage,
  examVisibleToViewer,
  isStaffRole,
} from "@/lib/exams/access";

export const dynamic = "force-dynamic";

export default async function ExamsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string; pkg?: string }>;
}) {
  const [{ user }, params] = await Promise.all([getSessionUser(), searchParams]);
  const filter = (params.filter || "all").toLowerCase();
  const selectedPkg = params.pkg || null;

  const supabase = getSupabaseAdmin();
  const now = new Date();
  // questions(count) is counted in the database; fetching question rows instead is capped at 1000 rows.
  const [{ data: exams }, { data: packages }, { data: enrollments }] = await Promise.all([
    supabase
      .from("exams")
      .select(
        "id, title, description, category, exam_mode, package_id, live_start_at, live_end_at, duration_minutes, marks_per_question, negative_marking_enabled, negative_mark_value, result_policy, result_release_at, status, exam_packages(id, title), questions(count)"
      )
      .eq("status", "PUBLISHED")
      .order("live_start_at", { ascending: false }),
    supabase
      .from("exam_packages")
      .select("id, title")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false }),
    user
      ? supabase
          .from("package_enrollments")
          .select("package_id, exam_packages(includes_all_packages)")
          .eq("user_id", user.id)
          .eq("status", "APPROVED")
      : Promise.resolve({ data: [] }),
  ]);
  // A signed-in student sees only the packages they can access (directly or through
  // the Combine package) and free exams.
  const access = buildPackageAccess(enrollments ?? []);
  const enrolledPackageIds = new Set(
    (packages ?? []).map((p) => p.id).filter((id) => canAccessPackage(access, id))
  );
  const isStudent = Boolean(user) && !isStaffRole(user?.role);

  const allItems: PublicExamCardItem[] = (exams ?? [])
    .filter((exam) => examVisibleToViewer(exam, user, access))
    .map(({ questions, ...exam }) => {
      const qCount = questions[0]?.count ?? 0;
      return {
        ...exam,
        packageTitle: exam.exam_packages?.title ?? null,
        questionCount: qCount,
        totalMarks: Number((qCount * exam.marks_per_question).toFixed(3)),
        lifecycle: computeExamLifecycle(exam, now),
        practiceAvailable: canTakePractice(exam, now),
        resultReleased: isResultReleased(exam, now),
      };
    });

  const filtered = allItems.filter((item) => {
    if (filter === "free") return item.exam_mode === "FREE_GUEST";
    if (filter === "self") return item.exam_mode === "SELF_TEST";
    if (filter === "live") return item.lifecycle === "LIVE";
    if (filter === "upcoming") return item.lifecycle === "UPCOMING";
    if (filter === "practice")
      return (
        item.practiceAvailable ||
        item.lifecycle === "RESULT_PENDING" ||
        item.lifecycle === "RESULT_PUBLISHED"
      );
    return true;
  });

  // One section per package; within a package, Model-01 comes first.
  const groups = groupExamsByPackage(filtered, packages ?? [], enrolledPackageIds);
  const visibleGroups = selectedPkg ? groups.filter((g) => g.key === selectedPkg) : groups;
  const pkgHref = (key: string | null) => {
    const q = new URLSearchParams();
    if (filter !== "all") q.set("filter", filter);
    if (key) q.set("pkg", key);
    const s = q.toString();
    return s ? `/exams?${s}` : "/exams";
  };
  const pkgChips = [
    { key: null as string | null, label: "সব প্যাকেজ", count: filtered.length },
    ...groups.map((g) => ({ key: g.key as string | null, label: g.title, count: g.exams.length })),
  ];

  const tabs = [
    { key: "all", label: "সব এক্সাম", href: "/exams" },
    { key: "free", label: "ফ্রি এক্সাম", href: "/exams?filter=free" },
    { key: "live", label: "লাইভ", href: "/exams?filter=live" },
    { key: "upcoming", label: "আসন্ন", href: "/exams?filter=upcoming" },
    { key: "self", label: "সেল্ফ টেস্ট", href: "/exams?filter=self" },
    { key: "practice", label: "প্র্যাকটিস / শেষ", href: "/exams?filter=practice" },
  ];

  return (
    <AppShell user={user}>
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex flex-col justify-between gap-4 border-b border-[#E6DDD4] pb-5 sm:flex-row sm:items-end">
          <div className="flex items-center gap-3.5">
            <img
              src="/images/site-logo.png"
              alt="Mission JU-A Unit"
              className="h-14 w-14 shrink-0 object-contain sm:h-16 sm:w-16"
            />
            <div>
              <h1 className="text-2xl font-bold text-[#7C2D1D] sm:text-3xl">
                এক্সামসমূহ
              </h1>
              <p className="mt-1 text-sm text-[#5C4D47]">
                ফ্রি ডেমো টেস্ট, সিডিউলড লাইভ এক্সাম এবং সেল্ফ টেস্ট
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {tabs.map((tab) => {
              const active = filter === tab.key;
              return (
                <Link
                  key={tab.key}
                  href={tab.href}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                    active
                      ? "border-[#9E3E28] bg-[#9E3E28] text-[#FAF7F2]"
                      : "border-[#E6DDD4] bg-[#FFFDF9] text-[#5C4D47] hover:bg-[#F5EBE6] hover:text-[#7C2D1D]"
                  }`}
                >
                  {tab.label}
                </Link>
              );
            })}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6DDD4] bg-[#F5EBE6]/80 px-5 py-3.5">
          <p className="flex items-center gap-2 text-xs font-semibold text-[#7C2D1D] sm:text-sm">
            <Sparkles className="h-4 w-4 shrink-0 text-[#9E3E28]" />
            {isStudent
              ? "এখানে শুধু আপনার এনরোল করা কোর্সের এক্সাম আর ফ্রি এক্সাম দেখানো হচ্ছে। নতুন কোর্সে এনরোল করতে প্যাকেজসমূহ দেখুন।"
              : "সব প্যাকেজ এক্সামে অংশ নিতে আপনার পছন্দের প্যাকেজে এনরোল করুন।"}
          </p>
          <Link
            href="/packages"
            className="rounded-xl bg-[#9E3E28] px-4 py-2 text-xs font-bold text-[#FAF7F2] hover:bg-[#7C2D1D]"
          >
            প্যাকেজসমূহ দেখুন
          </Link>
        </div>

        {groups.length > 1 && (
          <nav aria-label="প্যাকেজ অনুযায়ী এক্সাম" className="mt-5 flex flex-wrap gap-2">
            {pkgChips.map((chip) => {
              const active = selectedPkg === chip.key;
              return (
                <Link
                  key={chip.key ?? "all"}
                  href={pkgHref(chip.key)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "border-[#7C2D1D] bg-[#7C2D1D] text-[#FAF7F2]"
                      : "border-[#E6DDD4] bg-[#FFFDF9] text-[#5C4D47] hover:bg-[#F5EBE6] hover:text-[#7C2D1D]"
                  }`}
                >
                  {chip.label} ({chip.count})
                </Link>
              );
            })}
          </nav>
        )}

        {visibleGroups.length > 0 ? (
          <div className="mt-6">
            <ExamPackageSections groups={visibleGroups} />
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9]/95 p-10 text-center">
            <p className="text-base font-semibold text-[#7C2D1D]">
              এই ফিল্টারে কোনো এক্সাম পাওয়া যায়নি।
            </p>
            <Link
              href="/exams"
              className="mt-4 inline-block rounded-xl bg-[#9E3E28] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2]"
            >
              সব এক্সাম দেখুন
            </Link>
          </div>
        )}
      </div>
    </AppShell>
  );
}
