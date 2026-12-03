"use client";

import { useCallback, useEffect, useState } from "react";
import { UserPlus } from "lucide-react";

interface StaffRow {
  id: string;
  name: string;
  phone: string;
  role: "ADMIN" | "INSTRUCTOR";
  is_blocked: boolean;
}

export default function AdminStaffPage() {
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"INSTRUCTOR" | "ADMIN">("INSTRUCTOR");
  const [err, setErr] = useState<string | null>(null);

  const loadStaff = useCallback(async () => {
    const res = await fetch("/api/admin/staff");
    const data = await res.json();
    if (res.ok) setStaff(data.staff ?? []);
  }, []);

  useEffect(() => {
    void loadStaff();
  }, [loadStaff]);

  async function createStaff(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const res = await fetch("/api/admin/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone, password, role }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.message ?? "স্টাফ তৈরি করা যায়নি।");
      return;
    }
    setName("");
    setPhone("");
    setPassword("");
    await loadStaff();
  }

  async function toggleBlock(s: StaffRow) {
    await fetch("/api/admin/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: s.id, isBlocked: !s.is_blocked }),
    });
    await loadStaff();
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <h1 className="text-2xl font-bold text-[#7C2D1D]">
        স্টাফ ও ইনস্ট্রাক্টর ব্যবস্থাপনা
      </h1>

      <section className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-5 shadow-sm">
        <h2 className="text-base font-bold text-[#7C2D1D]">
          নতুন স্টাফ অ্যাকাউন্ট তৈরি করুন
        </h2>
        {err && (
          <div className="mt-3 rounded-xl bg-red-50 p-3 text-xs text-red-700">
            {err}
          </div>
        )}
        <form onSubmit={createStaff} className="mt-4 grid gap-3 sm:grid-cols-4">
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="নাম"
            className="rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3 py-2 text-sm"
          />
          <input
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="017XXXXXXXX"
            className="rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3 py-2 text-sm"
          />
          <input
            required
            type="password"
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="পাসওয়ার্ড"
            className="rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3 py-2 text-sm"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as "INSTRUCTOR" | "ADMIN")}
            className="rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3 py-2 text-sm"
          >
            <option value="INSTRUCTOR">INSTRUCTOR</option>
            <option value="ADMIN">ADMIN</option>
          </select>
          <div className="sm:col-span-4">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#9E3E28] px-5 py-2.5 text-sm font-bold text-[#FAF7F2]"
            >
              <UserPlus className="h-4 w-4" /> যোগ করুন
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-5 shadow-sm">
        <div className="space-y-2.5">
          {staff.map((s) => (
            <div
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-4 py-3 text-sm"
            >
              <div>
                <p className="font-bold text-[#7C2D1D]">
                  {s.name}{" "}
                  <span className="ml-1 rounded-full bg-[#F5EBE6] px-2 py-0.5 text-xs">
                    {s.role}
                  </span>
                </p>
                <p className="font-mono text-xs text-[#5C4D47]">{s.phone}</p>
              </div>
              <button
                type="button"
                onClick={() => void toggleBlock(s)}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
                  s.is_blocked
                    ? "bg-green-100 text-green-800"
                    : "bg-red-50 text-red-700"
                }`}
              >
                {s.is_blocked ? "আনব্লক" : "ব্লক"}
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
