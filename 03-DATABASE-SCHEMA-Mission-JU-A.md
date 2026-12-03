# Database Schema — Mission_JU-A

**Version:** 1.0  
**Database:** PostgreSQL (Supabase recommended)

This is a focused exam-platform schema. It intentionally omits RemEdu's courses, lessons, enrollments, payments, universities, units CMS and class-progress tables.

## 1. Entity relationship overview

```mermaid
erDiagram
  USERS ||--o{ EXAM_ATTEMPTS : takes
  USERS ||--o{ AUDIT_LOGS : performs
  USERS ||--o{ EXAMS : creates
  EXAMS ||--o{ QUESTIONS : contains
  EXAMS ||--o{ EXAM_ATTEMPTS : receives
  EXAM_ATTEMPTS ||--o{ ATTEMPT_ANSWERS : stores
  EXAM_ATTEMPTS ||--o{ ATTEMPT_QUESTION_SNAPSHOTS : freezes
```

## 2. Enums

```sql
CREATE TYPE user_role AS ENUM ('STUDENT', 'INSTRUCTOR', 'ADMIN');
CREATE TYPE exam_status AS ENUM ('DRAFT', 'PUBLISHED', 'CANCELLED');
CREATE TYPE attempt_type AS ENUM ('OFFICIAL_LIVE', 'PRACTICE');
CREATE TYPE attempt_status AS ENUM ('IN_PROGRESS', 'SUBMITTED', 'AUTO_SUBMITTED', 'EXPIRED', 'VOIDED');
CREATE TYPE result_policy AS ENUM ('IMMEDIATE_AFTER_END', 'CUSTOM_TIME');
```

## 3. Tables

### 3.1 `users`

| Column | Type | Rules |
|---|---|---|
| id | UUID | PK, default `gen_random_uuid()` |
| name | VARCHAR(120) | NOT NULL |
| phone | VARCHAR(16) | UNIQUE, NOT NULL, normalized |
| password_hash | TEXT | NOT NULL |
| role | user_role | NOT NULL, default `STUDENT` |
| is_blocked | BOOLEAN | NOT NULL, default false |
| active_session_id | VARCHAR(64) | NULL |
| created_at | TIMESTAMPTZ | NOT NULL, default now() |
| updated_at | TIMESTAMPTZ | NOT NULL, default now() |

### 3.2 `exams`

| Column | Type | Rules |
|---|---|---|
| id | UUID | PK |
| title | VARCHAR(220) | NOT NULL |
| slug | VARCHAR(240) | UNIQUE, NOT NULL |
| description | TEXT | NULL |
| instructions | TEXT | NULL |
| syllabus | TEXT | NULL |
| category | VARCHAR(80) | NULL; e.g. Biology, Chemistry, Full Model Test |
| live_start_at | TIMESTAMPTZ | NOT NULL |
| live_end_at | TIMESTAMPTZ | NOT NULL |
| duration_minutes | INT | NOT NULL, > 0 |
| marks_per_question | NUMERIC(6,2) | NOT NULL, >= 0 |
| negative_marking_enabled | BOOLEAN | NOT NULL, default true |
| negative_mark_value | NUMERIC(6,2) | NOT NULL, default 0.25, >= 0 |
| shuffle_questions | BOOLEAN | NOT NULL, default false |
| shuffle_options | BOOLEAN | NOT NULL, default false |
| result_policy | result_policy | NOT NULL |
| result_release_at | TIMESTAMPTZ | NULL |
| status | exam_status | NOT NULL, default `DRAFT` |
| created_by | UUID | FK users |
| published_at | TIMESTAMPTZ | NULL |
| created_at | TIMESTAMPTZ | NOT NULL, default now() |
| updated_at | TIMESTAMPTZ | NOT NULL, default now() |

Constraint: `live_end_at > live_start_at`. For `CUSTOM_TIME`, `result_release_at` must be non-null.

### 3.3 `questions`

| Column | Type | Rules |
|---|---|---|
| id | UUID | PK |
| exam_id | UUID | FK exams ON DELETE CASCADE |
| question_text | TEXT | NOT NULL |
| option_a | TEXT | NOT NULL |
| option_b | TEXT | NOT NULL |
| option_c | TEXT | NOT NULL |
| option_d | TEXT | NOT NULL |
| correct_option | CHAR(1) | NOT NULL, CHECK A/B/C/D |
| explanation | TEXT | NULL |
| tag | VARCHAR(120) | NULL |
| image_url | TEXT | NULL; reserved |
| sort_order | INT | NOT NULL |
| created_at | TIMESTAMPTZ | NOT NULL, default now() |
| updated_at | TIMESTAMPTZ | NOT NULL, default now() |

Unique `(exam_id, sort_order)` is recommended.

### 3.4 `exam_attempts`

