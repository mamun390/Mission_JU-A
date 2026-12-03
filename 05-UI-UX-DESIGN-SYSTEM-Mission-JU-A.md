# UI/UX Design System — Mission_JU-A

**Version:** 1.0  
**Product:** Mission_JU-A  
**Design direction:** Bengali-first, mobile-first, focused online exam experience

## 1. Brand direction

Mission_JU-A uses a **JU Shaheed Minar terracotta (`#9E3E28`) and warm off-white (`#FAF7F2`)** primary palette inspired by Jahangirnagar University's Shaheed Minar, paired with a low-opacity Shaheed Minar background image (`public/images/ju-shaheed-minar.jpg`) across the site canvas (kept distraction-free during active exams). Four semantic colors (`Red`, `Green`, `Yellow`, `Light Blue`) are reserved strictly for functional UI states. Do not use RemEdu's logo or tagline unless the owner explicitly authorizes it.

Palette tokens:

| Token | Value | Usage |
|---|---|---|
| Minar Primary | `#9E3E28` | Main actions, brand badges, primary headers |
| Minar Dark | `#7C2D1D` | Headings, active navigation, high-emphasis controls |
| Minar Deep | `#5C1F14` | Footer, deep hero overlay |
| Minar Soft | `#F5EBE6` | Soft accent chips, icon containers, subtle panels |
| Off-White Canvas | `#FAF7F2` | Main page background |
| Surface Off-White | `#FFFDF9` | Elevated exam cards and panels |
| Border | `#E6DDD4` | Card borders and dividers |
| Main text | `#1F1715` | Body and headings |
| Muted text | `#5C4D47` | Metadata |
| Green (Functional) | `#16A34A` | Correct answer, published/saved sync state |
| Red (Functional) | `#DC2626` | Wrong answer, urgent/live warning, negative marks |
| Yellow (Functional) | `#D97706` | Marked-for-review (`পরে দেখব`), pending state |
| Light Blue (Functional) | `#38BDF8` | Selected option highlight, practice/info indicators |

Suggested hero gradient overlay:
`linear-gradient(135deg, rgba(124, 45, 29, 0.85) 0%, rgba(158, 62, 40, 0.75) 55%, rgba(92, 31, 20, 0.90) 100%)`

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
