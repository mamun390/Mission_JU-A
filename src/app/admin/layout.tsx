import Link from "next/link";
import { redirect } from "next/navigation";
import {
  CheckSquare,
  ClipboardList,
  History,
  LayoutDashboard,
  Package,
  PlusCircle,
  UserCog,
  Users,
} from "lucide-react";
import { getSessionUser } from "@/lib/auth/session";
import { AppShell } from "@/components/layout/AppShell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = await getSessionUser();
  if (!user) {
    redirect("/login?next=/admin");
  }
  if (user.role !== "ADMIN" && user.role !== "INSTRUCTOR") {
    redirect("/dashboard");
  }

  return (
    <AppShell user={user}>
      <div className="border-b border-[#E6DDD4] bg-[#F5EBE6]/80">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#7C2D1D]">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFFDF9] px-3 py-1.5 shadow-sm hover:bg-[#FAF7F2]"
          >
            <LayoutDashboard className="h-3.5 w-3.5" />
            এক্সামসমূহ
          </Link>
          <Link
            href="/admin/exams/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#9E3E28] px-3 py-1.5 text-[#FAF7F2] hover:bg-[#7C2D1D]"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            নতুন এক্সাম
          </Link>
          {user.role === "ADMIN" && (
            <>
              <Link
                href="/admin/packages"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFFDF9] px-3 py-1.5 shadow-sm hover:bg-[#FAF7F2]"
              >
                <Package className="h-3.5 w-3.5" />
                প্যাকেজসমূহ
              </Link>
              <Link
                href="/admin/enrollments"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFFDF9] px-3 py-1.5 shadow-sm hover:bg-[#FAF7F2]"
              >
                <CheckSquare className="h-3.5 w-3.5" />
                এনরোলমেন্ট অনুমোদন
              </Link>
              <Link
                href="/admin/students"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFFDF9] px-3 py-1.5 shadow-sm hover:bg-[#FAF7F2]"
              >
                <Users className="h-3.5 w-3.5" />
                শিক্ষার্থী
              </Link>
              <Link
                href="/admin/staff"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFFDF9] px-3 py-1.5 shadow-sm hover:bg-[#FAF7F2]"
              >
                <UserCog className="h-3.5 w-3.5" />
                স্টাফ
              </Link>
              <Link
                href="/admin/audit-logs"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFFDF9] px-3 py-1.5 shadow-sm hover:bg-[#FAF7F2]"
              >
                <History className="h-3.5 w-3.5" />
                অডিট লগ
              </Link>
            </>
          )}
          <Link
            href="/exams"
            className="ml-auto inline-flex items-center gap-1 rounded-lg border border-[#E6DDD4] bg-[#FFFDF9] px-3 py-1.5 hover:bg-[#FAF7F2]"
          >
            <ClipboardList className="h-3.5 w-3.5" />
            পাবলিক ভিউ
          </Link>
        </div>
      </div>
      {children}
    </AppShell>
  );
}