| Column | Type | Rules |
|---|---|---|
| id | UUID | PK |
| exam_id | UUID | FK exams |
| user_id | UUID | FK users |
| attempt_type | attempt_type | NOT NULL |
| status | attempt_status | NOT NULL |
| started_at | TIMESTAMPTZ | NOT NULL |
| expires_at | TIMESTAMPTZ | NOT NULL |
| submitted_at | TIMESTAMPTZ | NULL |
| correct_count | INT | NULL until finalized |
| wrong_count | INT | NULL until finalized |
| skipped_count | INT | NULL until finalized |
| final_score | NUMERIC(8,2) | NULL until finalized |
| total_marks | NUMERIC(8,2) | NOT NULL |
| draft_updated_at | TIMESTAMPTZ | NULL |
| created_at | TIMESTAMPTZ | NOT NULL, default now() |

### 3.5 `attempt_question_snapshots`

Stores the exact order and option mapping shown to a student, protecting old attempts from later edits and shuffle differences.

| Column | Type | Rules |
|---|---|---|
| id | UUID | PK |
| attempt_id | UUID | FK exam_attempts ON DELETE CASCADE |
| question_id | UUID | FK questions |
| display_order | INT | NOT NULL |
| option_order | JSONB | NOT NULL; e.g. `["C","A","D","B"]` |
| question_text_snapshot | TEXT | NOT NULL |
| options_snapshot | JSONB | NOT NULL; displayed labels mapped to option text |
| correct_option_snapshot | CHAR(1) | NOT NULL; server-only |
| explanation_snapshot | TEXT | NULL; server-only |
| tag_snapshot | VARCHAR(120) | NULL |
| image_url_snapshot | TEXT | NULL |

Unique `(attempt_id, question_id)` and `(attempt_id, display_order)`.

### 3.6 `attempt_answers`

| Column | Type | Rules |
|---|---|---|
| id | UUID | PK |
| attempt_id | UUID | FK exam_attempts ON DELETE CASCADE |
| question_id | UUID | FK questions |
| selected_option | CHAR(1) | NULL; displayed option label |
| is_marked_for_review | BOOLEAN | NOT NULL, default false |
| is_correct | BOOLEAN | NULL until graded |
| awarded_marks | NUMERIC(8,2) | NULL until graded |
| updated_at | TIMESTAMPTZ | NOT NULL, default now() |

Unique `(attempt_id, question_id)`.

### 3.7 `exam_imports`

Tracks Excel upload history.

- `id UUID PK`
- `exam_id UUID FK`
- `uploaded_by UUID FK users`
- `original_filename TEXT`
- `total_rows INT`
- `valid_rows INT`
- `error_rows INT`
- `created_at TIMESTAMPTZ`

Do not store uploaded files permanently unless there is a clear audit requirement. If retained, use private object storage and access controls.

### 3.8 `audit_logs`

- `id UUID PK`
- `actor_user_id UUID FK users NULL`
- `action VARCHAR(100) NOT NULL`
- `entity_type VARCHAR(80) NOT NULL`
- `entity_id UUID NULL`
- `metadata JSONB NULL` (exclude secrets and answer keys)
- `created_at TIMESTAMPTZ NOT NULL`

## 4. Critical indexes and constraints

```sql
CREATE INDEX idx_exams_schedule ON exams (status, live_start_at, live_end_at);
CREATE INDEX idx_questions_exam_order ON questions (exam_id, sort_order);
CREATE INDEX idx_attempts_user_history ON exam_attempts (user_id, created_at DESC);
CREATE INDEX idx_attempts_exam_status ON exam_attempts (exam_id, status);
CREATE INDEX idx_official_leaderboard
  ON exam_attempts (exam_id, final_score DESC, submitted_at ASC)
  WHERE attempt_type = 'OFFICIAL_LIVE'
    AND status IN ('SUBMITTED', 'AUTO_SUBMITTED');

CREATE UNIQUE INDEX uq_one_official_attempt_per_student
  ON exam_attempts (exam_id, user_id)
  WHERE attempt_type = 'OFFICIAL_LIVE';

CREATE UNIQUE INDEX uq_attempt_question
  ON attempt_answers (attempt_id, question_id);
```

## 5. Data integrity rules

1. Official attempt uniqueness must be enforced in the database, not only in application code.
2. An attempt must only contain questions belonging to its exam.
3. Snapshot rows are created transactionally with attempt creation.
4. Correct answers and explanations are server-only until the result policy allows release.
5. A submitted attempt is immutable except for explicitly audited administrative correction.
6. Practice attempts never participate in the official leaderboard.
7. All timestamps are stored as `TIMESTAMPTZ` in UTC; UI displays Bangladesh time (`Asia/Dhaka`).
8. Phone numbers are normalized before uniqueness checks.
9. Admin deletion of exams with attempts should be blocked; use cancellation/archival instead.
