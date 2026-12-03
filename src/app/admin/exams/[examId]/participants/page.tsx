"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Download } from "lucide-react";
import { formatDhakaDateTime } from "@/lib/exam-lifecycle";

interface ParticipantRow {
  attemptId: string;
  rank: number | null;
  studentName: string;
  studentPhone: string;
  attemptType: string;
  status: string;
  score: number | null;
  totalMarks: number;
  correct: number | null;
  wrong: number | null;
  skipped: number | null;
  submittedAt: string | null;
}

export default function AdminParticipantsPage() {
  const params = useParams<{ examId: string }>();
  const examId = params.examId;
  const [title, setTitle] = useState("");
  const [rows, setRows] = useState<ParticipantRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/admin/exams/${examId}/participants`)
      .then((r) => r.json())
      .then((d) => {
        setTitle(d.exam?.title ?? "");
        setRows(d.participants ?? []);
      })
      .finally(() => setLoading(false));
  }, [examId]);

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#7C2D1D] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            ড্যাশবোর্ড
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-[#7C2D1D]">
            অংশগ্রহণকারী ও রেজাল্ট: {title}
          </h1>
        </div>
        <a
          href={`/api/admin/exams/${examId}/export`}
          className="inline-flex items-center gap-2 rounded-xl bg-[#9E3E28] px-4 py-2.5 text-xs font-bold text-[#FAF7F2] hover:bg-[#7C2D1D]"
        >
          <Download className="h-4 w-4" />
          এক্সেল এক্সপোর্ট (.xlsx)
        </a>
      </div>

      <div className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-5 shadow-sm">
        {loading ? (
          <p className="text-sm text-[#5C4D47]">লোড হচ্ছে...</p>
        ) : rows.length === 0 ? (
          <p className="text-sm text-[#5C4D47]">এখনো কেউ অংশ নেয়নি।</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#E6DDD4] text-[#5C4D47]">
                  <th className="py-3 pr-3">র‍্যাংক</th>
                  <th className="py-3 pr-3">নাম</th>
                  <th className="py-3 pr-3">মোবাইল</th>
                  <th className="py-3 pr-3">ধরন</th>
                  <th className="py-3 pr-3">স্ট্যাটাস</th>
                  <th className="py-3 pr-3">স্কোর</th>
                  <th className="py-3 pr-3">সঠিক/ভুল/বাকি</th>
                  <th className="py-3">সাবমিট</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DDD4]">
                {rows.map((r) => (
                  <tr key={r.attemptId}>
                    <td className="py-3 pr-3 font-bold text-[#9E3E28]">
                      {r.rank ? `#${r.rank}` : "—"}
                    </td>
                    <td className="py-3 pr-3 font-semibold">{r.studentName}</td>
                    <td className="py-3 pr-3 font-mono text-xs">{r.studentPhone}</td>
                    <td className="py-3 pr-3">{r.attemptType}</td>
                    <td className="py-3 pr-3">{r.status}</td>
                    <td className="py-3 pr-3 font-bold text-[#7C2D1D]">
                      {r.score ?? 0} / {r.totalMarks}
                    </td>
                    <td className="py-3 pr-3">
                      <span className="text-green-700">{r.correct ?? 0}</span> /{" "}
                      <span className="text-red-700">{r.wrong ?? 0}</span> /{" "}
                      {r.skipped ?? 0}
                    </td>
                    <td className="py-3 text-xs text-[#5C4D47]">
                      {formatDhakaDateTime(r.submittedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
