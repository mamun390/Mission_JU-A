import Link from "next/link";
import { redirect } from "next/navigation";
import { Award, LayoutDashboard, Phone, Shield, User } from "lucide-react";
import { getSessionUser } from "@/lib/auth/session";
import { AppShell } from "@/components/layout/AppShell";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const { user } = await getSessionUser();
  if (!user) {
    redirect("/login?next=/profile");
  }

  const isStaff = user.role === "ADMIN" || user.role === "INSTRUCTOR";

  return (
    <AppShell user={user}>
      <div className="mx-auto max-w-2xl px-4 py-8">
        <div className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9]/95 p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#9E3E28] text-[#FAF7F2]">
              <User className="h-7 w-7" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#7C2D1D]">{user.name}</h1>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#5C4D47]">
                <span className="rounded-full bg-[#F5EBE6] px-2.5 py-0.5 font-mono font-bold text-[#7C2D1D]">
                  ID: {user.studentCode}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5" />
                  {user.phone}
                </span>
                <span className="rounded-full bg-[#F5EBE6] px-2.5 py-0.5 font-bold text-[#7C2D1D]">
                  {user.role}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <Link
              href="/dashboard"
              className="flex items-center gap-2.5 rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] p-4 text-sm font-semibold text-[#7C2D1D] hover:bg-[#F5EBE6]"
            >
              <LayoutDashboard className="h-5 w-5 text-[#9E3E28]" />
              শিক্ষার্থী ড্যাশবোর্ড
            </Link>
            <Link
              href="/my-results"
              className="flex items-center gap-2.5 rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] p-4 text-sm font-semibold text-[#7C2D1D] hover:bg-[#F5EBE6]"
            >
              <Award className="h-5 w-5 text-[#9E3E28]" />
              আমার রেজাল্টসমূহ
            </Link>
            {isStaff && (
              <Link
                href="/admin"
                className="flex items-center gap-2.5 rounded-xl bg-[#9E3E28] p-4 text-sm font-bold text-[#FAF7F2] hover:bg-[#7C2D1D] sm:col-span-2"
              >
                <Shield className="h-5 w-5" />
                অ্যাডমিন প্যানেলে প্রবেশ করুন
              </Link>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
