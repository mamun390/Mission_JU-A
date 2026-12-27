"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Package, ShieldCheck, UserPlus } from "lucide-react";
import { WhatsAppPaymentCard } from "@/components/packages/WhatsAppPaymentCard";
import { DiscountPromoCard } from "@/components/layout/DiscountPromoCard";

interface PackageItem {
  id: string;
  title: string;
  prep_focus: string;
  subjects: string;
  planned_exam_count: number;
  price_bdt: number;
}

function RegisterFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/dashboard";
  const preselectedPackageId = searchParams.get("packageId") || "";

  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [selectedPackageId, setSelectedPackageId] = useState(preselectedPackageId);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [collegeName, setCollegeName] = useState("");
  const [hscBatch, setHscBatch] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [needsInitialAdmin, setNeedsInitialAdmin] = useState(false);
  const [setupAsAdmin, setSetupAsAdmin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [registeredInfo, setRegisteredInfo] = useState<{
    studentCode: string;
    name: string;
    phone: string;
    packageItem: PackageItem;
  } | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/me").then((r) => r.json()),
      fetch("/api/packages").then((r) => r.json()),
    ])
      .then(([meData, pkgData]) => {
        if (meData.needsInitialAdmin) {
          setNeedsInitialAdmin(true);
        }
        if (Array.isArray(pkgData.packages)) {
          setPackages(pkgData.packages);
          if (!preselectedPackageId && pkgData.packages.length > 0 && !meData.needsInitialAdmin) {
            setSelectedPackageId(pkgData.packages[0].id);
          }
        }
        if (typeof pkgData.whatsappNumber === "string") {
          setWhatsappNumber(pkgData.whatsappNumber);
        }
      })
      .catch(() => {});
  }, [preselectedPackageId]);

  const selectedPackage = packages.find((p) => p.id === selectedPackageId) ?? null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          password,
          collegeName: collegeName || null,
          hscBatch: hscBatch || null,
          guardianPhone: guardianPhone || null,
          packageId: !setupAsAdmin && selectedPackageId ? selectedPackageId : null,
          setupAsAdmin: needsInitialAdmin ? setupAsAdmin : false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message ?? "রেজিস্ট্রেশন ব্যর্থ হয়েছে।");
        return;
      }

      if (data.user?.role === "ADMIN") {
        router.push("/admin");
        router.refresh();
        return;
      }

      if (selectedPackage && data.user?.studentCode) {
        setRegisteredInfo({
          studentCode: data.user.studentCode,
          name: data.user.name,
          phone: data.user.phone,
          packageItem: selectedPackage,
        });
        router.refresh();
        return;
      }

      router.push(nextUrl);
      router.refresh();
    } catch {
      setError("নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  }

  if (registeredInfo) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 py-12">
        <div className="w-full max-w-lg space-y-5 rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9]/95 p-6 shadow-md sm:p-8">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <img
              src="/images/site-logo.png"
              alt="Mission JU-A Unit"
              className="h-10 w-10 shrink-0 rounded-xl bg-[#FAF7F2] object-contain p-0.5 shadow-sm ring-1 ring-[#E6DDD4]"
            />
            <span className="text-xl font-bold text-[#7C2D1D]">Mission JU-A Unit</span>
          </Link>
          <div>
            <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-700">
              রেজিস্ট্রেশন সফল হয়েছে!
            </span>
            <h1 className="mt-2 text-2xl font-bold text-[#7C2D1D]">
              স্বাগতম, {registeredInfo.name}
            </h1>
            <p className="mt-1 text-sm text-[#5C4D47]">
              নিচে আপনার স্টুডেন্ট ID নম্বর দেওয়া হয়েছে। পেমেন্ট সম্পন্ন করতে WhatsApp আইকনে ক্লিক করে কথা বলুন।
            </p>
          </div>

          <WhatsAppPaymentCard
            studentCode={registeredInfo.studentCode}
            studentName={registeredInfo.name}
            phone={registeredInfo.phone}
            packageTitle={registeredInfo.packageItem.title}
            priceBdt={registeredInfo.packageItem.price_bdt}
            status="PENDING"
            whatsappNumber={whatsappNumber}
          />

          <div className="flex flex-wrap gap-3">
            <Link
              href="/dashboard"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#9E3E28] px-5 py-3 text-sm font-bold text-[#FAF7F2] hover:bg-[#7C2D1D]"
            >
              ড্যাশবোর্ডে যান
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/exams?filter=free"
              className="inline-flex items-center justify-center rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-4 py-3 text-sm font-semibold text-[#7C2D1D]"
            >
              ফ্রি এক্সাম দিন
            </Link>
          </div>
        </div>

        <div className="w-full max-w-lg">
          <DiscountPromoCard compact />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9]/95 p-6 shadow-md sm:p-8">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <img
            src="/images/site-logo.png"
            alt="Mission JU-A Unit"
            className="h-10 w-10 shrink-0 rounded-xl bg-[#FAF7F2] object-contain p-0.5 shadow-sm ring-1 ring-[#E6DDD4]"
          />
          <span className="text-xl font-bold text-[#7C2D1D]">Mission JU-A Unit</span>
        </Link>

        <h1 className="mt-5 text-2xl font-bold text-[#7C2D1D]">
          নতুন অ্যাকাউন্ট খুলুন
        </h1>
        <p className="mt-1 text-sm text-[#5C4D47]">
          প্যাকেজ নির্বাচন করে রেজিস্ট্রেশন করলে আপনার একটি ইউনিক ID নম্বর তৈরি হবে।
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[#7C2D1D]">
              পূর্ণ নাম
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="আপনার নাম লিখুন"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm focus:border-[#9E3E28] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#7C2D1D]">
              মোবাইল নম্বর
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="017XXXXXXXX"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm focus:border-[#9E3E28] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#7C2D1D]">
              পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm focus:border-[#9E3E28] focus:outline-none"
            />
          </div>

          {!setupAsAdmin && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#7C2D1D]">
                  কলেজের নাম (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  value={collegeName}
                  onChange={(e) => setCollegeName(e.target.value)}
                  placeholder="যেমন: নটর ডেম কলেজ / ঢাকা কলেজ"
                  className="mt-1 w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#7C2D1D]">
                  HSC ব্যাচ (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  value={hscBatch}
                  onChange={(e) => setHscBatch(e.target.value)}
                  placeholder="HSC 2026"
                  className="mt-1 w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#7C2D1D]">
                  অভিভাবকের মোবাইল (ঐচ্ছিক)
                </label>
                <input
                  type="tel"
                  value={guardianPhone}
                  onChange={(e) => setGuardianPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="mt-1 w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          {!setupAsAdmin && packages.length > 0 && (
            <div className="space-y-2 rounded-xl border border-[#E6DDD4] bg-[#F5EBE6]/50 p-3.5">
              <label className="flex items-center gap-1.5 text-sm font-semibold text-[#7C2D1D]">
                <Package className="h-4 w-4 text-[#9E3E28]" />
                এক্সাম প্যাকেজ নির্বাচন করুন
              </label>
              <select
                value={selectedPackageId}
                onChange={(e) => setSelectedPackageId(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-[#E6DDD4] bg-[#FFFDF9] px-3 py-2 text-sm"
              >
                <option value="">এখন প্যাকেজ নির্বাচন করব না (শুধু অ্যাকাউন্ট)</option>
                {packages.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} — ৳{p.price_bdt} ({p.planned_exam_count}টি এক্সাম)
                  </option>
                ))}
              </select>
              {selectedPackage && (
                <p className="text-xs text-[#5C4D47]">
                  <strong>বিষয়:</strong> {selectedPackage.subjects} •{" "}
                  <strong>প্রস্তুতি:</strong> {selectedPackage.prep_focus}
                </p>
              )}
            </div>
          )}

          {needsInitialAdmin && (
            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
              <input
                type="checkbox"
                checked={setupAsAdmin}
                onChange={(e) => setSetupAsAdmin(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#9E3E28]"
              />
              <span>
                <strong className="flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  প্রথম অ্যাডমিন অ্যাকাউন্ট হিসেবে সেটআপ করুন
                </strong>
                প্ল্যাটফর্মে এখনো কোনো অ্যাডমিন নেই। এটি চালু রাখলে প্রথম অ্যাকাউন্টটি অ্যাডমিন হবে।
              </span>
            </label>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#9E3E28] px-4 py-3 text-sm font-bold text-[#FAF7F2] transition hover:bg-[#7C2D1D] disabled:opacity-50"
          >
            <UserPlus className="h-4 w-4" />
            {loading ? "তৈরি হচ্ছে..." : "রেজিস্ট্রেশন সম্পন্ন করুন"}
          </button>
        </form>

        <div className="mt-6 border-t border-[#E6DDD4] pt-4 text-center text-sm text-[#5C4D47]">
          আগেই অ্যাকাউন্ট আছে?{" "}
          <Link
            href={`/login?next=${encodeURIComponent(nextUrl)}`}
            className="font-bold text-[#9E3E28] hover:underline"
          >
            লগইন করুন
          </Link>
        </div>
      </div>

      <div className="w-full max-w-md">
        <DiscountPromoCard compact />
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterFormInner />
    </Suspense>
  );
}
