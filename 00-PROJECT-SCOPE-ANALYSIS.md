# Mission_JU-A — Source Analysis & Scope Decisions

**Document type:** Project scope analysis  
**Version:** 1.0  
**Prepared:** 2026-12-03  
**Source baseline:** RemEdu documentation supplied by the project owner (SRS, SDS, database schema, API specification, UI/UX system and implementation roadmap).

## 1. Executive decision

Mission_JU-A should be built as a **standalone online MCQ examination platform**, not as a smaller copy of the full RemEdu education platform.

The supplied RemEdu documents already contain a substantial exam engine. The most reusable parts are:

- Bengali Unicode Excel (`.xlsx`) question import, row validation and preview.
- Exam configuration: schedule, duration, marks, negative marking and shuffling.
- Four exam states: Upcoming, Live, Result and Practice.
- Server-controlled timer, one official live attempt and unlimited practice attempts.
- Draft answer persistence, question navigation and review flags.
- Server-side grading, result explanations, merit list and exam analytics.
- Student authentication and role-controlled administration.
- Mobile-first Bengali interface and the sky-blue visual language.

The RemEdu source describes a wider platform that also includes courses, class videos, notes, course enrollment, WhatsApp purchasing, payment processing, units/universities CMS, notices and course progress. Those features are **outside Mission_JU-A's initial scope**.

## 2. Keep, remove and simplify

| RemEdu capability | Mission_JU-A decision | Reason |
|---|---|---|
| Native MCQ exam engine | KEEP — core product | This is the entire purpose of the new website. |
| Excel question import and validation | KEEP | Enables staff to create exams without manually entering every question. |
| Upcoming / Live / Result / Practice lifecycle | KEEP | Supports scheduled admission tests and repeat practice. |
| Live timer and automatic submission | KEEP | Essential for fair timed examinations. |
| Question palette and mark-for-review | KEEP | Important exam usability features. |
| Local draft + server synchronization | KEEP | Protects answers during unstable mobile internet. |
| Result, solutions and merit list | KEEP | Core student and admin outputs. |
| Student phone/password account | KEEP, simplify | A stable identity is needed for official attempts and merit ranking. |
| Admin panel | KEEP, exam-focused | Staff need to manage exams, questions, participants and results. |
| Instructor role | OPTIONAL MVP / recommended | Useful if teachers create questions or exams but should not manage users/settings. |
| Courses, subjects, chapters and classes | REMOVE | No course-content delivery is required. |
| YouTube / Google Drive links | REMOVE | Not part of an exam-only platform. |
| Course enrollment and WhatsApp purchase | REMOVE | No paid course workflow is requested. |
| bKash/payment tables and gateway | REMOVE from MVP | No payment requirement has been stated. |
| Universities / units CMS | SIMPLIFY | Start with JU-A as the fixed product context. Add other units only if later required. |
| Class progress / watched status | REMOVE | Not relevant to examinations. |
| Course dashboard | REPLACE | Use an exam dashboard: upcoming tests, available practice tests and recent results. |
| Homepage course showcase | REPLACE | Use an exam-focused landing page and upcoming/live exam cards. |
| Notices and banner CMS | OPTIONAL | Keep only if the owner needs exam announcements. |
| WhatsApp floating support | OPTIONAL | Not required by the exam engine; can be a simple contact link if desired. |

## 3. Proposed MVP pages

1. **Home (`/`)** — Mission_JU-A introduction, upcoming/live exams, recently published practice exams and login/register actions.
2. **Exams (`/exams`)** — filters for Upcoming, Live, Practice/Ended; exam cards with schedule and marks.
3. **Exam briefing (`/exam/[examId]`)** — instructions, syllabus, duration, marks, negative marking and start action.
4. **Exam runner (`/exam/[examId]/attempt/[attemptId]`)** — timer, questions, options, navigation grid, review flags and submit.
5. **Result (`/results/[attemptId]`)** — score, correct/wrong/skipped, rank (if official), and solutions when released.
6. **Leaderboard (`/exams/[examId]/leaderboard`)** — official merit list.
7. **My results (`/my-results`)** — student's exam history.
8. **Authentication (`/login`, `/register`, `/profile`)**.
9. **Admin (`/admin/*`)** — dashboard, exam management, Excel import, question editor, participants/results, analytics and staff management.
10. **Optional public practice page (`/practice`)** — browse practice exams separately if that improves navigation.

## 4. Important product rules to confirm

The following defaults are recommended for the first release. They are explicit product decisions, not facts stated by the RemEdu source.

| Topic | Recommended default |
|---|---|
| Who can browse exams? | Anyone can browse published exam cards and details. |
| Who can save an attempt? | Registered and logged-in students only. |
| Who can take an official live exam? | Logged-in student, one official attempt per exam. |
| Who can practice? | Logged-in student; unlimited retakes after the official live window ends. |
| Guest attempts | Do not allow guest attempts in MVP; this avoids anonymous duplicate merit entries. A non-ranked demo quiz can be added later. |
| Exam access | All published exams are open to registered users unless an exam is explicitly marked restricted. |
| JU-A identity | Display “Mission_JU-A” and “JU A Unit Admission Preparation”; do not create a course/enrollment model. |
| Result release | Configurable per exam: immediately after live end or at a scheduled release time. |
| Merit tie-break | Higher score first; if equal, earlier official submission first. |
| Live expiry | An official attempt must start within the configured live window. Its expiry is the earlier of `started_at + duration` and the exam's `live_end_at`. |
| Admin-created exams | Draft until explicitly published. Editing questions after an exam has attempts should be blocked or require creating a new exam version. |

## 5. Critical technical improvements over the source design

The RemEdu documents provide a useful baseline, but the exam-only implementation should address these details explicitly:

1. **Freeze the exam content per attempt.** Store the exact question order and option order presented to each student. Otherwise, later question edits or shuffling can make old answers/results inconsistent.
2. **Enforce one official attempt in the database.** Use a partial unique index on `(exam_id, user_id)` for official attempts, in addition to application checks.
3. **Do not trust client time or score.** Server time determines eligibility and expiry; the server grades every submission.
4. **Do not send answer keys during an active exam.** `correct_option` and `explanation` must never be included in active-exam responses.
5. **Make submission idempotent.** Repeated submit requests must return the already-finalized result rather than grade twice.
6. **Protect admin routes at the server.** Hiding admin buttons in the browser is not authorization. Every admin API must verify role and ownership.
7. **Clarify database security.** RLS is useful, but the application must still enforce authorization. A privileged database connection can bypass RLS; do not treat RLS alone as the security boundary.
8. **Plan for bursts.** Use pooled database connections, indexed leaderboard queries, short-lived caching for public exam lists, and load tests before a large live exam.
9. **Define recovery behaviour.** If a student reconnects, reload the active attempt and server deadline; reconcile local draft answers with the latest server-saved version.
10. **Audit administrative changes.** Record who created, published, edited, cancelled or released an exam/result.

## 6. Recommended delivery order

- **MVP-1:** Authentication, exam listing, admin exam creation, Excel import/preview, question editing, publishing.
- **MVP-2:** Live exam runner, server timer, autosave, automatic/manual submit, official attempt uniqueness.
- **MVP-3:** Results, solutions, leaderboard, student history and admin analytics/export.
- **MVP-4:** Security hardening, concurrency/load tests, backups, deployment and operational guide.

## 7. Explicit exclusions for the first release

No course catalog, course fees, enrollment, class/video/note hosting, WhatsApp checkout, bKash, payment records, class progress, GPA calculator, admission calendar or multi-university CMS.

These can be considered only through a separate scope change.
