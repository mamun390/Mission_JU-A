# Software Requirements Specification (SRS) — Mission_JU-A

**Version:** 1.0  
**Date:** 2026-12-03  
**Product:** Mission_JU-A  
**Product type:** Online MCQ examination platform  
**Initial focus:** Jahangirnagar University (JU) A Unit admission preparation

## 1. Introduction

### 1.1 Purpose

This SRS defines the functional and non-functional requirements for Mission_JU-A. The website is dedicated to creating, scheduling, taking and evaluating MCQ examinations online. It is based on the exam-related requirements in the supplied RemEdu documentation, with course-delivery and commerce modules excluded.

### 1.2 Product objectives

1. Allow students to discover and take scheduled JU-A admission-preparation exams.
2. Allow administrators to create exams efficiently by uploading Bengali-Unicode Excel files.
3. Support timed live examinations and unlimited practice retakes after the live window.
4. Automatically grade submissions and publish results, solutions and official merit lists.
5. Provide a secure, mobile-first experience that works reliably on typical Bangladesh mobile networks.

### 1.3 Scope

**Included:** public exam discovery, student accounts, exam briefing, MCQ runner, autosave, official live attempts, practice attempts, scoring, solutions, merit list, student result history, admin dashboard, Excel import, question editing, exam analytics and export.

**Excluded from MVP:** courses, lessons, class videos, notes, course enrollment, paid access, WhatsApp checkout, payment gateways, class progress, multi-university CMS and unrelated student tools.

## 2. User roles

| Role | Permissions |
|---|---|
| Guest | View public pages and published exam information; cannot create a ranked attempt. |
| Student | Register/login, take eligible exams, save answers, view released results/solutions, view leaderboard and personal history. |
| Instructor (optional MVP) | Create/edit draft exams and questions; view results for exams they own. Cannot manage users, roles or global settings. |
| Admin | Full control over exams, questions, schedules, publication, students, staff, results, analytics and system settings. |

All permissions must be enforced on the server/API, not only in the UI.

## 3. Functional requirements

### FR-01 — Authentication and student identity

- FR-01.1 Students can register with name, Bangladeshi mobile number and password.
- FR-01.2 Phone numbers are normalized to a single canonical format before storage and comparison. The UI may accept `01XXXXXXXXX` and `+8801XXXXXXXXX`.
- FR-01.3 Students can log in and log out securely.
- FR-01.4 Passwords must be stored as strong one-way hashes; plaintext passwords must never be stored or logged.
- FR-01.5 Admin can block/unblock an account.
- FR-01.6 Optional: single-device session enforcement can be enabled by Admin.
- FR-01.7 Password reset/OTP is a later enhancement unless selected for MVP.

### FR-02 — Exam discovery and lifecycle

Each exam has a title, optional description, instructions, syllabus, question count, duration, total marks, marks per question, negative-marking configuration, live start/end time, result-release policy and publication status.

The system supports these states:

1. **Draft:** visible only to authorized staff.
2. **Upcoming:** published and before the live start time.
3. **Live:** current server time is within the official live window.
4. **Ended / Result Pending:** live window has ended but results are not yet released.
5. **Result Published:** score/solutions are available according to the configured release policy.
6. **Practice Available:** after the official live window; students may retake without changing the official merit list.
7. **Cancelled:** exam will not run; students see a cancellation notice.

Lifecycle state is computed from server-side timestamps and publication/cancellation status. It must not depend on the student's device clock.

### FR-03 — Exam creation and settings

Admin (and permitted Instructor) can create/edit an exam with:

- Exam title and description.
- Instructions and syllabus.
- Live start and end timestamps with timezone clearly handled.
- Duration in minutes.
- Marks per correct answer.
- Negative marking on/off and penalty per wrong answer.
- Question shuffle on/off.
- Option shuffle on/off.
- Result release: immediately after live end or at a configured date/time.
- Publication state: draft/published.
- Optional exam category/tag (e.g. Biology, Chemistry, Physics, Full Model Test).

Validation must reject impossible settings, such as end time before start time, duration less than one minute, negative marks below zero, or a custom result time without a valid timestamp.

### FR-04 — Excel question import

The admin can upload `.xlsx` files. The first row contains headers; questions start from row 2.

| Column | Meaning | Required |
|---|---|---|
| A | প্রশ্ন | Yes |
| B | অপশন ক (A) | Yes |
| C | অপশন খ (B) | Yes |
| D | অপশন গ (C) | Yes |
| E | অপশন ঘ (D) | Yes |
| F | সঠিক উত্তর | Yes |
| G | ব্যাখ্যা | No |
| H | গুরুত্ব / ট্যাগ | No |
| I (reserved) | Image URL | No; future-ready |

- FR-04.1 Accept answer keys in `A/B/C/D`, `ক/খ/গ/ঘ`, or `1–4`; normalize internally to `A/B/C/D`.
- FR-04.2 Preserve Bengali Unicode text.
- FR-04.3 Empty explanation/tag cells are valid.
- FR-04.4 Extra columns must not break parsing; they may be ignored and reported in the preview.
- FR-04.5 Preview must show total rows, valid questions, warnings and exact row-level errors.
- FR-04.6 Admin must confirm before questions are saved.
- FR-04.7 Provide a downloadable sample `.xlsx` template.
- FR-04.8 Reject unsupported/corrupt files and enforce a configurable upload-size and row-count limit.
- FR-04.9 Duplicate questions are not automatically discarded; show a warning where a safe similarity check is available.

### FR-05 — Question management

- Staff can add, edit, delete and reorder questions in a draft exam.
- Each question has question text, four options, correct option, optional explanation, optional tag and optional image URL.
- A question must have all four options and exactly one correct option.
- If an exam has official attempts, its published question set must be immutable. To change it, duplicate/create a new exam version or cancel and republish under a controlled workflow.

