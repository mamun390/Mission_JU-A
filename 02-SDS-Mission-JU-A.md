# Software Design Specification (SDS) — Mission_JU-A

**Version:** 1.0  
**Date:** 2026-12-03  
**Proposed stack:** Next.js App Router + TypeScript + Supabase PostgreSQL + Vercel

## 1. Architecture overview

Mission_JU-A is a web application with a browser-based student interface, browser-based admin console, server-side application/API layer and PostgreSQL database.

```mermaid
flowchart TB
    Student["Student Browser / Mobile"]
    Staff["Admin / Instructor Browser"]
    App["Next.js App Router\nUI + Server Components + Route Handlers"]
    Auth["Session & RBAC Layer"]
    Exam["Exam Domain Services\nLifecycle / Attempt / Grading"]
    Excel["Excel Import Service\nParse / Validate / Preview"]
    DB[("Supabase PostgreSQL")]
    Storage["Object Storage (optional)\nQuestion images / exports"]
    Student --> App
    Staff --> App
    App --> Auth
    App --> Exam
    App --> Excel
    Auth --> DB
    Exam --> DB
    Excel --> DB
    App -. optional .-> Storage
```

No course, lesson, enrollment, payment, YouTube or Google Drive subsystem is required.

## 2. Recommended technology

| Layer | Technology | Purpose |
|---|---|---|
| Web framework | Next.js App Router + TypeScript | Pages, server rendering and API route handlers |
| UI styling | Tailwind CSS | Responsive mobile-first interface |
| Icons | Lucide React | Consistent interface icons |
| Font | Hind Siliguri | Bengali and English UI typography |
| Database | Supabase PostgreSQL | Users, exams, questions, attempts and results |
| ORM | Prisma or Drizzle (choose one) | Typed database access and migrations |
| Excel | ExcelJS | `.xlsx` parsing, template generation and export |
| Validation | Zod | Request, settings and import validation |
| Authentication | HTTP-only signed session cookie + bcrypt/Argon2 | Student/staff identity |
| Hosting | Vercel | Web deployment |
| Database hosting | Supabase | PostgreSQL and backups |
| Error monitoring | Sentry or equivalent (optional) | Runtime error visibility |

**Implementation note:** Do not mix Prisma and Drizzle in the same MVP. Select one ORM and use it consistently.

## 3. Application modules

```text
src/
  app/
    (public)/
      page.tsx
      exams/page.tsx
      exams/[examId]/page.tsx
      exams/[examId]/leaderboard/page.tsx
      login/page.tsx
      register/page.tsx
    (student)/
      dashboard/page.tsx
      my-results/page.tsx
      results/[attemptId]/page.tsx
      exam/[examId]/attempt/[attemptId]/page.tsx
    (admin)/
      admin/page.tsx
      admin/exams/page.tsx
      admin/exams/new/page.tsx
      admin/exams/[examId]/edit/page.tsx
      admin/exams/[examId]/questions/page.tsx
      admin/exams/[examId]/participants/page.tsx
      admin/exams/[examId]/analytics/page.tsx
      admin/students/page.tsx
      admin/staff/page.tsx
      admin/audit-logs/page.tsx
    api/
      auth/
      exams/
      attempts/
      results/
      leaderboard/
      admin/
  components/
    layout/
    exams/
    runner/
    results/
    admin/
    ui/
  lib/
    auth/
    db/
    exam-lifecycle/
    attempt-service/
    grading/
    excel-import/
    leaderboard/
    validation/
    audit/
```

## 4. Core domain services

### 4.1 Exam lifecycle service

Input: exam configuration and current server time.  
Output: `DRAFT | UPCOMING | LIVE | ENDED | RESULT_PENDING | RESULT_PUBLISHED | CANCELLED`.

The lifecycle service is the only authority for state decisions. UI countdowns are display aids only.

### 4.2 Attempt service

Responsibilities:
- Validate student and exam eligibility.
- Create an official or practice attempt.
- Prevent duplicate official attempts.
- Freeze question sequence and option sequence for that attempt.
- Set `started_at` and `expires_at` using database/server time.
- Restore an existing active attempt instead of creating a second one.
- Save draft answers and review flags.
- Finalize attempt once.

Recommended expiry:
`expires_at = LEAST(started_at + duration, live_end_at)` for official live attempts. For practice, use `started_at + duration`.

### 4.3 Grading service

- Receives attempt ID and final answer map.
- Loads correct answers from the database on the server.
- Validates each question belongs to the attempt's frozen question set.
- Calculates correct, wrong, skipped and score.
- Saves final result in a transaction.
- Never accepts score or correctness values from the browser.

### 4.4 Excel import service

1. Validate extension/MIME/size.
2. Parse first worksheet, rows 2 onward.
3. Normalize answer key.
4. Validate required fields and options.
5. Produce preview object with valid rows, warnings and errors.
6. Save only after staff confirmation.
7. Store import metadata (filename, uploader, timestamp, row counts).

## 5. Security design

- Use HTTP-only, Secure, SameSite cookies for sessions.
- Hash passwords with bcrypt or Argon2; never store plaintext.
- Enforce role checks in every protected server action and API.
- Use CSRF protection appropriate to the cookie/session architecture.
- Apply rate limits to login, registration, exam start and draft endpoints.
- Do not expose `correct_option`, `explanation` or grading internals in active exam responses.
- Use server/database time for start, expiry and result release.
- Validate ownership for every attempt read/write.
- Enable RLS on Supabase tables exposed to client access. If all access is server-side using a privileged DB role, enforce authorization in the application as well; privileged roles may bypass RLS.
- Keep database service credentials and signing secrets server-only.
- Log admin changes without logging passwords, session tokens or answer keys in public logs.

## 6. Concurrency and performance

- Use Supabase pooled connection string for serverless request traffic.
- Add indexes for exam status/schedule, attempts by exam and user, and official leaderboard sorting.
- Avoid recalculating the full leaderboard on every page render; query indexed official attempts and cache public leaderboard briefly after result release.
- Batch result exports and analytics queries.
- Autosave should be debounced and batched; avoid a database write on every keystroke.
- Load test with realistic answer-save frequency and submission bursts.
- Define database connection limits, request timeouts and retry/backoff behaviour before launch.

## 7. Operational requirements

- Separate development, staging and production environments.
- Use migrations; do not make undocumented production schema edits.
- Back up the database and test restoration.
- Keep a rollback plan for deployments.
- Provide a staff procedure for cancelling/rescheduling an exam and handling interrupted exams.
- Monitor failed submissions, autosave errors, database saturation and server exceptions.
