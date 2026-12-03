# API Specification — Mission_JU-A

**Version:** 1.0  
**Base prefix:** `/api`

All protected routes require a valid session and server-side authorization. JSON examples are illustrative.

## 1. Public and student routes

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Create student account |
| POST | `/auth/login` | Public | Authenticate and set secure session cookie |
| POST | `/auth/logout` | Auth | End session |
| GET | `/me` | Auth | Current student/staff profile |
| GET | `/exams` | Public | List published exams with computed lifecycle state |
| GET | `/exams/:examId` | Public | Public exam details; no answer key |
| POST | `/exams/:examId/start` | Student | Start/restore official or practice attempt |
| GET | `/attempts/:attemptId` | Owner | Fetch active attempt and remaining time |
| PATCH | `/attempts/:attemptId/draft` | Owner | Save answers and review flags |
| POST | `/attempts/:attemptId/submit` | Owner | Submit and server-grade attempt |
| GET | `/attempts/:attemptId/result` | Owner | Fetch result/solutions when released |
| GET | `/exams/:examId/leaderboard` | Public | Official merit list only |
| GET | `/my-results` | Student | Student's own attempt history |

## 2. Admin routes

| Method | Endpoint | Role | Purpose |
|---|---|---|---|
| GET/POST | `/admin/exams` | Admin/Instructor | List/create exam |
| GET/PATCH | `/admin/exams/:examId` | Admin/Instructor | Read/update draft exam |
| POST | `/admin/exams/:examId/publish` | Admin | Publish exam |
| POST | `/admin/exams/:examId/cancel` | Admin | Cancel exam |
| POST | `/admin/exams/:examId/duplicate` | Admin/Instructor | Duplicate as a new draft |
| GET | `/admin/exams/template` | Admin/Instructor | Download sample `.xlsx` |
| POST | `/admin/exams/parse-excel` | Admin/Instructor | Parse and validate workbook; no DB save |
| POST | `/admin/exams/:examId/questions/confirm-import` | Admin/Instructor | Save validated import |
| CRUD | `/admin/exams/:examId/questions` | Admin/Instructor | Manage questions while allowed |
| GET | `/admin/exams/:examId/participants` | Admin/Instructor | Participant/attempt list |
| GET | `/admin/exams/:examId/analytics` | Admin/Instructor | Exam analytics |
| GET | `/admin/exams/:examId/export` | Admin/Instructor | Export results/merit list `.xlsx` |
| GET/PATCH | `/admin/students` | Admin | Search/block/unblock students |
| CRUD | `/admin/staff` | Admin | Manage instructor accounts |
| GET | `/admin/audit-logs` | Admin | Review administrative actions |

## 3. Key request/response contracts

### 3.1 Start an exam

`POST /api/exams/:examId/start`

Request:
```json
{ "mode": "OFFICIAL_LIVE" }
```
or
```json
{ "mode": "PRACTICE" }
```

Server checks:
- authenticated, unblocked student;
- exam is published and not cancelled;
- official mode is inside the live window;
- official attempt does not already exist;
- practice mode is allowed only after live end;
- exam contains at least one valid question.

Response:
```json
{
  "attemptId": "uuid",
  "mode": "OFFICIAL_LIVE",
  "startedAt": "2026-12-10T15:00:00.000Z",
  "expiresAt": "2026-12-10T15:20:00.000Z",
  "serverNow": "2026-12-10T15:00:00.000Z",
  "questions": [
    {
      "questionId": "uuid",
      "displayOrder": 1,
      "questionText": "প্রশ্নের টেক্সট",
      "options": [
        { "key": "A", "text": "অপশন ক" },
        { "key": "B", "text": "অপশন খ" },
        { "key": "C", "text": "অপশন গ" },
        { "key": "D", "text": "অপশন ঘ" }
      ],
      "imageUrl": null
    }
  ]
}
```

**Never include** `correct_option`, `correct_option_snapshot`, `explanation` or grading metadata in this response.

If an active attempt already exists, return that attempt rather than creating a second one. If the official attempt has already been finalized, return `409 OFFICIAL_ATTEMPT_ALREADY_USED`.

### 3.2 Save draft

`PATCH /api/attempts/:attemptId/draft`

Request:
```json
{
  "revision": 12,
  "answers": [
    { "questionId": "uuid", "selectedOption": "B", "markedForReview": false },
    { "questionId": "uuid-2", "selectedOption": null, "markedForReview": true }
  ]
}
```

The server validates attempt ownership and active state, validates question membership and option labels, then upserts the draft. A revision/version value helps avoid an older retry overwriting a newer save.

### 3.3 Submit

`POST /api/attempts/:attemptId/submit`

Request:
```json
{
  "answers": [
    { "questionId": "uuid", "selectedOption": "B" }
  ],
  "idempotencyKey": "client-generated-unique-key"
}
```

Server ignores any client-supplied score. It grades from the frozen answer key, persists final values transactionally and returns the same result on repeated submission.

### 3.4 Result

`GET /api/attempts/:attemptId/result`

Example:
```json
{
  "attemptId": "uuid",
  "status": "SUBMITTED",
  "score": 17.75,
  "totalMarks": 25,
  "correct": 19,
  "wrong": 3,
  "skipped": 3,
  "rank": 24,
  "resultReleased": true,
  "solutions": []
}
```

Before release time, return a pending state and no answer key or explanation.

## 4. Excel import response

`POST /api/admin/exams/parse-excel` — multipart form field `file`.

Example response:
```json
{
  "totalRows": 30,
  "validQuestions": 28,
  "errors": [
    { "row": 8, "column": "F", "code": "INVALID_ANSWER", "message": "সঠিক উত্তর A/B/C/D, ক/খ/গ/ঘ বা 1-4 হতে হবে।" },
    { "row": 14, "column": "D", "code": "MISSING_OPTION", "message": "অপশন গ ফাঁকা।" }
  ],
  "warnings": [
    { "row": 19, "code": "EMPTY_EXPLANATION", "message": "ব্যাখ্যা দেওয়া হয়নি।" }
  ],
  "preview": []
}
```

The parse endpoint must not persist questions. A separate confirm endpoint saves the validated preview.

## 5. Error codes

| HTTP | Code | Meaning |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Invalid request/settings/import row |
| 401 | `UNAUTHENTICATED` | Login required |
| 401 | `SESSION_INVALIDATED` | Session replaced by another device |
| 403 | `FORBIDDEN` | Role/permission denied |
| 403 | `ACCOUNT_BLOCKED` | Account blocked |
| 404 | `EXAM_NOT_FOUND` | Unknown or unavailable exam |
| 409 | `OFFICIAL_ATTEMPT_ALREADY_USED` | Official attempt already exists |
| 409 | `ATTEMPT_ALREADY_SUBMITTED` | Attempt finalized |
| 409 | `DRAFT_REVISION_CONFLICT` | Stale draft revision |
| 410 | `EXAM_WINDOW_CLOSED` | Official window closed |
| 423 | `RESULT_NOT_RELEASED` | Results are not yet available |
| 429 | `RATE_LIMITED` | Too many requests |
| 500 | `INTERNAL_ERROR` | Unexpected server error |

## 6. API security rules

- Never return correct answers during an active attempt.
- Validate attempt ownership on every attempt endpoint.
- Use server time for all exam state transitions.
- Rate-limit authentication and attempt start/submit endpoints.
- Apply request size limits to Excel upload and draft payloads.
- Use transactions for attempt creation, snapshot creation and grading.
- Use idempotency for submit.
- Do not expose student phone numbers in public leaderboards.
