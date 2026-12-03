import { NextResponse } from "next/server";
import { requireApiStaff } from "@/lib/auth/session";
import { parseQuestionWorkbook } from "@/lib/excel-import";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: Request) {
  const auth = await requireApiStaff();
  if (auth.error) return auth.error;

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "মাল্টিপার্ট ফাইল ফর্ম প্রয়োজন।" },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!file || !(file instanceof File)) {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "অনুগ্রহ করে একটি .xlsx ফাইল নির্বাচন করুন।" },
      { status: 400 }
    );
  }

  if (!file.name.toLowerCase().endsWith(".xlsx")) {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "শুধুমাত্র .xlsx ফাইল সমর্থিত।" },
      { status: 400 }
    );
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "ফাইলের আকার সর্বোচ্চ ৫ মেগাবাইট হতে পারবে।" },
      { status: 400 }
    );
  }

  try {
    const arrayBuffer = await file.arrayBuffer();
    const result = await parseQuestionWorkbook(Buffer.from(arrayBuffer));
    return NextResponse.json({
      filename: file.name,
      ...result,
    });
  } catch {
    return NextResponse.json(
      {
        code: "VALIDATION_ERROR",
        message: "এক্সেল ফাইলটি পড়া যায়নি। ফাইলটি ক্ষতিগ্রস্ত বা অবৈধ হতে পারে।",
      },
      { status: 400 }
    );
  }
}
