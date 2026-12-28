import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  BookOpenCheck,
  Clock,
  Layers,
  Megaphone,
  Package,
  ShieldCheck,
  Sparkles,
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
import { buildPackageAccess, canAccessPackage, examVisibleToViewer } from "@/lib/exams/access";
import { FreeDemoBannerCard } from "@/components/exams/FreeDemoBannerCard";
import { PackageEnrollButton } from "@/components/packages/PackageEnrollButton";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [{ user }, supabase] = await Promise.all([
    getSessionUser(),
    Promise.resolve(getSupabaseAdmin()),
  ]);

  const now = new Date();
  const [{ data: exams }, { data: notices }, { data: packages }, { data: enrollments }, { data: waSetting }] =
    await Promise.all([
      supabase
        .from("exams")
        .select(
          "id, title, description, category, exam_mode, package_id, live_start_at, live_end_at, duration_minutes, marks_per_question, negative_marking_enabled, negative_mark_value, result_policy, result_release_at, status, exam_packages(id, title), questions(count)"
        )
        .eq("status", "PUBLISHED")
        .order("live_start_at", { ascending: false })
        .limit(200),
      supabase
        .from("notices")
        .select("id, title, body")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(1),
      supabase
        .from("exam_packages")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false })
        .limit(6),
      user
        ? supabase
            .from("package_enrollments")
            .select("package_id, status, exam_packages(includes_all_packages)")
            .eq("user_id", user.id)
        : Promise.resolve({ data: [] }),
      supabase
        .from("site_settings")
        .select("value")
        .eq("key", "whatsapp_number")
        .maybeSingle(),
    ]);

  const whatsappNumber = waSetting?.value ?? "";

  const enrollmentMap = new Map<string, "PENDING" | "APPROVED" | "REJECTED">();
  for (const enr of enrollments ?? []) {
    enrollmentMap.set(enr.package_id, enr.status);
  }

  // A signed-in student sees only the packages they can access (directly or through
  // the Combine package) and free exams.
  const access = buildPackageAccess(enrollments ?? []);

  // questions(count) is counted in the database; fetching question rows instead is capped at 1000 rows.
  const enriched: PublicExamCardItem[] = (exams ?? [])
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

  const freeExams = enriched.filter((e) => e.exam_mode === "FREE_GUEST").slice(0, 3);
  const liveOrUpcoming = enriched
    .filter((e) => e.lifecycle === "LIVE" || e.lifecycle === "UPCOMING")
    .slice(0, 6);
  const selfTests = enriched
    .filter((e) => e.exam_mode === "SELF_TEST")
    .slice(0, 3);
  const activeNotice = notices?.[0] ?? null;

  return (
    <AppShell user={user}>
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
          <div className="mx-auto mb-4 flex justify-center">
            <img
              src="/images/site-logo.png"
              alt="Mission JU-A Unit Logo"
              className="h-24 w-24 rounded-3xl bg-[#FAF7F2] object-contain p-1.5 shadow-xl ring-2 ring-[#FAF7F2]/40 sm:h-28 sm:w-28"
            />
          </div>
          <p className="mb-3 inline-block rounded-full border border-[#FAF7F2]/30 bg-[#FAF7F2]/10 px-4 py-1 text-xs font-semibold text-[#FAF7F2] sm:text-sm">
            জাহাঙ্গীরনগর বিশ্ববিদ্যালয় ভর্তি প্রস্তুতি
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-[#FAF7F2] sm:text-5xl">
            JU A Unit Admission Preparation
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-[#F5EBE6] sm:text-lg">
            প্যাকেজভিত্তিক মডেল টেস্ট, সময়-নিয়ন্ত্রিত লাইভ পরীক্ষা, যেকোনো সময়ের সেল্ফ টেস্ট এবং লগইন ছাড়াই ফ্রি ডেমো পরীক্ষা।
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/packages"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#FAF7F2] px-6 py-3 text-sm font-bold text-[#7C2D1D] shadow-sm transition hover:bg-[#F5EBE6]"
            >
              প্যাকেজসমূহ দেখুন
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/exams"
              className="inline-flex min-h-[48px] items-center rounded-xl border border-[#FAF7F2]/50 bg-[#FAF7F2]/15 px-6 py-3 text-sm font-semibold text-[#FAF7F2] transition hover:bg-[#FAF7F2]/25"
            >
              এক্সামসমূহ দেখুন
            </Link>
            {user ? (
              <Link
                href={
                  user.role === "ADMIN" || user.role === "INSTRUCTOR"
                    ? "/admin"
                    : "/dashboard"
                }
                className="inline-flex min-h-[48px] items-center rounded-xl border border-[#FAF7F2]/50 bg-[#FAF7F2]/15 px-5 py-3 text-sm font-semibold text-[#FAF7F2] transition hover:bg-[#FAF7F2]/25"
              >
                {user.role === "ADMIN" || user.role === "INSTRUCTOR"
                  ? "অ্যাডমিন প্যানেল"
                  : "আমার ড্যাশবোর্ড"}
              </Link>
            ) : (
              <Link
                href="/register"
                className="inline-flex min-h-[48px] items-center rounded-xl border border-[#FAF7F2]/50 bg-[#FAF7F2]/15 px-5 py-3 text-sm font-semibold text-[#FAF7F2] transition hover:bg-[#FAF7F2]/25"
              >
                লগইন / রেজিস্ট্রেশন
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Free Demo Exam Light-Green Card (Always visible, no enrollment needed) */}
      <section className="mx-auto max-w-6xl px-4 pt-10">
        <FreeDemoBannerCard freeCount={freeExams.length} />
      </section>

      {/* Free Guest Exams (No Login Required) */}
      {freeExams.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-12">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-3 py-0.5 text-xs font-bold text-green-800">
                <Sparkles className="h-3.5 w-3.5" /> লগইন ছাড়াই উন্মুক্ত
              </span>
              <h2 className="mt-1 text-2xl font-bold text-[#7C2D1D]">
                ফ্রি এক্সাম দিন
              </h2>
              <p className="text-sm text-[#5C4D47]">
                কোনো অ্যাকাউন্ট ছাড়াই সরাসরি পরীক্ষা দিয়ে নিজের প্রস্তুতি যাচাই করুন।
              </p>
            </div>
            <Link
              href="/exams?filter=free"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#9E3E28] hover:underline"
            >
              সব ফ্রি এক্সাম <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {freeExams.map((exam) => (
              <ExamCard key={exam.id} exam={exam} />
            ))}
          </div>
        </section>
      )}

      {/* Exam Packages Showcase */}
      <section className="mx-auto max-w-6xl px-4 pt-12">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 text-xs font-bold uppercase text-[#9E3E28]">
              <Package className="h-3.5 w-3.5" /> Admission Packages
            </span>
            <h2 className="mt-1 text-2xl font-bold text-[#7C2D1D]">
              এক্সাম প্যাকেজসমূহ
            </h2>
            <p className="text-sm text-[#5C4D47]">
              JU A Full, Physics, Chemistry, H.Math সহ বিষয়ভিত্তিক প্রস্তুতি প্যাকেজে এনরোল করুন।
            </p>
          </div>
          <Link
            href="/packages"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#9E3E28] hover:underline"
          >
            সব প্যাকেজ দেখুন <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {packages && packages.length > 0 ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {packages.map((pkg) => (
              <article
                key={pkg.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9]/95 p-5 shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-full bg-[#F5EBE6] px-2.5 py-0.5 text-xs font-bold text-[#7C2D1D]">
                      {pkg.prep_focus}
                    </span>
                    <span className="text-lg font-extrabold text-[#9E3E28]">
                      {pkg.price_bdt > 0 ? `৳${pkg.price_bdt}` : "ফ্রি"}
                    </span>
                  </div>
                  <h3 className="mt-2.5 text-lg font-bold text-[#7C2D1D]">
                    {pkg.title}
                  </h3>
                  <div className="mt-3 space-y-1.5 text-xs text-[#5C4D47]">
                    <p className="flex items-start gap-1.5">
                      <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9E3E28]" />
                      <span>
                        <strong>বিষয়:</strong> {pkg.subjects}
                      </span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Layers className="h-3.5 w-3.5 shrink-0 text-[#9E3E28]" />
                      <span>
                        <strong>মোট এক্সাম:</strong> {pkg.planned_exam_count}টি
                      </span>
                    </p>
                  </div>
                </div>

                <div className="mt-4 border-t border-[#E6DDD4] pt-4">
                  <PackageEnrollButton
                    packageId={pkg.id}
                    packageTitle={pkg.title}
                    priceBdt={pkg.price_bdt}
                    isLoggedIn={Boolean(user)}
                    enrollmentStatus={
                      canAccessPackage(access, pkg.id) ? "APPROVED" : (enrollmentMap.get(pkg.id) ?? "NONE")
                    }
                    studentCode={user?.studentCode}
                    studentName={user?.name}
                    phone={user?.phone}
                    whatsappNumber={whatsappNumber}
                  />
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9]/90 p-6 text-center text-sm text-[#5C4D47]">
            শীঘ্রই প্যাকেজ তালিকা যুক্ত হবে।{" "}
            {(user?.role === "ADMIN" || user?.role === "INSTRUCTOR") && (
              <Link
                href="/admin/packages"
                className="font-bold text-[#9E3E28] underline"
              >
                অ্যাডমিন প্যানেল থেকে প্যাকেজ তৈরি করুন
              </Link>
            )}
          </div>
        )}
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
            <div className="mt-4 flex justify-center gap-3">
              <Link
                href="/exams"
                className="rounded-xl bg-[#9E3E28] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#7C2D1D]"
              >
                সব এক্সাম ব্রাউজ করুন
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Self Tests */}
      {selfTests.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-12">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-[#7C2D1D]">
                সেল্ফ টেস্ট (যেকোনো সময়)
              </h2>
              <p className="text-sm text-[#5C4D47]">
                এনরোল করা শিক্ষার্থীরা নিজেদের সুবিধামতো যেকোনো সময় পরীক্ষা দিতে পারবেন।
              </p>
            </div>
            <Link
              href="/exams?filter=self"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#9E3E28] hover:underline"
            >
              আরও দেখুন <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {selfTests.map((exam) => (
              <ExamCard key={exam.id} exam={exam} />
            ))}
          </div>
        </section>
      )}

      {/* How it works */}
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
              ১. প্যাকেজ ও ID সংগ্রহ
            </h3>
            <p className="mt-1 text-sm text-[#5C4D47]">
              পছন্দের প্যাকেজে রেজিস্ট্রেশন করলে একটি ইউনিক স্টুডেন্ট ID পাবেন।
            </p>
          </div>

          <div className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9]/95 p-5 shadow-sm">
            <div className="inline-flex rounded-xl bg-[#F5EBE6] p-2.5">
              <ShieldCheck className="h-6 w-6 text-[#9E3E28]" />
            </div>
            <h3 className="mt-3 text-base font-bold text-[#7C2D1D]">
              ২. WhatsApp পেমেন্ট ও অনুমোদন
            </h3>
            <p className="mt-1 text-sm text-[#5C4D47]">
              ID দিয়ে WhatsApp-এ পেমেন্ট সম্পন্ন করলে অ্যাডমিন প্যাকেজ আনলক করে দেবেন।
            </p>
          </div>

          <div className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9]/95 p-5 shadow-sm">
            <div className="inline-flex rounded-xl bg-[#F5EBE6] p-2.5">
              <BookOpenCheck className="h-6 w-6 text-[#9E3E28]" />
            </div>
            <h3 className="mt-3 text-base font-bold text-[#7C2D1D]">
              ৩. লাইভ, সেল্ফ ও ফ্রি টেস্ট
            </h3>
            <p className="mt-1 text-sm text-[#5C4D47]">
              সিডিউলড লাইভ এক্সাম, যেকোনো সময়ের সেল্ফ টেস্ট এবং সবার জন্য ফ্রি ডেমো টেস্ট।
            </p>
          </div>

          <div className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9]/95 p-5 shadow-sm">
            <div className="inline-flex rounded-xl bg-[#F5EBE6] p-2.5">
              <Trophy className="h-6 w-6 text-[#9E3E28]" />
            </div>
            <h3 className="mt-3 text-base font-bold text-[#7C2D1D]">
              ৪. ফলাফল ও মেরিট লিস্ট
            </h3>
            <p className="mt-1 text-sm text-[#5C4D47]">
              সঠিক ব্যাখ্যা, স্কোর বিশ্লেষণ এবং অফিশিয়াল মেরিট র‍্যাংকিং।
            </p>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
