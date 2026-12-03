"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Search, ShieldAlert, ShieldCheck, UserCheck } from "lucide-react";

interface StudentRow {
  id: string;
  student_code: string;
  name: string;
  phone: string;
  plainPassword: string | null;
  college_name: string | null;
  hsc_batch: string | null;
  guardian_phone: string | null;
  is_blocked: boolean;
  created_at: string;
  enrollmentCount: number;
  attemptCount: number;
}

export default function AdminStudentsPage() {
  const [query, setQuery] = useState("");
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const loadStudents = useCallback(async (q: string) => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/students?q=${encodeURIComponent(q)}`
      );
      const data = await res.json();
      if (res.ok) setStudents(data.students ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStudents("");
  }, [loadStudents]);

  async function toggleBlock(s: StudentRow) {
    await fetch("/api/admin/students", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: s.id, isBlocked: !s.is_blocked }),
    });
    await loadStudents(query);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-8">
      <div>
        <h1 className="text-2xl font-bold text-[#7C2D1D]">
          শিক্ষার্থী ব্যবস্থাপনা ও সম্পূর্ণ তথ্য
        </h1>
        <p className="text-sm text-[#5C4D47]">
          যেকোনো শিক্ষার্থীর মোবাইল নম্বর, পাসওয়ার্ড, প্যাকেজ এনরোলমেন্ট ও পরীক্ষার বিস্তারিত দেখুন।
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void loadStudents(query);
        }}
        className="flex gap-2"
      >
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-[#5C4D47]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="JUA-1001, নাম বা মোবাইল নম্বর দিয়ে খুঁজুন..."
            className="w-full rounded-xl border border-[#E6DDD4] bg-[#FFFDF9] py-2.5 pl-9 pr-3 text-sm"
          />
        </div>
        <button
          type="submit"
          className="rounded-xl bg-[#9E3E28] px-5 py-2.5 text-sm font-bold text-[#FAF7F2]"
        >
          খুঁজুন
        </button>
      </form>

      <div className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-5 shadow-sm">
        {loading ? (
          <p className="text-sm text-[#5C4D47]">লোড হচ্ছে...</p>
        ) : students.length === 0 ? (
          <p className="text-sm text-[#5C4D47]">কোনো শিক্ষার্থী পাওয়া যায়নি।</p>
        ) : (
          <div className="space-y-3">
            {students.map((s) => {
              const showPw = Boolean(revealedIds[s.id]);
              return (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] p-4 text-sm"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-[#9E3E28] px-2.5 py-0.5 font-mono text-xs font-bold text-[#FAF7F2]">
                        {s.student_code}
                      </span>
                      <Link
                        href={`/admin/students/${s.id}`}
                        className="text-base font-bold text-[#7C2D1D] hover:underline"
                      >
                        {s.name}
                      </Link>
                      {s.hsc_batch && (
                        <span className="rounded-full bg-[#F5EBE6] px-2 py-0.5 text-xs font-medium text-[#7C2D1D]">
                          {s.hsc_batch}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5C4D47]">
                      <span>
                        মোবাইল: <strong className="font-mono text-[#1F1715]">{s.phone}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        পাসওয়ার্ড:{" "}
                        <strong className="font-mono text-[#1F1715]">
                          {s.plainPassword
                            ? showPw
                              ? s.plainPassword
                              : "••••••••"
                            : "রিসেট প্রয়োজন"}
                        </strong>
                        {s.plainPassword && (
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedIds((prev) => ({
                                ...prev,
                                [s.id]: !prev[s.id],
                              }))
                            }
                            className="ml-1 rounded p-0.5 text-[#7C2D1D] hover:bg-[#E6DDD4]"
                            title={showPw ? "লুকান" : "দেখুন"}
                          >
                            {showPw ? (
                              <EyeOff className="h-3.5 w-3.5" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" />
                            )}
                          </button>
                        )}
                      </span>
                      {s.college_name && <span>কলেজ: {s.college_name}</span>}
                      <span>
                        প্যাকেজ: <strong>{s.enrollmentCount}</strong> • এক্সাম:{" "}
                        <strong>{s.attemptCount}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/students/${s.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#9E3E28] px-3.5 py-2 text-xs font-bold text-[#FAF7F2] hover:bg-[#7C2D1D]"
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      বিস্তারিত ও এক্সাম
                    </Link>
                    <button
                      type="button"
                      onClick={() => void toggleBlock(s)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold ${
                        s.is_blocked
                          ? "bg-green-100 text-green-800 hover:bg-green-200"
                          : "bg-red-50 text-red-700 hover:bg-red-100"
                      }`}
                    >
                      {s.is_blocked ? (
                        <>
                          <ShieldCheck className="h-4 w-4" /> আনব্লক
                        </>
                      ) : (
                        <>
                          <ShieldAlert className="h-4 w-4" /> ব্লক
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
