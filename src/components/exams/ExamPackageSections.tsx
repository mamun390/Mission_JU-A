import Link from "next/link";
import { ArrowRight, BadgeCheck, Package } from "lucide-react";
import { ExamCard, type MyExamStatus } from "@/components/exams/ExamCard";
import type { ExamPackageGroup } from "@/lib/exams/grouping";

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const toBn = (n: number) => String(n).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);

/**
 * One section per package, each with its own heading and grid of exam cards.
 * An enrolled package's heading links to that course's own page unless
 * `showCourseLinks` is false (as inside the Combine course).
 */
export function ExamPackageSections({
  groups,
  myStatus,
  showCourseLinks = true,
}: {
  groups: ExamPackageGroup[];
  myStatus?: ReadonlyMap<string, MyExamStatus>;
  showCourseLinks?: boolean;
}) {
  return (
    <div className="space-y-10">
      {groups.map((group) => (
        <section key={group.key} id={`package-${group.key}`} className="scroll-mt-24">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6DDD4] pb-2">
            <h2 className="flex items-center gap-2 text-lg font-bold text-[#7C2D1D] sm:text-xl">
              <Package className="h-5 w-5 shrink-0 text-[#9E3E28]" />
              {group.title}
            </h2>
            <div className="flex items-center gap-2">
              {group.enrolled && (
                <span className="inline-flex items-center gap-1 rounded-full border border-green-200 bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-green-700">
                  <BadgeCheck className="h-3.5 w-3.5" />
                  এনরোলড
                </span>
              )}
              <span className="rounded-full bg-[#F5EBE6] px-2.5 py-0.5 text-xs font-semibold text-[#7C2D1D]">
                {toBn(group.exams.length)}টি এক্সাম
              </span>
              {showCourseLinks && group.enrolled && group.packageId && (
                <Link
                  href={`/courses/${group.packageId}`}
                  className="inline-flex items-center gap-1 rounded-full bg-[#9E3E28] px-3 py-1 text-xs font-bold text-[#FAF7F2] hover:bg-[#7C2D1D]"
                >
                  কোর্সে প্রবেশ করুন
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {group.exams.map((exam) => (
              <ExamCard
                key={exam.id}
                exam={exam}
                myStatus={myStatus?.get(exam.id)}
                hidePackage={!showCourseLinks}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
