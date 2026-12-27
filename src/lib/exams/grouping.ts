import type { PublicExamCardItem } from "@/components/exams/ExamCard";

export interface PackageRef {
  id: string;
  title: string;
}

export interface ExamPackageGroup {
  /** Package id, or NO_PACKAGE_KEY for exams outside any package. */
  key: string;
  packageId: string | null;
  title: string;
  enrolled: boolean;
  exams: PublicExamCardItem[];
}

export const NO_PACKAGE_KEY = "none";
export const NO_PACKAGE_TITLE = "ফ্রি ও অন্যান্য এক্সাম";

/** Natural order by title, so "Model-01" comes before "Model-02" and "Model-10". */
export function compareExamTitles(a: { title: string }, b: { title: string }): number {
  return a.title.localeCompare(b.title, "en", { numeric: true, sensitivity: "base" });
}

/**
 * Splits exams into one group per package. Each group's exams are in title order.
 * Groups: the student's enrolled packages first, then exams outside any package,
 * then the other packages, each in the order of `packages`.
 */
export function groupExamsByPackage(
  exams: PublicExamCardItem[],
  packages: PackageRef[],
  enrolledPackageIds: ReadonlySet<string> = new Set()
): ExamPackageGroup[] {
  const byKey = new Map<string, PublicExamCardItem[]>();
  for (const exam of exams) {
    const key = exam.package_id ?? NO_PACKAGE_KEY;
    const list = byKey.get(key);
    if (list) list.push(exam);
    else byKey.set(key, [exam]);
  }

  const titleById = new Map(packages.map((p) => [p.id, p.title]));
  const position = new Map(packages.map((p, i) => [p.id, i]));

  const groups: ExamPackageGroup[] = [...byKey].map(([key, list]) => {
    const packageId = key === NO_PACKAGE_KEY ? null : key;
    return {
      key,
      packageId,
      title: packageId
        ? (titleById.get(packageId) ?? list[0]?.packageTitle ?? "অন্যান্য প্যাকেজ")
        : NO_PACKAGE_TITLE,
      enrolled: packageId !== null && enrolledPackageIds.has(packageId),
      exams: [...list].sort(compareExamTitles),
    };
  });

  const rank = (g: ExamPackageGroup): number => {
    if (g.enrolled) return 0;
    if (g.packageId === null) return 1;
    return 2;
  };
  const pos = (g: ExamPackageGroup): number =>
    g.packageId === null ? -1 : (position.get(g.packageId) ?? packages.length);

  return groups.sort(
    (a, b) => rank(a) - rank(b) || pos(a) - pos(b) || a.title.localeCompare(b.title)
  );
}
