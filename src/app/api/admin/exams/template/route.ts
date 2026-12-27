import { NextResponse } from "next/server";
import { requireApiStaff } from "@/lib/auth/session";
import { generateQuestionTemplateBuffer } from "@/lib/excel-import";

export async function GET() {
  const auth = await requireApiStaff();
  if (auth.error) return auth.error;

  const buffer = await generateQuestionTemplateBuffer();

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="Mission_JU-A_Unit_Question_Template.xlsx"',
    },
  });
}
