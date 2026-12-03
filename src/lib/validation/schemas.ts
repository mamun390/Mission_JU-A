import { z } from "zod";
import { normalizeBdPhone } from "./phone";

export const phoneSchema = z
  .string()
  .min(11, "সঠিক মোবাইল নম্বর দিন")
  .max(20, "মোবাইল নম্বর সঠিক নয়")
  .transform((val, ctx) => {
    const normalized = normalizeBdPhone(val);
    if (!normalized) {
      ctx.addIssue({
        code: "custom",
        message: "সঠিক বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)",
      });
      return z.NEVER;
    }
    return normalized;
  });

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "নাম কমপক্ষে ২ অক্ষরের হতে হবে")
    .max(120, "নাম সর্বোচ্চ ১২০ অক্ষরের হতে পারে"),
  phone: phoneSchema,
  password: z
    .string()
    .min(6, "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে")
    .max(100, "পাসওয়ার্ড অত্যন্ত দীর্ঘ"),
  collegeName: z.string().trim().max(200).optional().nullable(),
  hscBatch: z.string().trim().max(40).optional().nullable(),
  guardianPhone: z.string().trim().max(24).optional().nullable(),
  address: z.string().trim().max(500).optional().nullable(),
  packageId: z.string().uuid().optional().nullable(),
  setupAsAdmin: z.boolean().optional(),
});

export const loginSchema = z.object({
  phone: phoneSchema,
  password: z.string().min(1, "পাসওয়ার্ড দিন"),
});

export const packageSchema = z.object({
  title: z.string().trim().min(2, "প্যাকেজের নাম দিন").max(200),
  prepFocus: z.string().trim().min(2, "কিসের প্রস্তুতি তা লিখুন").max(200),
  subjects: z.string().trim().min(2, "বিষয়সমূহের নাম লিখুন").max(1000),
  plannedExamCount: z.number().int().min(1, "কমপক্ষে ১টি এক্সাম হতে হবে").max(500),
  priceBdt: z.number().min(0).max(100000),
  description: z.string().trim().max(3000).optional().nullable(),
  isActive: z.boolean().optional().default(true),
});

export const examCreateSchema = z
  .object({
    title: z.string().trim().min(3, "এক্সামের শিরোনাম দিন").max(220),
    description: z.string().trim().max(5000).optional().nullable(),
    instructions: z.string().trim().max(10000).optional().nullable(),
    syllabus: z.string().trim().max(10000).optional().nullable(),
    category: z.string().trim().max(80).optional().nullable(),
    examMode: z
      .enum(["SCHEDULED_LIVE", "SELF_TEST", "FREE_GUEST"])
      .optional()
      .default("SCHEDULED_LIVE"),
    packageId: z.string().uuid().optional().nullable(),
    liveStartAt: z.string().datetime({ offset: true }).optional().nullable(),
    liveEndAt: z.string().datetime({ offset: true }).optional().nullable(),
    durationMinutes: z.number().int().min(1, "সময়সীমা কমপক্ষে ১ মিনিট হতে হবে").max(600),
    marksPerQuestion: z.number().min(0).max(100),
    negativeMarkingEnabled: z.boolean(),
    negativeMarkValue: z.number().min(0).max(100),
    shuffleQuestions: z.boolean(),
    shuffleOptions: z.boolean(),
    resultPolicy: z.enum(["IMMEDIATE_AFTER_END", "CUSTOM_TIME"]),
    resultReleaseAt: z.string().datetime({ offset: true }).optional().nullable(),
  })
  .superRefine((data, ctx) => {
    const hasStart = Boolean(data.liveStartAt);
    const hasEnd = Boolean(data.liveEndAt);
    if (hasStart !== hasEnd) {
      ctx.addIssue({
        code: "custom",
        path: ["liveEndAt"],
        message: "শুরু ও শেষ উভয় সময়ই দিন অথবা খালি রাখুন।",
      });
    }
    if (hasStart && hasEnd) {
      const start = new Date(data.liveStartAt!).getTime();
      const end = new Date(data.liveEndAt!).getTime();
      if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
        ctx.addIssue({
          code: "custom",
          path: ["liveEndAt"],
          message: "লাইভ শেষ হওয়ার সময় শুরু হওয়ার সময়ের পরে হতে হবে",
        });
      }
    }
    if (data.resultPolicy === "CUSTOM_TIME") {
      if (!data.resultReleaseAt || Number.isNaN(new Date(data.resultReleaseAt).getTime())) {
        ctx.addIssue({
          code: "custom",
          path: ["resultReleaseAt"],
          message: "কাস্টম রেজাল্ট প্রকাশের সঠিক সময় দিন",
        });
      }
    }
  });

