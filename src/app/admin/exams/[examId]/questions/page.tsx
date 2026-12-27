"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { MathText } from "@/components/MathText";

interface QuestionRow {
  id: string;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: "A" | "B" | "C" | "D";
  explanation: string | null;
  tag: string | null;
  sort_order: number;
}

interface ParsedPreviewRow {
  rowNumber: number;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: "A" | "B" | "C" | "D";
  explanation: string | null;
  tag: string | null;
  imageUrl: string | null;
}

interface ParseResponse {
  filename: string;
  totalRows: number;
  validQuestions: number;
  errors: Array<{ row: number; column: string; code: string; message: string }>;
  warnings: Array<{ row: number; code: string; message: string }>;
  preview: ParsedPreviewRow[];
}

export default function AdminExamQuestionsPage() {
  const params = useParams<{ examId: string }>();
  const examId = params.examId;

  const [examTitle, setExamTitle] = useState("");
  const [examStatus, setExamStatus] = useState("");
  const [locked, setLocked] = useState(false);
  const [questions, setQuestions] = useState<QuestionRow[]>([]);
  const [imports, setImports] = useState<
    Array<{
      id: string;
      original_filename: string;
      total_rows: number;
      valid_rows: number;
      error_rows: number;
      created_at: string;
    }>
  >([]);

  const [parseResult, setParseResult] = useState<ParseResponse | null>(null);
  const [uploading, setUploading] = useState(false);
  const [confirming, setConfirming] = useState(false);

  // Manual question form
  const [qText, setQText] = useState("");
  const [optA, setOptA] = useState("");
  const [optB, setOptB] = useState("");
  const [optC, setOptC] = useState("");
  const [optD, setOptD] = useState("");
  const [correctOpt, setCorrectOpt] = useState<"A" | "B" | "C" | "D">("A");
  const [explanation, setExplanation] = useState("");
  const [tag, setTag] = useState("");

  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const loadQuestions = useCallback(async () => {
    const res = await fetch(`/api/admin/exams/${examId}/questions`);
    const data = await res.json();
    if (res.ok) {
      setExamTitle(data.exam?.title ?? "");
      setExamStatus(data.exam?.status ?? "");
      setLocked(Boolean(data.locked));
      setQuestions(data.questions ?? []);
      setImports(data.imports ?? []);
    }
  }, [examId]);

  useEffect(() => {
    void loadQuestions();
  }, [loadQuestions]);

  async function handleExcelUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr(null);
    setMsg(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/exams/parse-excel", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.message ?? "এক্সেল পড়া যায়নি।");
        return;
      }
      setParseResult(data);
    } catch {
      setErr("এক্সেল আপলোডে সমস্যা হয়েছে।");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function confirmExcelImport() {
    if (!parseResult || parseResult.preview.length === 0) return;
    setErr(null);
    setMsg(null);
    setConfirming(true);
    try {
      const res = await fetch(
        `/api/admin/exams/${examId}/questions/confirm-import`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            filename: parseResult.filename,
            totalRows: parseResult.totalRows,
            validRows: parseResult.validQuestions,
            errorRows: parseResult.errors.length,
            questions: parseResult.preview.map((p) => ({
              questionText: p.questionText,
              optionA: p.optionA,
              optionB: p.optionB,
              optionC: p.optionC,
              optionD: p.optionD,
              correctOption: p.correctOption,
              explanation: p.explanation,
              tag: p.tag,
              imageUrl: p.imageUrl,
            })),
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setErr(data.message ?? "ইমপোর্ট সংরক্ষণ করা যায়নি।");
        return;
      }
      setMsg(`${data.inserted}টি প্রশ্ন সফলভাবে এক্সামে যুক্ত হয়েছে।`);
      setParseResult(null);
      await loadQuestions();
    } finally {
      setConfirming(false);
    }
  }

  async function handleAddQuestion(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    const res = await fetch(`/api/admin/exams/${examId}/questions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        questionText: qText,
        optionA: optA,
        optionB: optB,
        optionC: optC,
        optionD: optD,
        correctOption: correctOpt,
        explanation: explanation || null,
        tag: tag || null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.message ?? "প্রশ্ন যোগ করা যায়নি।");
      return;
    }
    setQText("");
    setOptA("");
    setOptB("");
    setOptC("");
    setOptD("");
    setExplanation("");
    setTag("");
    setMsg("নতুন প্রশ্ন যুক্ত হয়েছে।");
    await loadQuestions();
  }

  async function deleteQuestion(qId: string) {
    setErr(null);
    const res = await fetch(`/api/admin/exams/${examId}/questions/${qId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await loadQuestions();
    } else {
      const d = await res.json();
      setErr(d.message ?? "প্রশ্ন মুছে ফেলা যায়নি।");
    }
  }

  async function publishExam() {
    setErr(null);
    const res = await fetch(`/api/admin/exams/${examId}/publish`, {
      method: "POST",
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.message ?? "প্রকাশ করা যায়নি।");
      return;
    }
    setMsg("এক্সামটি সফলভাবে প্রকাশিত হয়েছে!");
    await loadQuestions();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#7C2D1D] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            ড্যাশবোর্ডে ফিরে যান
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-[#7C2D1D]">
            {examTitle || "প্রশ্ন ব্যবস্থাপনা"}
          </h1>
          <p className="text-xs text-[#5C4D47]">
            মোট প্রশ্ন: <strong>{questions.length}</strong> • স্ট্যাটাস:{" "}
            <strong>{examStatus}</strong>
          </p>
        </div>

        {examStatus === "DRAFT" && (
          <button
            type="button"
            onClick={() => void publishExam()}
            className="inline-flex items-center gap-2 rounded-xl bg-green-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-green-800"
          >
            <CheckCircle2 className="h-4 w-4" />
            এক্সাম প্রকাশ করুন (Publish)
          </button>
        )}
      </div>

      {locked && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          এই এক্সামে শিক্ষার্থী অংশ নিয়েছে, তাই প্রশ্ন সম্পাদনা/ইমপোর্ট লক করা হয়েছে।
        </div>
      )}

      {msg && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-3.5 text-sm text-green-800">
          {msg}
        </div>
      )}
      {err && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
          {err}
        </div>
      )}

      {/* Stage 1-3: Excel Import */}
      {!locked && (
        <section className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-[#9E3E28]" />
              <h2 className="text-lg font-bold text-[#7C2D1D]">
                বাংলা এক্সেল (.xlsx) প্রশ্ন ইমপোর্ট
              </h2>
            </div>
            <a
              href="/api/admin/exams/template"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-4 py-2 text-xs font-bold text-[#7C2D1D] hover:bg-[#F5EBE6]"
            >
              <Download className="h-4 w-4" />
              নমুনা টেমপ্লেট ডাউনলোড (.xlsx)
            </a>
          </div>

          <p className="mt-2 text-xs text-[#5C4D47]">
            কলাম A–F বাধ্যতামূলক (প্রশ্ন, ক, খ, গ, ঘ, সঠিক উত্তর A/B/C/D বা ক/খ/গ/ঘ বা 1-4)। কলাম G ব্যাখ্যা, কলাম H ট্যাগ।
          </p>

          <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#E6DDD4] bg-[#FAF7F2] p-6 text-center transition hover:border-[#9E3E28]">
            <Upload className="h-7 w-7 text-[#9E3E28]" />
            <span className="mt-2 text-sm font-semibold text-[#7C2D1D]">
              {uploading
                ? "ফাইল পড়া হচ্ছে..."
                : ".xlsx ফাইল আপলোড করতে এখানে ক্লিক করুন"}
            </span>
            <input
              type="file"
              accept=".xlsx"
              disabled={uploading}
              onChange={handleExcelUpload}
              className="hidden"
            />
          </label>

          {/* Preview Stage */}
          {parseResult && (
            <div className="mt-6 space-y-4 rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-3 text-xs font-bold">
                  <span className="rounded-lg bg-white px-3 py-1.5">
                    মোট সারি: {parseResult.totalRows}
                  </span>
                  <span className="rounded-lg bg-green-50 px-3 py-1.5 text-green-700">
                    বৈধ প্রশ্ন: {parseResult.validQuestions}
                  </span>
                  <span className="rounded-lg bg-red-50 px-3 py-1.5 text-red-700">
                    ত্রুটি: {parseResult.errors.length}
                  </span>
                  <span className="rounded-lg bg-amber-50 px-3 py-1.5 text-amber-800">
                    সতর্কতা: {parseResult.warnings.length}
                  </span>
                </div>

                {parseResult.validQuestions > 0 && (
                  <button
                    type="button"
                    disabled={confirming}
                    onClick={() => void confirmExcelImport()}
                    className="rounded-xl bg-[#9E3E28] px-5 py-2.5 text-xs font-bold text-[#FAF7F2] hover:bg-[#7C2D1D] disabled:opacity-50"
                  >
                    {confirming
                      ? "সংরক্ষণ হচ্ছে..."
                      : `${parseResult.validQuestions}টি প্রশ্ন নিশ্চিত ও সংরক্ষণ করুন`}
                  </button>
                )}
              </div>

              {parseResult.errors.length > 0 && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                  <p className="font-bold">ত্রুটিপূর্ণ সারি (এগুলো সংরক্ষণ হবে না):</p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4">
                    {parseResult.errors.slice(0, 20).map((e, i) => (
                      <li key={i}>
                        সারি {e.row}, কলাম {e.column}: {e.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {parseResult.warnings.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <p className="flex items-center gap-1 font-bold">
                    <AlertTriangle className="h-3.5 w-3.5" /> সতর্কতা:
                  </p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4">
                    {parseResult.warnings.slice(0, 15).map((w, i) => (
                      <li key={i}>
                        সারি {w.row}: {w.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {parseResult.preview.length > 0 && (
                <div className="max-h-72 space-y-2 overflow-y-auto">
                  {parseResult.preview.slice(0, 10).map((p) => (
                    <div
                      key={p.rowNumber}
                      className="rounded-lg border border-[#E6DDD4] bg-white p-3 text-xs"
                    >
                      <p className="font-bold text-[#7C2D1D]">
                        সারি {p.rowNumber}: <MathText text={p.questionText} />
                      </p>
                      <p className="mt-1 text-[#5C4D47]">
                        ক: <MathText text={p.optionA} /> | খ: <MathText text={p.optionB} /> | গ: <MathText text={p.optionC} /> | ঘ:{" "}
                        <MathText text={p.optionD} /> •{" "}
                        <strong className="text-green-700">
                          সঠিক: {p.correctOption}
                        </strong>
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Manual Add Question */}
      {!locked && (
        <section className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-6 shadow-sm">
          <h2 className="text-lg font-bold text-[#7C2D1D]">
            ম্যানুয়াল প্রশ্ন যোগ করুন
          </h2>
          <form onSubmit={handleAddQuestion} className="mt-4 grid gap-3 sm:grid-cols-2">
            <textarea
              required
              rows={2}
              value={qText}
              onChange={(e) => setQText(e.target.value)}
              placeholder="প্রশ্নের টেক্সট"
              className="rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3 py-2 text-sm sm:col-span-2"
            />
            <input
              required
              value={optA}
              onChange={(e) => setOptA(e.target.value)}
              placeholder="অপশন ক (A)"
              className="rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
            <input
              required
              value={optB}
              onChange={(e) => setOptB(e.target.value)}
              placeholder="অপশন খ (B)"
              className="rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
            <input
              required
              value={optC}
              onChange={(e) => setOptC(e.target.value)}
              placeholder="অপশন গ (C)"
              className="rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
            <input
              required
              value={optD}
              onChange={(e) => setOptD(e.target.value)}
              placeholder="অপশন ঘ (D)"
              className="rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
            <select
              value={correctOpt}
              onChange={(e) =>
                setCorrectOpt(e.target.value as "A" | "B" | "C" | "D")
              }
              className="rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3 py-2 text-sm"
            >
              <option value="A">সঠিক উত্তর: ক (A)</option>
              <option value="B">সঠিক উত্তর: খ (B)</option>
              <option value="C">সঠিক উত্তর: গ (C)</option>
              <option value="D">সঠিক উত্তর: ঘ (D)</option>
            </select>
            <input
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              placeholder="ট্যাগ / বিষয় (ঐচ্ছিক)"
              className="rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
            <textarea
              rows={2}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="ব্যাখ্যা (ঐচ্ছিক)"
              className="rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3 py-2 text-sm sm:col-span-2"
            />
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#9E3E28] px-5 py-2.5 text-sm font-bold text-[#FAF7F2] hover:bg-[#7C2D1D]"
              >
                <Plus className="h-4 w-4" />
                প্রশ্ন যোগ করুন
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Existing Questions */}
      <section className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-6 shadow-sm">
        <h2 className="text-lg font-bold text-[#7C2D1D]">
          বর্তমান প্রশ্নসমূহ ({questions.length})
        </h2>
        <div className="mt-4 space-y-3">
          {questions.map((q) => (
            <div
              key={q.id}
              className="rounded-xl border border-[#E6DDD4] bg-[#FAF7F2]/60 p-4 text-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="font-bold text-[#7C2D1D]">
                  {q.sort_order}. <MathText text={q.question_text} />
                </p>
                {!locked && (
                  <button
                    type="button"
                    onClick={() => void deleteQuestion(q.id)}
                    className="rounded-lg p-1.5 text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              <p className="mt-1.5 text-xs text-[#5C4D47]">
                ক: <MathText text={q.option_a} /> | খ: <MathText text={q.option_b} /> | গ: <MathText text={q.option_c} /> | ঘ:{" "}
                <MathText text={q.option_d} /> •{" "}
                <strong className="text-green-700">
                  উত্তর: {q.correct_option}
                </strong>
              </p>
              {q.explanation && (
                <p className="mt-1 text-xs text-sky-900">
                  ব্যাখ্যা: <MathText text={q.explanation} />
                </p>
              )}
            </div>
          ))}
        </div>

        {imports.length > 0 && (
          <div className="mt-6 border-t border-[#E6DDD4] pt-4">
            <h3 className="text-sm font-bold text-[#7C2D1D]">
              ইমপোর্ট ইতিহাস
            </h3>
            <ul className="mt-2 space-y-1 text-xs text-[#5C4D47]">
              {imports.map((imp) => (
                <li key={imp.id}>
                  {imp.original_filename} — বৈধ: {imp.valid_rows} / মোট:{" "}
                  {imp.total_rows} (ত্রুটি: {imp.error_rows})
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
