"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Search, XCircle } from "lucide-react";
import { formatDhakaDateTime } from "@/lib/exam-lifecycle";

interface EnrollmentRow {
  id: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  created_at: string;
  approved_at: string | null;
  users: {
    id: string;
    student_code: string;
    name: string;
    phone: string;
  } | null;
  exam_packages: {
    id: string;
    title: string;
    price_bdt: number;
  } | null;
}

export default function AdminEnrollmentsPage() {
  const [statusFilter, setStatusFilter] = useState("PENDING");
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<EnrollmentRow[]>([]);
  const [loading, setLoading] = useState(true);

  const loadEnrollments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/enrollments?status=${statusFilter}&q=${encodeURIComponent(query)}`
      );
      const data = await res.json();
      if (res.ok) setRows(data.enrollments ?? []);
    } finally {
      setLoading(false);
    }
  }, [query, statusFilter]);

  useEffect(() => {
    void loadEnrollments();
  }, [loadEnrollments]);

  async function updateStatus(
    enrollmentId: string,
    status: "APPROVED" | "REJECTED" | "PENDING"
  ) {
    await fetch("/api/admin/enrollments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enrollmentId, status }),
    });
    await loadEnrollments();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <div>
        <h1 className="text-2xl font-bold text-[#7C2D1D]">
          প্যাকেজ এনরোলমেন্ট ও পেমেন্ট অনুমোদন
        </h1>
        <p className="mt-1 text-sm text-[#5C4D47]">
          শিক্ষার্থীর স্টুডেন্ট ID (যেমন: JUA-1001) বা মোবাইল নম্বর দেখে পেমেন্ট যাচাই করে অনুমোদন দিন।
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { key: "PENDING", label: "অপেক্ষমাণ (Pending)" },
            { key: "APPROVED", label: "অনুমোদিত (Approved)" },
            { key: "REJECTED", label: "বাতিল (Rejected)" },
            { key: "ALL", label: "সবগুলো" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`rounded-xl border px-3.5 py-2 text-xs font-bold ${
                statusFilter === tab.key
                  ? "border-[#9E3E28] bg-[#9E3E28] text-[#FAF7F2]"
                  : "border-[#E6DDD4] bg-[#FFFDF9] text-[#5C4D47]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void loadEnrollments();
          }}
          className="flex gap-2"
        >
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#5C4D47]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="JUA-1001 / নাম / ফোন"
              className="rounded-xl border border-[#E6DDD4] bg-[#FFFDF9] py-2 pl-9 pr-3 text-sm"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-[#9E3E28] px-4 py-2 text-xs font-bold text-[#FAF7F2]"
          >
            খুঁজুন
          </button>
        </form>
      </div>

      <div className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-5 shadow-sm">
        {loading ? (
          <p className="text-sm text-[#5C4D47]">লোড হচ্ছে...</p>
        ) : rows.length === 0 ? (
          <p className="text-sm text-[#5C4D47]">
            এই তালিকায় কোনো এনরোলমেন্ট পাওয়া যায়নি।
          </p>
        ) : (
          <div className="space-y-3">
            {rows.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] p-4 text-sm"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-[#9E3E28] px-2.5 py-0.5 font-mono text-xs font-bold text-[#FAF7F2]">
                      {r.users?.student_code ?? "—"}
                    </span>
                    <span className="font-bold text-[#7C2D1D]">
                      {r.users?.name ?? "শিক্ষার্থী"}
                    </span>
                    <span className="font-mono text-xs text-[#5C4D47]">
                      {r.users?.phone}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#5C4D47]">
                    প্যাকেজ: <strong>{r.exam_packages?.title}</strong> (৳
                    {r.exam_packages?.price_bdt ?? 0}) • তারিখ:{" "}
                    {formatDhakaDateTime(r.created_at)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {r.status !== "APPROVED" && (
                    <button
                      type="button"
                      onClick={() => void updateStatus(r.id, "APPROVED")}
                      className="inline-flex items-center gap-1 rounded-xl bg-green-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-green-700"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      অনুমোদন করুন
                    </button>
                  )}
                  {r.status !== "REJECTED" && (
                    <button
                      type="button"
                      onClick={() => void updateStatus(r.id, "REJECTED")}
                      className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
                    >
                      <XCircle className="h-4 w-4" />
                      বাতিল
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
