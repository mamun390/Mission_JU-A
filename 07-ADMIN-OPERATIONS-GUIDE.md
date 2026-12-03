# Mission_JU-A — Admin Operations Guide (Initial)

**Version:** 1.0  
**Audience:** Admins and instructors

## 1. Create an exam

1. Sign in to `/admin`.
2. Open **Exams → Create Exam**.
3. Enter title, description, instructions and syllabus.
4. Set live start/end time in Bangladesh time.
5. Set duration, marks per question and negative marking.
6. Choose whether questions/options should be shuffled.
7. Choose result-release policy.
8. Save as Draft.

## 2. Prepare the Excel question file

- Use the official `.xlsx` template downloaded from the admin panel.
- Row 1 must contain the column headers.
- Start questions from row 2.
- Required columns A–F: question, four options and correct answer.
- Optional columns G–H: explanation and tag.
- Accepted answer formats: `A/B/C/D`, `ক/খ/গ/ঘ`, or `1/2/3/4`.
- Do not merge cells in the question rows.
- Keep one question per row.

## 3. Import questions

1. Open the draft exam and choose **Import Excel**.
2. Upload the `.xlsx` file.
3. Review total rows, valid rows and invalid rows.
4. Fix the listed Excel row/column errors and upload again if necessary.
5. Preview several questions to verify Bengali text and option mapping.
6. Confirm import.
7. Review questions in the question editor before publishing.

## 4. Publish and monitor

- Check title, schedule, duration, total question count and marks.
- Confirm the correct answers and negative marking.
- Publish the exam.
- Monitor participant count and active attempts from the admin dashboard.
- Avoid editing a published exam after students have started. Use a new version if a correction is necessary.

## 5. Release results and export

- Confirm the configured result-release time.
- Review score distribution, average score and most-missed questions.
- Check the official merit list.
- Export the result/merit list to `.xlsx` for record keeping.

## 6. Incident handling

- **Exam schedule mistake before start:** edit the draft/published schedule and notify students.
- **Exam issue after attempts begin:** do not silently edit questions. Pause/cancel under an approved policy, preserve attempt records and create a replacement exam if needed.
- **Student reports lost connection:** inspect the attempt's last server-saved draft and timestamps; do not manually alter marks without an audit record.
- **Incorrect answer key discovered after submission:** use a documented correction/regrading process and retain the original audit trail.
- **Unexpected server outage:** follow the approved interruption policy; do not promise automatic recovery until the attempt data has been checked.

## 7. Security reminders

- Never share admin credentials.
- Do not export or share student phone numbers unnecessarily.
- Do not send answer keys in public groups before result release.
- Use individual staff accounts; do not share one admin login.
- Report suspicious access or unexpected result changes immediately.
