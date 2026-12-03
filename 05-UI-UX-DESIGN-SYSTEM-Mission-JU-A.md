# UI/UX Design System — Mission_JU-A

**Version:** 1.0  
**Product:** Mission_JU-A  
**Design direction:** Bengali-first, mobile-first, focused online exam experience

## 1. Brand direction

The RemEdu source uses a sky-blue, navy and white palette. Mission_JU-A can retain that visual language while establishing its own identity. Do not use RemEdu's logo or tagline unless the owner explicitly authorizes it.

Suggested palette:

| Token | Value | Usage |
|---|---|---|
| Primary | `#38B6FF` | Main actions, active tabs, selected answers |
| Primary dark | `#0F3D6E` | Header, headings, high-emphasis controls |
| Deep navy | `#0A2540` | Footer, dark panels |
| Soft blue | `#F0F9FF` | Exam cards, selected panels |
| Background | `#FFFFFF` | Main canvas |
| Border | `#E2E8F0` | Card borders and dividers |
| Main text | `#0F172A` | Body and headings |
| Muted text | `#475569` | Metadata |
| Success | `#16A34A` | Correct answer/result |
| Danger | `#DC2626` | Wrong answer, urgent warning |
| Live | `#EA5808` | Live badge and countdown warning |
| Review | `#D97706` | Marked-for-review state |

Suggested gradient:
`linear-gradient(135deg, #38B6FF 0%, #0284C7 55%, #0F3D6E 100%)`

## 2. Typography and language

- Use **Hind Siliguri** for Bengali and English UI.
- Body: 400; section headings: 600; page headings: 700.
- Bengali is the primary interface language.
- Use familiar labels: `এক্সামসমূহ`, `আসন্ন`, `লাইভ`, `প্র্যাকটিস`, `এক্সাম শুরু করুন`, `সাবমিট করুন`, `পরে দেখব`, `আমার রেজাল্ট`.
- Use clear date/time formatting in Bangladesh time, e.g. `১০ ডিসেম্বর ২০২৬, রাত ৯:০০`.

## 3. Navigation and page layout

### Desktop header
- Left: Mission_JU-A logo/wordmark.
- Main links: `হোম`, `এক্সামসমূহ`, `আমার রেজাল্ট`.
- Right: `লগইন` or student profile/dashboard.

### Mobile navigation
Bottom navigation with four items:
1. `হোম`
2. `এক্সাম`
3. `রেজাল্ট`
4. `প্রোফাইল`

Keep the active exam runner distraction-free; hide nonessential navigation during an active attempt.

## 4. Required screens

### 4.1 Homepage
- Hero headline: `JU A Unit Admission Preparation`
- Main CTA: `এক্সামসমূহ দেখুন`
- Secondary CTA: `লগইন / রেজিস্ট্রেশন`
- Upcoming/live exam cards.
- Recently published practice exams.
- Short “কীভাবে পরীক্ষা দেবেন” section.
- Optional notice banner.

Avoid course cards, lesson links, purchase buttons and unrelated content.

### 4.2 Exam listing
Each card displays:
- Exam title and category/tag.
- Status badge: আসন্ন / লাইভ / শেষ / রেজাল্ট প্রকাশিত.
- Date and time.
- Number of questions and duration.
- Total marks and negative marking.
- CTA appropriate to state: `বিস্তারিত`, `এক্সাম দিন`, `রেজাল্ট দেখুন`, `প্র্যাকটিস করুন`.

Provide filters: All, Upcoming, Live, Results/Practice. Keep filters compact on mobile.

### 4.3 Exam briefing
Show:
- Title, schedule and status.
- Syllabus and instructions.
- Number of questions, duration and marks.
- Negative marking explanation.
- Rules: one official attempt; do not refresh/leave unnecessarily; answers autosave; submission is final.
- Checkbox `আমি নির্দেশনাগুলো পড়েছি`.
- Start button enabled only when eligible.

### 4.4 Exam runner
**Top sticky bar**
- Countdown timer.
- Answered count.
- Connection/sync indicator.
- Submit button.

**Question area**
- Question number and question text.
- Optional image.
- Four large option rows labelled ক/খ/গ/ঘ (display labels map to the shuffled underlying options).
- `পরে দেখব` control.

**Question palette**
- Not visited/unanswered: neutral.
- Answered: blue.
- Marked for review: amber.
- Answered + marked: distinct combined state.

**Navigation**
- Previous/Next buttons.
- Number grid to jump to any question.
- Toggle between `সব প্রশ্ন` and `একটি করে`.

**Submission**
- Confirmation modal: `আপনি ২৫টির মধ্যে ২২টি প্রশ্নের উত্তর দিয়েছেন। ৩টি প্রশ্ন বাকি। সাবমিট করবেন?`
- Clearly warn that final submission cannot be undone.
- If time expires, show automatic submission state.

**Network states**
- `সংযোগ বিচ্ছিন্ন — উত্তর এই ডিভাইসে সংরক্ষিত হচ্ছে`.
- `সিঙ্ক হচ্ছে…`.
- `সব উত্তর সেভ হয়েছে`.
- On reconnect, reconcile local and server revisions.

### 4.5 Result screen
- Score and total marks.
- Correct, wrong and skipped counts.
- Official merit position (official attempt only).
- Result-release status.
- Solution review list.
- Each question shows selected answer, correct answer and explanation only after release.
- Practice result must be labelled `প্র্যাকটিস রেজাল্ট — মেরিট লিস্টে গণনা হয়নি`.

### 4.6 Leaderboard
- Top-three highlight (optional podium).
- Ranked list with rank, display name, score and submission time.
- Never show phone numbers.
- Provide pagination or “আরও দেখুন” for large lists.

### 4.7 Student dashboard
- Next upcoming/live exam.
- Available practice exams.
- Recent results.
- Quick links to all exams and result history.

### 4.8 Admin dashboard
- Summary cards: total exams, published, upcoming/live, total students, recent attempts.
- Exam table with status and actions.
- Mobile-friendly create/edit/import workflow.

### 4.9 Excel import workflow
Use a clear three-stage flow:
1. Upload `.xlsx` and download template.
2. Preview: valid count, error count, row-level error list and question preview.
3. Confirm import into the selected draft exam.

Do not save invalid rows silently. Provide a way to download an error report if practical.

## 5. Responsive and accessibility rules

- Mobile-first layouts; no horizontal scrolling for core workflows.
- Touch targets at least 44px, preferably 48px for answer options.
- Strong contrast; never communicate correctness/status by colour alone.
- Keyboard focus states and logical tab order.
- Support browser zoom and larger text.
- Keep question text and options readable without excessive decorative animation.
- Use lightweight assets and avoid large hero videos.
