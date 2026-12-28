import { BookOpen, Layers, Package } from "lucide-react";
import { getSessionUser } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import { buildPackageAccess, canAccessPackage } from "@/lib/exams/access";
import { AppShell } from "@/components/layout/AppShell";
import { FreeDemoBannerCard } from "@/components/exams/FreeDemoBannerCard";
import { PackageEnrollButton } from "@/components/packages/PackageEnrollButton";

export const dynamic = "force-dynamic";

export default async function PackagesPage() {
  const [{ user }, supabase] = await Promise.all([
    getSessionUser(),
    Promise.resolve(getSupabaseAdmin()),
  ]);

  const [{ data: packages }, { data: exams }, { data: enrollments }, { count: freeExamCount }, { data: waSetting }] =
    await Promise.all([
      supabase
        .from("exam_packages")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false }),
      supabase
        .from("exams")
        .select("package_id")
        .eq("status", "PUBLISHED")
        .not("package_id", "is", null),
      user
        ? supabase
            .from("package_enrollments")
            .select("package_id, status, exam_packages(includes_all_packages)")
            .eq("user_id", user.id)
        : Promise.resolve({ data: [] }),
      supabase
        .from("exams")
        .select("id", { count: "exact", head: true })
        .eq("status", "PUBLISHED")
        .eq("exam_mode", "FREE_GUEST"),
      supabase
        .from("site_settings")
        .select("value")
        .eq("key", "whatsapp_number")
        .maybeSingle(),
    ]);

  const whatsappNumber = waSetting?.value ?? "";

  const examCountMap = new Map<string, number>();
  for (const e of exams ?? []) {
    if (e.package_id) {
      examCountMap.set(e.package_id, (examCountMap.get(e.package_id) ?? 0) + 1);
    }
  }

  const enrollmentMap = new Map<
    string,
    "PENDING" | "APPROVED" | "REJECTED"
  >();
  for (const enr of enrollments ?? []) {
    enrollmentMap.set(enr.package_id, enr.status);
  }
  const access = buildPackageAccess(enrollments ?? []);

  return (
    <AppShell user={user}>
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex items-center gap-4 border-b border-[#E6DDD4] pb-5">
          <img
            src="/images/site-logo.png"
            alt="Mission JU-A Unit"
            className="h-14 w-14 shrink-0 object-contain sm:h-16 sm:w-16"
          />
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[#9E3E28]">
              <Package className="h-4 w-4" />
              JU A Unit Exam Packages
            </div>
            <h1 className="mt-0.5 text-2xl font-bold text-[#7C2D1D] sm:text-3xl">
              এক্সাম প্যাকেজসমূহ
            </h1>
            <p className="mt-1 text-sm text-[#5C4D47]">
              আপনার প্রস্তুতি অনুযায়ী প্যাকেজ বেছে নিয়ে রেজিস্ট্রেশন বা এনরোল করুন। এনরোলের পর WhatsApp আইকনে ক্লিক করে পেমেন্ট সম্পন্ন করলে অ্যাডমিন সব পরীক্ষা আনলক করে দেবেন।
            </p>
          </div>
        </div>

        <div className="mt-6">
          <FreeDemoBannerCard freeCount={freeExamCount ?? 0} />
        </div>

        {packages && packages.length > 0 ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {packages.map((pkg) => {
              // The Combine package gives access to every package, so those show as approved.
              const status = canAccessPackage(access, pkg.id)
                ? "APPROVED"
                : (enrollmentMap.get(pkg.id) ?? "NONE");
              // The Combine package holds every package's exams.
              const publishedCount = pkg.includes_all_packages
                ? (exams ?? []).length
                : (examCountMap.get(pkg.id) ?? 0);

              return (
                <article
                  key={pkg.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9]/95 p-6 shadow-sm"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="rounded-full bg-[#F5EBE6] px-3 py-1 text-xs font-bold text-[#7C2D1D]">
                        {pkg.prep_focus}
                      </span>
                      <span className="text-lg font-extrabold text-[#9E3E28]">
                        {pkg.price_bdt > 0 ? `৳${pkg.price_bdt}` : "ফ্রি"}
                      </span>
                    </div>

                    <h2 className="mt-3 text-xl font-bold text-[#7C2D1D]">
                      {pkg.title}
                    </h2>

                    {pkg.description && (
                      <p className="mt-1.5 text-sm text-[#5C4D47]">
                        {pkg.description}
                      </p>
                    )}

                    <div className="mt-4 space-y-2 rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] p-3.5 text-xs text-[#5C4D47]">
                      <div className="flex items-start gap-2">
                        <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[#9E3E28]" />
                        <span>
                          <strong>বিষয়সমূহ:</strong> {pkg.subjects}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Layers className="h-4 w-4 shrink-0 text-[#9E3E28]" />
                        <span>
                          <strong>পরিকল্পিত এক্সাম:</strong> {pkg.planned_exam_count}টি
                          {publishedCount > 0
                            ? ` (বর্তমানে প্রকাশিত ${publishedCount}টি)`
                            : ""}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 border-t border-[#E6DDD4] pt-4">
                    <PackageEnrollButton
                      packageId={pkg.id}
                      packageTitle={pkg.title}
                      priceBdt={pkg.price_bdt}
                      isLoggedIn={Boolean(user)}
                      enrollmentStatus={status}
                      studentCode={user?.studentCode}
                      studentName={user?.name}
                      phone={user?.phone}
                      whatsappNumber={whatsappNumber}
                    />
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-10 text-center text-sm text-[#5C4D47]">
            অ্যাডমিন এখনো কোনো এক্সাম প্যাকেজ যোগ করেননি।
          </div>
        )}
      </div>
    </AppShell>
  );
}
