# Implementation Roadmap — Mission_JU-A

**Version:** 1.0  
**Target:** Exam-only MVP

## Phase 0 — Decisions and setup

- [ ] Confirm final name/wordmark, domain and public contact details.
- [ ] Confirm whether Instructor role is required at launch.
- [ ] Confirm guest demo policy and public leaderboard display-name policy.
- [ ] Confirm expected maximum concurrent examinees and largest exam size.
- [ ] Create GitHub repository and development/staging/production environments.
- [ ] Initialize Next.js App Router + TypeScript + Tailwind + Hind Siliguri.
- [ ] Create Supabase project and secure environment variables.
- [ ] Select one ORM and establish migration workflow.

**Exit criteria:** app runs locally, database connection works, initial migration and deployment pipeline are ready.

## Phase 1 — Identity and exam administration

- [ ] Implement student registration/login/logout.
- [ ] Implement server-side session validation and role checks.
- [ ] Implement admin dashboard and exam list.
- [ ] Implement exam create/edit/duplicate/cancel/publish.
- [ ] Implement exam settings and Bangladesh-time display.
- [ ] Implement question CRUD and ordering.
- [ ] Implement audit logs for important admin actions.

**Exit criteria:** admin can create a draft exam and manage its configuration/questions securely.

## Phase 2 — Excel import

- [ ] Build downloadable Bengali `.xlsx` template (A–H).
- [ ] Parse workbook and normalize correct answers.
- [ ] Validate required fields, options and answer key.
- [ ] Display row-level errors and question preview.
- [ ] Confirm and save valid questions transactionally.
- [ ] Add upload limits and import history.

**Exit criteria:** staff can import a Bengali question bank without manually retyping questions.

## Phase 3 — Student exam experience

- [ ] Build public exam listing and exam briefing page.
- [ ] Implement official live eligibility and one-attempt rule.
- [ ] Freeze question and option order per attempt.
- [ ] Build exam runner in all-at-once and one-question modes.
- [ ] Add timer, question palette and review flags.
- [ ] Add local draft persistence and server autosave.
- [ ] Implement manual submit, auto-submit and idempotent grading.
- [ ] Add reconnect/reload recovery.

**Exit criteria:** a student can complete a timed exam; server grading and attempt state remain consistent through refresh/retry.

## Phase 4 — Results and analytics

- [ ] Build result page and release policy.
- [ ] Build official leaderboard and deterministic tie-break.
- [ ] Build student result history.
- [ ] Build question-wise analytics and score distribution.
- [ ] Add `.xlsx` result/merit export.
- [ ] Ensure practice attempts never affect official merit.

**Exit criteria:** students and staff can inspect released results; official ranking is correct and reproducible.

## Phase 5 — Production hardening and launch

- [ ] Review authorization on every API and admin action.
- [ ] Verify no answer key leaks from active exam endpoints or page payloads.
- [ ] Add rate limits and request-size limits.
- [ ] Enable database backups and test restoration.
- [ ] Add monitoring/error reporting.
- [ ] Run mobile browser and low-bandwidth tests.
- [ ] Load test expected peak concurrency, autosave and synchronized submission.
- [ ] Test deployment rollback and exam cancellation/rescheduling procedures.
- [ ] Configure domain, HTTPS, SEO and social preview metadata.
- [ ] Prepare admin guide and short screen-recorded training.

**Exit criteria:** production release approved after functional, security and load-test checks.

## Later enhancements (not MVP)

- SMS OTP and password reset.
- Push/SMS/email exam reminders.
- Guest demo quiz without official ranking.
- More admission units/universities.
- Subject-wise performance and weakness analytics.
- Question image upload/storage.
- Advanced anti-cheat signals (without promising that browser-based exams can fully prevent cheating).
