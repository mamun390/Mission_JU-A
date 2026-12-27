"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, BarChart3 } from "lucide-react";
import { MathText } from "@/components/MathText";

interface AnalyticsData {
  exam: { title: string };
  participantCount: number;
  averageScore: number;
  highestScore: number;
  lowestScore: number;
  distribution: Array<{ label: string; count: number }>;
  questionAnalytics: Array<{
    questionId: string;
    sortOrder: number;
    questionText: string;
    tag: string | null;
    correct: number;
    wrong: number;
    skipped: number;
    accuracyPct: number;
  }>;
  mostMissed: Array<{
    questionId: string;
    sortOrder: number;
    questionText: string;
    wrong: number;
  }>;
}

export default function AdminAnalyticsPage() {
  const params = useParams<{ examId: string }>();
  const examId = params.examId;
  const [data, setData] = useState<AnalyticsData | null>(null);

  useEffect(() => {
    fetch(`/api/admin/exams/${examId}/analytics`)
      .then((r) => r.json())
      .then(setData);
  }, [examId]);

  if (!data) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-[#5C4D47]">
        অ্যানালিটিক্স লোড হচ্ছে...
      </div>
    );
  }

  const maxBucket = Math.max(1, ...data.distribution.map((d) => d.count));

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <div>
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#7C2D1D] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          ড্যাশবোর্ড
        </Link>
        <h1 className="mt-2 flex items-center gap-2 text-2xl font-bold text-[#7C2D1D]">
          <BarChart3 className="h-6 w-6 text-[#9E3E28]" />
          অ্যানালিটিক্স: {data.exam?.title}
        </h1>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-4 shadow-sm">
          <p className="text-xs text-[#5C4D47]">অফিশিয়াল অংশগ্রহণকারী</p>
          <p className="mt-1 text-2xl font-extrabold text-[#7C2D1D]">
            {data.participantCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-4 shadow-sm">
          <p className="text-xs text-[#5C4D47]">গড় নম্বর</p>
          <p className="mt-1 text-2xl font-extrabold text-sky-800">
            {data.averageScore}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-4 shadow-sm">
          <p className="text-xs text-[#5C4D47]">সর্বোচ্চ নম্বর</p>
          <p className="mt-1 text-2xl font-extrabold text-green-700">
            {data.highestScore}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-4 shadow-sm">
          <p className="text-xs text-[#5C4D47]">সর্বনিম্ন নম্বর</p>
          <p className="mt-1 text-2xl font-extrabold text-red-700">
            {data.lowestScore}
          </p>
        </div>
      </div>

      <section className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-5 shadow-sm">
        <h2 className="text-base font-bold text-[#7C2D1D]">স্কোর ডিস্ট্রিবিউশন</h2>
        <div className="mt-4 space-y-3">
          {data.distribution.map((b) => (
            <div key={b.label} className="space-y-1">
              <div className="flex justify-between text-xs font-semibold text-[#5C4D47]">
                <span>{b.label}</span>
                <span>{b.count} জন</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-[#F5EBE6]">
                <div
                  className="h-full rounded-full bg-[#9E3E28]"
                  style={{ width: `${(b.count / maxBucket) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {data.mostMissed.length > 0 && (
        <section className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-5 shadow-sm">
          <h2 className="text-base font-bold text-[#7C2D1D]">
            সবচেয়ে বেশি ভুল হওয়া প্রশ্ন
          </h2>
          <div className="mt-3 space-y-2">
            {data.mostMissed.map((m) => (
              <div
                key={m.questionId}
                className="flex items-center justify-between gap-3 rounded-xl border border-red-100 bg-red-50/50 px-4 py-2.5 text-sm"
              >
                <span className="truncate font-medium text-[#1F1715]">
                  #{m.sortOrder}. <MathText text={m.questionText} />
                </span>
                <span className="shrink-0 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-700">
                  ভুল: {m.wrong} বার
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-5 shadow-sm">
        <h2 className="text-base font-bold text-[#7C2D1D]">
          প্রশ্নভিত্তিক পরিসংখ্যান
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#E6DDD4] text-[#5C4D47]">
                <th className="py-2 pr-3">#</th>
                <th className="py-2 pr-3">প্রশ্ন</th>
                <th className="py-2 pr-3">সঠিক</th>
                <th className="py-2 pr-3">ভুল</th>
                <th className="py-2 pr-3">বাকি</th>
                <th className="py-2">সঠিকতার হার</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DDD4]">
              {data.questionAnalytics.map((q) => (
                <tr key={q.questionId}>
                  <td className="py-2.5 pr-3 font-bold">{q.sortOrder}</td>
                  <td className="max-w-md truncate py-2.5 pr-3"><MathText text={q.questionText} /></td>
                  <td className="py-2.5 pr-3 font-semibold text-green-700">
                    {q.correct}
                  </td>
                  <td className="py-2.5 pr-3 font-semibold text-red-700">
                    {q.wrong}
                  </td>
                  <td className="py-2.5 pr-3">{q.skipped}</td>
                  <td className="py-2.5 font-bold text-[#7C2D1D]">
                    {q.accuracyPct}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
