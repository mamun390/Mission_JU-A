import "server-only";
import ExcelJS from "exceljs";

export interface ParsedQuestionRow {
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

export interface ExcelParseError {
  row: number;
  column: string;
  code: string;
  message: string;
}

export interface ExcelParseWarning {
  row: number;
  code: string;
  message: string;
}

export interface ExcelParseResult {
  totalRows: number;
  validQuestions: number;
  errors: ExcelParseError[];
  warnings: ExcelParseWarning[];
  preview: ParsedQuestionRow[];
}

const ANSWER_MAP: Record<string, "A" | "B" | "C" | "D"> = {
  A: "A",
  B: "B",
  C: "C",
  D: "D",
  "ক": "A",
  "খ": "B",
  "গ": "C",
  "ঘ": "D",
  "1": "A",
  "2": "B",
  "3": "C",
  "4": "D",
  "১": "A",
  "২": "B",
  "৩": "C",
  "৪": "D",
};

function cellToString(val: ExcelJS.CellValue): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "string") return val.trim();
  if (typeof val === "number" || typeof val === "boolean") return String(val).trim();
  if (val instanceof Date) return val.toISOString();
  if (typeof val === "object") {
    if ("richText" in val && Array.isArray(val.richText)) {
      return val.richText.map((part) => part.text).join("").trim();
    }
    if ("text" in val && typeof val.text === "string") {
      return val.text.trim();
    }
    if ("result" in val && val.result !== undefined) {
      return String(val.result).trim();
    }
  }
  return String(val).trim();
}

export function normalizeAnswerKey(raw: string): "A" | "B" | "C" | "D" | null {
  const cleaned = raw.trim().toUpperCase().replace(/[().\s]/g, "");
  return ANSWER_MAP[cleaned] ?? ANSWER_MAP[raw.trim()] ?? null;
}

export async function generateQuestionTemplateBuffer(): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Questions");

  const headers = [
    "প্রশ্ন",
    "অপশন ক (A)",
    "অপশন খ (B)",
    "অপশন গ (C)",
    "অপশন ঘ (D)",
    "সঠিক উত্তর",
    "ব্যাখ্যা",
    "গুরুত্ব / ট্যাগ",
    "Image URL (ঐচ্ছিক)",
  ];

  const headerRow = sheet.addRow(headers);
  headerRow.font = { bold: true };
  sheet.columns = [
    { width: 42 },
    { width: 22 },
    { width: 22 },
    { width: 22 },
    { width: 22 },
    { width: 16 },
    { width: 36 },
    { width: 18 },
    { width: 24 },
  ];

  sheet.addRow([
    "জাহাঙ্গীরনগর বিশ্ববিদ্যালয় কোন সালে প্রতিষ্ঠিত হয়?",
    "১৯৬৯",
    "১৯৭০",
    "১৯৭১",
    "১৯৭২",
    "খ",
    "১৯৭০ সালের ২০ আগস্ট জাহাঙ্গীরনগর মুসলিম বিশ্ববিদ্যালয় অধ্যাদেশ জারি হয় এবং ১৯৭১ সালের ১২ জানুয়ারি আনুষ্ঠানিক ক্লাস শুরু হয়।",
    "সাধারণ জ্ঞান",
    "",
  ]);

  sheet.addRow([
    "পানির রাসায়নিক সংকেত কোনটি?",
    "CO2",
    "H2O",
    "NaCl",
    "O2",
    "B",
    "দুটি হাইড্রোজেন ও একটি অক্সিজেন পরমাণু মিলে পানির অণু গঠিত হয়।",
    "রসায়ন",
    "",
  ]);

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

