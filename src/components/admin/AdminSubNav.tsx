"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CheckSquare,
  ClipboardList,
  History,
  LayoutDashboard,
  Package,
  PlusCircle,
  Star,
  UserCog,
  Users,
} from "lucide-react";

export function AdminSubNav({
  role,
  initialPendingCount,
}: {
  role: "ADMIN" | "INSTRUCTOR";
  initialPendingCount: number;
}) {
  const pathname = usePathname();
  const [pendingCount, setPendingCount] = useState(initialPendingCount);

  useEffect(() => {
    if (role !== "ADMIN") return;
    let active = true;

    async function refreshCount() {
      try {
        const res = await fetch("/api/admin/enrollments?countOnly=1");
        if (res.ok && active) {
          const data = await res.json();
          if (typeof data.pendingCount === "number") {
            setPendingCount(data.pendingCount);
          }
        }
      } catch {
        // ignore
      }
    }

    void refreshCount();
    const timer = setInterval(() => void refreshCount(), 15000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [pathname, role]);

  const tabClass = (href: string, exact = false) => {
    const isActive = exact ? pathname === href : pathname.startsWith(href);
    return `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 shadow-sm transition ${
      isActive
        ? "bg-[#9E3E28] text-[#FAF7F2]"
        : "bg-[#FFFDF9] text-[#7C2D1D] hover:bg-[#FAF7F2]"
    }`;
  };

  return (
    <div className="border-b border-[#E6DDD4] bg-[#F5EBE6]/80">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-2.5 text-xs font-semibold">
        <Link href="/admin" className={tabClass("/admin", true)}>
          <LayoutDashboard className="h-3.5 w-3.5" />
          এক্সামসমূহ
        </Link>
        <Link href="/admin/exams/new" className={tabClass("/admin/exams/new", true)}>
          <PlusCircle className="h-3.5 w-3.5" />
          নতুন এক্সাম
        </Link>
        {role === "ADMIN" && (
          <>
            <Link href="/admin/packages" className={tabClass("/admin/packages")}>
              <Package className="h-3.5 w-3.5" />
              প্যাকেজসমূহ
            </Link>
            <Link
              href="/admin/enrollments"
              className={tabClass("/admin/enrollments")}
            >
              <CheckSquare className="h-3.5 w-3.5" />
              <span>এনরোলমেন্ট অনুমোদন</span>
              {pendingCount > 0 && (
                <span className="inline-flex animate-pulse items-center gap-0.5 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-extrabold text-white">
                  <Star className="h-3 w-3 fill-yellow-300 text-yellow-300" />
                  {pendingCount}
                </span>
              )}
            </Link>
            <Link href="/admin/students" className={tabClass("/admin/students")}>
              <Users className="h-3.5 w-3.5" />
              শিক্ষার্থী
            </Link>
            <Link href="/admin/staff" className={tabClass("/admin/staff")}>
              <UserCog className="h-3.5 w-3.5" />
              স্টাফ
            </Link>
            <Link
              href="/admin/audit-logs"
              className={tabClass("/admin/audit-logs")}
            >
              <History className="h-3.5 w-3.5" />
              অডিট লগ
            </Link>
          </>
        )}
        <Link
          href="/exams"
          className="ml-auto inline-flex items-center gap-1 rounded-lg border border-[#E6DDD4] bg-[#FFFDF9] px-3 py-1.5 text-[#7C2D1D] hover:bg-[#FAF7F2]"
        >
          <ClipboardList className="h-3.5 w-3.5" />
          পাবলিক ভিউ
        </Link>
      </div>
    </div>
  );
}
