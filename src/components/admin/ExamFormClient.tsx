"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { dhakaInputToIso, toDhakaInputValue } from "@/lib/exam-lifecycle";

interface ExamFormInitial {
  id?: string;
  title?: string;
  description?: string | null;
  instructions?: string | null;
  syllabus?: string | null;
  category?: string | null;
  live_start_at?: string;
  live_end_at?: string;
  duration_minutes?: number;
  marks_per_question?: number;
  negative_marking_enabled?: boolean;
  negative_mark_value?: number;
  shuffle_questions?: boolean;
  shuffle_options?: boolean;
  result_policy?: "IMMEDIATE_AFTER_END" | "CUSTOM_TIME";
  result_release_at?: string | null;
}

export function ExamFormClient({
  initial,
  locked,
}: {
  initial?: ExamFormInitial;
  locked?: boolean;
}) {
  const router = useRouter();
  const isEdit = Boolean(initial?.id);

  const defaultStart = toDhakaInputValue(
    initial?.live_start_at ?? new Date(Date.now() + 3600_000).toISOString()
  );
  const defaultEnd = toDhakaInputValue(
    initial?.live_end_at ?? new Date(Date.now() + 7200_000).toISOString()
  );

  const [title, setTitle] = useState(initial?.title ?? "");
  const [category, setCategory] = useState(initial?.category ?? "Full Model Test");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [syllabus, setSyllabus] = useState(initial?.syllabus ?? "");
  const [instructions, setInstructions] = useState(
    initial?.instructions ??
      "১. প্রতিটি প্রশ্নের ৪টি অপশন থেকে সঠিক উত্তর নির্বাচন করুন।\n২. নির্ধারিত সময় শেষ হলে পরীক্ষা স্বয়ংক্রিয়ভাবে সাবমিট হবে।"
  );
  const [liveStart, setLiveStart] = useState(defaultStart);
  const [liveEnd, setLiveEnd] = useState(defaultEnd);
  const [durationMinutes, setDurationMinutes] = useState(
    initial?.duration_minutes ?? 60
  );
  const [marksPerQuestion, setMarksPerQuestion] = useState(
    initial?.marks_per_question ?? 1
  );
  const [negativeEnabled, setNegativeEnabled] = useState(
    initial?.negative_marking_enabled ?? true
  );
  const [negativeValue, setNegativeValue] = useState(
    initial?.negative_mark_value ?? 0.25
  );
  const [shuffleQuestions, setShuffleQuestions] = useState(
    initial?.shuffle_questions ?? true
  );
  const [shuffleOptions, setShuffleOptions] = useState(
    initial?.shuffle_options ?? true
  );
  const [resultPolicy, setResultPolicy] = useState<
    "IMMEDIATE_AFTER_END" | "CUSTOM_TIME"
  >(initial?.result_policy ?? "IMMEDIATE_AFTER_END");
  const [resultRelease, setResultRelease] = useState(
    toDhakaInputValue(initial?.result_release_at)
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    const payload = {
      title,
      category: category || null,
      description: description || null,
      syllabus: syllabus || null,
      instructions: instructions || null,
      liveStartAt: dhakaInputToIso(liveStart),
      liveEndAt: dhakaInputToIso(liveEnd),
      durationMinutes: Number(durationMinutes),
      marksPerQuestion: Number(marksPerQuestion),
      negativeMarkingEnabled: negativeEnabled,
      negativeMarkValue: Number(negativeValue),
      shuffleQuestions,
      shuffleOptions,
      resultPolicy,
      resultReleaseAt:
        resultPolicy === "CUSTOM_TIME" && resultRelease
          ? dhakaInputToIso(resultRelease)
          : null,
    };

    try {
      const url = isEdit
        ? `/api/admin/exams/${initial!.id}`
        : "/api/admin/exams";
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message ?? "এক্সাম সংরক্ষণ করা যায়নি।");
        return;
      }
      router.push(`/admin/exams/${data.exam.id}/questions`);
      router.refresh();
    } catch {
      setError("নেটওয়ার্ক সমস্যা হয়েছে।");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-6 shadow-sm"
    >
      {locked && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-800">
          এই এক্সামে ইতিমধ্যেই শিক্ষার্থী অংশ নিয়েছে, তাই সেটিংস পরিবর্তন করা যাবে না। নতুন ভার্সন করতে চাইলে ডুপ্লিকেট করুন।
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="block text-sm font-semibold text-[#7C2D1D]">
            এক্সামের শিরোনাম *
          </label>
          <input
            type="text"
            required
            disabled={locked}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="যেমন: JU A Unit Model Test - 01"
            className="mt-1.5 w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm focus:border-[#9E3E28] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#7C2D1D]">
            ক্যাটাগরি / বিষয়
          </label>
          <input
            type="text"
            disabled={locked}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Full Model Test / Physics / Chemistry / Math / Biology"
            className="mt-1.5 w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm focus:border-[#9E3E28] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#7C2D1D]">
            সময়সীমা (মিনিট) *
          </label>
          <input
            type="number"
            min={1}
            max={600}
            required
            disabled={locked}
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(Number(e.target.value))}
            className="mt-1.5 w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm focus:border-[#9E3E28] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#7C2D1D]">
            লাইভ শুরু (বাংলাদেশ সময়) *
          </label>
          <input
            type="datetime-local"
            required
            disabled={locked}
            value={liveStart}
            onChange={(e) => setLiveStart(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm focus:border-[#9E3E28] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#7C2D1D]">
            লাইভ শেষ (বাংলাদেশ সময়) *
          </label>
          <input
            type="datetime-local"
            required
            disabled={locked}
            value={liveEnd}
            onChange={(e) => setLiveEnd(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm focus:border-[#9E3E28] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#7C2D1D]">
            প্রতি সঠিক উত্তরের নম্বর *
          </label>
          <input
            type="number"
            step="0.25"
            min={0}
            required
            disabled={locked}
            value={marksPerQuestion}
            onChange={(e) => setMarksPerQuestion(Number(e.target.value))}
            className="mt-1.5 w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm focus:border-[#9E3E28] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#7C2D1D]">
            নেগেটিভ মার্ক (ভুল উত্তরের জন্য)
          </label>
          <div className="mt-1.5 flex items-center gap-3">
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                disabled={locked}
                checked={negativeEnabled}
                onChange={(e) => setNegativeEnabled(e.target.checked)}
                className="h-4 w-4 accent-[#9E3E28]"
              />
              <span>চালু</span>
            </label>
            <input
              type="number"
              step="0.05"
              min={0}
              disabled={locked || !negativeEnabled}
              value={negativeValue}
              onChange={(e) => setNegativeValue(Number(e.target.value))}
              className="w-28 rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3 py-2 text-sm focus:border-[#9E3E28] focus:outline-none disabled:opacity-50"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#7C2D1D]">
            ফলাফল প্রকাশের নীতি
          </label>
          <select
            disabled={locked}
            value={resultPolicy}
            onChange={(e) =>
              setResultPolicy(
                e.target.value as "IMMEDIATE_AFTER_END" | "CUSTOM_TIME"
              )
            }
            className="mt-1.5 w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm focus:border-[#9E3E28] focus:outline-none"
          >
            <option value="IMMEDIATE_AFTER_END">লাইভ শেষ হওয়ার সাথে সাথে</option>
            <option value="CUSTOM_TIME">নির্ধারিত সময়ে</option>
          </select>
        </div>

        {resultPolicy === "CUSTOM_TIME" && (
          <div>
            <label className="block text-sm font-semibold text-[#7C2D1D]">
              রেজাল্ট প্রকাশের সময় (বাংলাদেশ সময়) *
            </label>
            <input
              type="datetime-local"
              required
              disabled={locked}
              value={resultRelease}
              onChange={(e) => setResultRelease(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm focus:border-[#9E3E28] focus:outline-none"
            />
          </div>
        )}

        <div className="flex flex-wrap gap-6 sm:col-span-2">
          <label className="inline-flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              disabled={locked}
              checked={shuffleQuestions}
              onChange={(e) => setShuffleQuestions(e.target.checked)}
              className="h-4 w-4 accent-[#9E3E28]"
            />
            <span>প্রশ্ন শাফল করুন</span>
          </label>
          <label className="inline-flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              disabled={locked}
              checked={shuffleOptions}
              onChange={(e) => setShuffleOptions(e.target.checked)}
              className="h-4 w-4 accent-[#9E3E28]"
            />
            <span>অপশন শাফল করুন</span>
          </label>
        </div>

        <div className="sm:col-span-2">
          <label className="block text-sm font-semibold text-[#7C2D1D]">
            সংক্ষিপ্ত বিবরণ
          </label>
          <textarea
            rows={2}
            disabled={locked}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm focus:border-[#9E3E28] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#7C2D1D]">
            সিলেবাস
          </label>
          <textarea
            rows={3}
            disabled={locked}
            value={syllabus}
            onChange={(e) => setSyllabus(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm focus:border-[#9E3E28] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#7C2D1D]">
            নির্দেশনা
          </label>
          <textarea
            rows={3}
            disabled={locked}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm focus:border-[#9E3E28] focus:outline-none"
          />
        </div>
      </div>

      {!locked && (
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#9E3E28] px-6 py-3 text-sm font-bold text-[#FAF7F2] hover:bg-[#7C2D1D] disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving
              ? "সংরক্ষণ হচ্ছে..."
              : isEdit
                ? "পরিবর্তন সংরক্ষণ করুন"
                : "খসড়া হিসেবে তৈরি করুন এবং প্রশ্ন যোগ করুন"}
          </button>
        </div>
      )}
    </form>
  );
}