export async function parseQuestionWorkbook(
  buffer: Buffer,
  maxRows = 500
): Promise<ExcelParseResult> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as ArrayBuffer);

  const sheet = workbook.worksheets[0];
  if (!sheet) {
    return {
      totalRows: 0,
      validQuestions: 0,
      errors: [
        {
          row: 1,
          column: "A",
          code: "EMPTY_WORKBOOK",
          message: "এক্সেল ফাইলে কোনো ওয়ার্কশিট পাওয়া যায়নি।",
        },
      ],
      warnings: [],
      preview: [],
    };
  }

  const errors: ExcelParseError[] = [];
  const warnings: ExcelParseWarning[] = [];
  const preview: ParsedQuestionRow[] = [];
  const seenQuestions = new Map<string, number>();

  let totalRows = 0;

  if (sheet.columnCount > 9) {
    warnings.push({
      row: 1,
      code: "EXTRA_COLUMNS_IGNORED",
      message: `ফাইলে অতিরিক্ত কলাম (${sheet.columnCount - 9}টি) রয়েছে, যা উপেক্ষা করা হয়েছে।`,
    });
  }

  sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber === 1) return; // Header row

    const qText = cellToString(row.getCell(1).value);
    const optA = cellToString(row.getCell(2).value);
    const optB = cellToString(row.getCell(3).value);
    const optC = cellToString(row.getCell(4).value);
    const optD = cellToString(row.getCell(5).value);
    const rawAns = cellToString(row.getCell(6).value);
    const explanation = cellToString(row.getCell(7).value) || null;
    const tag = cellToString(row.getCell(8).value) || null;
    const imageUrl = cellToString(row.getCell(9).value) || null;

    if (!qText && !optA && !optB && !optC && !optD && !rawAns) {
      return; // Skip blank trailing rows
    }

    totalRows += 1;
    if (totalRows > maxRows) {
      errors.push({
        row: rowNumber,
        column: "A",
        code: "ROW_LIMIT_EXCEEDED",
        message: `একবারে সর্বোচ্চ ${maxRows}টি প্রশ্ন আপলোড করা যাবে।`,
      });
      return;
    }

    let rowValid = true;

    if (!qText) {
      rowValid = false;
      errors.push({ row: rowNumber, column: "A", code: "MISSING_QUESTION", message: "প্রশ্ন ফাঁকা।" });
    }
    if (!optA) {
      rowValid = false;
      errors.push({ row: rowNumber, column: "B", code: "MISSING_OPTION", message: "অপশন ক (A) ফাঁকা।" });
    }
    if (!optB) {
      rowValid = false;
      errors.push({ row: rowNumber, column: "C", code: "MISSING_OPTION", message: "অপশন খ (B) ফাঁকা।" });
    }
    if (!optC) {
      rowValid = false;
      errors.push({ row: rowNumber, column: "D", code: "MISSING_OPTION", message: "অপশন গ (C) ফাঁকা।" });
    }
    if (!optD) {
      rowValid = false;
      errors.push({ row: rowNumber, column: "E", code: "MISSING_OPTION", message: "অপশন ঘ (D) ফাঁকা।" });
    }

    const normalizedAns = normalizeAnswerKey(rawAns);
    if (!normalizedAns) {
      rowValid = false;
      errors.push({
        row: rowNumber,
        column: "F",
        code: "INVALID_ANSWER",
        message: "সঠিক উত্তর A/B/C/D, ক/খ/গ/ঘ বা 1-4 হতে হবে।",
      });
    }

    if (!explanation) {
      warnings.push({
        row: rowNumber,
        code: "EMPTY_EXPLANATION",
        message: "ব্যাখ্যা দেওয়া হয়নি।",
      });
    }

    if (qText) {
      const normalizedKey = qText.toLowerCase().replace(/\s+/g, " ");
      const prevRow = seenQuestions.get(normalizedKey);
      if (prevRow) {
        warnings.push({
          row: rowNumber,
          code: "DUPLICATE_QUESTION",
          message: `সারি ${prevRow}-এর সাথে সম্ভাব্য ডুপ্লিকেট প্রশ্ন।`,
        });
      } else {
        seenQuestions.set(normalizedKey, rowNumber);
      }
    }

    if (rowValid && normalizedAns) {
      preview.push({
        rowNumber,
        questionText: qText,
        optionA: optA,
        optionB: optB,
        optionC: optC,
        optionD: optD,
        correctOption: normalizedAns,
        explanation,
        tag,
        imageUrl,
      });
    }
  });

  return {
    totalRows,
    validQuestions: preview.length,
    errors,
    warnings,
    preview,
  };
}

export async function generateResultsExportBuffer(
  examTitle: string,
  rows: Array<{
    rank: number | null;
    name: string;
    phone: string;
    attemptType: string;
    status: string;
    score: number | null;
    totalMarks: number;
    correct: number | null;
    wrong: number | null;
    skipped: number | null;
    submittedAt: string | null;
  }>
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Results");

  sheet.addRow([`Mission JU-A Unit — ${examTitle}`]).font = { bold: true, size: 13 };
  sheet.addRow([]);

  const header = sheet.addRow([
    "Rank",
    "Name",
    "Phone",
    "Type",
    "Status",
    "Score",
    "Total Marks",
    "Correct",
    "Wrong",
    "Skipped",
    "Submitted At (UTC)",
  ]);
  header.font = { bold: true };

  for (const r of rows) {
    sheet.addRow([
      r.rank ?? "-",
      r.name,
      r.phone,
      r.attemptType,
      r.status,
      r.score ?? 0,
      r.totalMarks,
      r.correct ?? 0,
      r.wrong ?? 0,
      r.skipped ?? 0,
      r.submittedAt ?? "-",
    ]);
  }

  sheet.columns = [
    { width: 8 },
    { width: 24 },
    { width: 18 },
    { width: 16 },
    { width: 16 },
    { width: 10 },
    { width: 12 },
    { width: 10 },
    { width: 10 },
    { width: 10 },
    { width: 26 },
  ];

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