### FR-06 — Student exam briefing and eligibility

Before starting, the student sees title, instructions, syllabus, number of questions, duration, marks, negative marking, live schedule and relevant rules.

- Official live attempt: available only to authenticated students during the live window.
- One official live attempt per student per exam.
- Practice attempt: available after the official live window; unlimited retakes.
- A practice attempt never changes the official merit list.
- The server must check eligibility again when the student starts; a stale exam card cannot bypass the schedule.

### FR-07 — Exam runner

- FR-07.1 Provide both “সব প্রশ্ন একসাথে” and “একটি করে প্রশ্ন” modes.
- FR-07.2 Show a sticky timer based on the server-provided deadline.
- FR-07.3 Show answered count, e.g. `উত্তর দেওয়া হয়েছে: ১২/২৫`.
- FR-07.4 Provide a question-number grid for navigation.
- FR-07.5 Allow “পরে দেখব” review marking.
- FR-07.6 Clearly distinguish unanswered, answered and marked-for-review questions.
- FR-07.7 Save each answer locally immediately and synchronize drafts to the server periodically and on important interactions.
- FR-07.8 On reconnect/reload, restore the same attempt and reconcile saved answers.
- FR-07.9 Show a confirmation before manual submission, including the number of unanswered questions.
- FR-07.10 Automatically submit when the server deadline is reached.
- FR-07.11 The active exam API must never expose correct answers or explanations.

### FR-08 — Submission and grading

- The server validates attempt ownership, attempt state and deadline.
- The server grades the submitted answers; client-calculated marks are ignored.
- Correct answer: add configured marks.
- Wrong answer: subtract configured negative mark if enabled.
- Skipped answer: zero.
- Final score and correct/wrong/skipped counts are stored.
- Submission is idempotent: repeated requests return the same finalized result.
- A short, configurable network grace period may be allowed, but must be consistently enforced server-side and documented.

### FR-09 — Results, solutions and merit list

- Student sees score, total marks, correct/wrong/skipped counts and percentage.
- Official live attempts receive a merit rank.
- Merit order: score descending, then official submission time ascending. If still tied, use a stable deterministic final tie-breaker such as attempt ID.
- Practice attempts are clearly labelled and excluded from merit.
- Solutions show the student's selected option, correct option and explanation when released.
- If result release is scheduled, do not reveal answer keys, explanations or correct/incorrect status before release.
- Public leaderboard should minimize personal data (e.g. display name or masked name; do not expose phone numbers).

### FR-10 — Student dashboard and history

Dashboard shows:
- Upcoming and live exams.
- Available practice exams.
- Recent results.
- Link to full result history.
- Exam status and schedule.

“My Results” lists attempts with exam title, date, score, type (official/practice), rank where applicable and result link.

### FR-11 — Admin panel

Admin dashboard provides:
- Exam list with status and filters.
- Create/edit/duplicate/cancel/publish exam.
- Excel upload, preview and confirmation.
- Question editor and ordering.
- Participant and attempt list.
- Merit list and result release controls.
- Analytics: participant count, average score, score distribution, question-wise correct/wrong/skipped rates, most-missed questions.
- Export participants/results/merit list to `.xlsx`.
- Student search by name/phone and block/unblock.
- Instructor account management if Instructor role is enabled.
- Audit log of important administrative actions.

### FR-12 — Notifications and announcements (optional)

MVP may display a simple admin-managed notice banner for schedule changes. Email/SMS/WhatsApp notifications are not required unless separately approved.

## 4. Non-functional requirements

| Area | Requirement |
|---|---|
| Responsive design | Mobile-first; usable on phones, tablets and desktop. |
| Touch | Interactive targets preferably at least 44–48 CSS px. |
| Network | Low-data pages; local answer persistence; retryable draft synchronization. |
| Performance | Exam runner should render quickly and avoid loading unnecessary libraries. |
| Concurrency | Design for several hundred concurrent students; validate with realistic load tests before a large public exam. |
| Security | HTTPS, secure cookies, password hashing, RBAC, server-side grading, no answer-key leakage. |
| Database | Automated backups and tested restore procedure. |
| Reliability | Idempotent start/submit APIs; recoverable active attempts. |
| Accessibility | Keyboard navigation, readable contrast, clear status indicators, scalable text. |
| Language | Bengali-primary UI; Bengali Unicode content throughout. |
| Auditability | Record important admin actions and exam lifecycle changes. |

## 5. Acceptance criteria

The MVP is accepted when:

1. Admin can create an exam and import a valid Bengali `.xlsx` file.
2. Invalid rows are identified before saving, with row numbers and reasons.
3. Admin can configure and publish an exam.
4. A student can register/login and start one official attempt during the live window.
5. A second official start is rejected for the same student and exam.
6. Answers survive refresh and temporary network loss within the supported recovery model.
7. The server ends and grades the attempt using server time.
8. The active exam payload contains no answer key or explanation.
9. The result and solutions follow the configured release policy.
10. Official leaderboard ranks only official attempts and excludes practice.
11. Practice retakes are available after live end and do not alter official rank.
12. Admin can inspect analytics and export results.
13. All core workflows work on common mobile screen sizes.

## 6. Open decisions before production

- Final domain and hosting plan.
- Whether guest demo quizzes are needed.
- Whether Instructor role is needed at launch.
- Whether OTP/password reset is in MVP.
- Public leaderboard display-name policy.
- Maximum Excel file size and question count.
- Expected peak concurrent examinees and load-test target.
- Whether cancelled exams permit a rescheduled replacement exam or require a new exam record.