export const examUpdateSchema = examCreateSchema;

export const questionSchema = z.object({
  questionText: z.string().trim().min(1, "প্রশ্নের টেক্সট দিন").max(5000),
  optionA: z.string().trim().min(1, "অপশন ক দিন").max(2000),
  optionB: z.string().trim().min(1, "অপশন খ দিন").max(2000),
  optionC: z.string().trim().min(1, "অপশন গ দিন").max(2000),
  optionD: z.string().trim().min(1, "অপশন ঘ দিন").max(2000),
  correctOption: z.enum(["A", "B", "C", "D"]),
  explanation: z.string().trim().max(5000).optional().nullable(),
  tag: z.string().trim().max(120).optional().nullable(),
  imageUrl: z.string().trim().max(1000).optional().nullable(),
  sortOrder: z.number().int().min(1).optional(),
});

export const startAttemptSchema = z.object({
  mode: z.enum(["OFFICIAL_LIVE", "PRACTICE"]),
});

export const draftAnswerItemSchema = z.object({
  questionId: z.string().uuid(),
  selectedOption: z.enum(["A", "B", "C", "D"]).nullable(),
  markedForReview: z.boolean().optional().default(false),
});

export const saveDraftSchema = z.object({
  revision: z.number().int().min(0),
  answers: z.array(draftAnswerItemSchema).max(300),
});

export const submitAttemptSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().uuid(),
        selectedOption: z.enum(["A", "B", "C", "D"]).nullable(),
      })
    )
    .max(300)
    .optional()
    .default([]),
  idempotencyKey: z.string().max(128).optional(),
  isAuto: z.boolean().optional().default(false),
});

export const confirmImportSchema = z.object({
  filename: z.string().trim().min(1).max(255),
  totalRows: z.number().int().min(0),
  validRows: z.number().int().min(1),
  errorRows: z.number().int().min(0),
  questions: z
    .array(
      z.object({
        questionText: z.string().trim().min(1),
        optionA: z.string().trim().min(1),
        optionB: z.string().trim().min(1),
        optionC: z.string().trim().min(1),
        optionD: z.string().trim().min(1),
        correctOption: z.enum(["A", "B", "C", "D"]),
        explanation: z.string().optional().nullable(),
        tag: z.string().optional().nullable(),
        imageUrl: z.string().optional().nullable(),
      })
    )
    .min(1)
    .max(500),
});

export const staffCreateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: phoneSchema,
  password: z.string().min(6).max(100),
  role: z.enum(["INSTRUCTOR", "ADMIN"]),
});

export const noticeSchema = z.object({
  title: z.string().trim().min(2, "শিরোনাম দিন").max(200),
  body: z.string().trim().min(2, "বিস্তারিত দিন").max(2000),
  isActive: z.boolean().default(true),
});

export const adminStudentUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: phoneSchema.optional(),
  collegeName: z.string().trim().max(200).optional().nullable(),
  hscBatch: z.string().trim().max(40).optional().nullable(),
  guardianPhone: z.string().trim().max(24).optional().nullable(),
  address: z.string().trim().max(500).optional().nullable(),
  isBlocked: z.boolean().optional(),
  newPassword: z.string().min(6).max(100).optional(),
});
