-- Mission_JU-A initial PostgreSQL schema
-- Based on 03-DATABASE-SCHEMA-Mission-JU-A.md and 04-API-SPECIFICATION-Mission-JU-A.md

CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM ('STUDENT', 'INSTRUCTOR', 'ADMIN');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.exam_status AS ENUM ('DRAFT', 'PUBLISHED', 'CANCELLED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.attempt_type AS ENUM ('OFFICIAL_LIVE', 'PRACTICE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.attempt_status AS ENUM ('IN_PROGRESS', 'SUBMITTED', 'AUTO_SUBMITTED', 'EXPIRED', 'VOIDED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.result_policy AS ENUM ('IMMEDIATE_AFTER_END', 'CUSTOM_TIME');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(16) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role public.user_role NOT NULL DEFAULT 'STUDENT',
  is_blocked BOOLEAN NOT NULL DEFAULT false,
  active_session_id VARCHAR(64) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.exams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(220) NOT NULL,
  slug VARCHAR(240) NOT NULL UNIQUE,
  description TEXT NULL,
  instructions TEXT NULL,
  syllabus TEXT NULL,
  category VARCHAR(80) NULL,
  live_start_at TIMESTAMPTZ NOT NULL,
  live_end_at TIMESTAMPTZ NOT NULL,
  duration_minutes INT NOT NULL,
  marks_per_question NUMERIC(6,2) NOT NULL DEFAULT 1.00,
  negative_marking_enabled BOOLEAN NOT NULL DEFAULT true,
  negative_mark_value NUMERIC(6,2) NOT NULL DEFAULT 0.25,
  shuffle_questions BOOLEAN NOT NULL DEFAULT false,
  shuffle_options BOOLEAN NOT NULL DEFAULT false,
  result_policy public.result_policy NOT NULL DEFAULT 'IMMEDIATE_AFTER_END',
  result_release_at TIMESTAMPTZ NULL,
  status public.exam_status NOT NULL DEFAULT 'DRAFT',
  created_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  published_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_exams_live_window CHECK (live_end_at > live_start_at),
  CONSTRAINT chk_exams_duration CHECK (duration_minutes > 0),
  CONSTRAINT chk_exams_marks CHECK (marks_per_question >= 0),
  CONSTRAINT chk_exams_negative_mark CHECK (negative_mark_value >= 0),
  CONSTRAINT chk_exams_result_release CHECK (result_policy <> 'CUSTOM_TIME' OR result_release_at IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  option_a TEXT NOT NULL,
  option_b TEXT NOT NULL,
  option_c TEXT NOT NULL,
  option_d TEXT NOT NULL,
  correct_option CHAR(1) NOT NULL,
  explanation TEXT NULL,
  tag VARCHAR(120) NULL,
  image_url TEXT NULL,
  sort_order INT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_questions_correct_option CHECK (correct_option IN ('A', 'B', 'C', 'D')),
  CONSTRAINT uq_questions_exam_sort_order UNIQUE (exam_id, sort_order)
);

CREATE TABLE IF NOT EXISTS public.exam_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE RESTRICT,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  attempt_type public.attempt_type NOT NULL,
  status public.attempt_status NOT NULL DEFAULT 'IN_PROGRESS',
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  submitted_at TIMESTAMPTZ NULL,
  correct_count INT NULL,
  wrong_count INT NULL,
  skipped_count INT NULL,
  final_score NUMERIC(8,2) NULL,
  total_marks NUMERIC(8,2) NOT NULL,
  draft_revision INT NOT NULL DEFAULT 0,
  draft_updated_at TIMESTAMPTZ NULL,
  submit_idempotency_key VARCHAR(128) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.attempt_question_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES public.exam_attempts(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE RESTRICT,
  display_order INT NOT NULL,
  option_order JSONB NOT NULL,
  question_text_snapshot TEXT NOT NULL,
  options_snapshot JSONB NOT NULL,
  correct_option_snapshot CHAR(1) NOT NULL,
  explanation_snapshot TEXT NULL,
  tag_snapshot VARCHAR(120) NULL,
  image_url_snapshot TEXT NULL,
  CONSTRAINT chk_snapshot_correct_option CHECK (correct_option_snapshot IN ('A', 'B', 'C', 'D')),
  CONSTRAINT uq_snapshot_attempt_question UNIQUE (attempt_id, question_id),
  CONSTRAINT uq_snapshot_attempt_order UNIQUE (attempt_id, display_order)
);

CREATE TABLE IF NOT EXISTS public.attempt_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES public.exam_attempts(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE RESTRICT,
  selected_option CHAR(1) NULL,
  is_marked_for_review BOOLEAN NOT NULL DEFAULT false,
  is_correct BOOLEAN NULL,
  awarded_marks NUMERIC(8,2) NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_attempt_answers_selected CHECK (selected_option IS NULL OR selected_option IN ('A', 'B', 'C', 'D')),
  CONSTRAINT uq_attempt_question UNIQUE (attempt_id, question_id)
);

CREATE TABLE IF NOT EXISTS public.exam_imports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  uploaded_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  original_filename TEXT NOT NULL,
  total_rows INT NOT NULL,
  valid_rows INT NOT NULL,
  error_rows INT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(80) NOT NULL,
  entity_id UUID NULL,
  metadata JSONB NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(200) NOT NULL,
  body TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  starts_at TIMESTAMPTZ NULL,
  ends_at TIMESTAMPTZ NULL,
  created_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_exams_schedule ON public.exams (status, live_start_at, live_end_at);
CREATE INDEX IF NOT EXISTS idx_exams_created_by ON public.exams (created_by);
CREATE INDEX IF NOT EXISTS idx_questions_exam_order ON public.questions (exam_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_attempts_user_history ON public.exam_attempts (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_attempts_exam_status ON public.exam_attempts (exam_id, status);
CREATE INDEX IF NOT EXISTS idx_official_leaderboard
  ON public.exam_attempts (exam_id, final_score DESC, submitted_at ASC, id ASC)
  WHERE attempt_type = 'OFFICIAL_LIVE'
    AND status IN ('SUBMITTED', 'AUTO_SUBMITTED');

CREATE UNIQUE INDEX IF NOT EXISTS uq_one_official_attempt_per_student
  ON public.exam_attempts (exam_id, user_id)
  WHERE attempt_type = 'OFFICIAL_LIVE';

CREATE INDEX IF NOT EXISTS idx_snapshots_attempt_order ON public.attempt_question_snapshots (attempt_id, display_order);
CREATE INDEX IF NOT EXISTS idx_snapshots_question_id ON public.attempt_question_snapshots (question_id);
CREATE INDEX IF NOT EXISTS idx_attempt_answers_question_id ON public.attempt_answers (question_id);
CREATE INDEX IF NOT EXISTS idx_exam_imports_exam_id ON public.exam_imports (exam_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_exam_imports_uploaded_by ON public.exam_imports (uploaded_by);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON public.audit_logs (actor_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON public.audit_logs (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_notices_active ON public.notices (is_active, starts_at, ends_at);
CREATE INDEX IF NOT EXISTS idx_notices_created_by ON public.notices (created_by);

CREATE OR REPLACE TRIGGER trg_users_updated_at BEFORE UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE OR REPLACE TRIGGER trg_exams_updated_at BEFORE UPDATE ON public.exams FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE OR REPLACE TRIGGER trg_questions_updated_at BEFORE UPDATE ON public.questions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE OR REPLACE TRIGGER trg_attempt_answers_updated_at BEFORE UPDATE ON public.attempt_answers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE OR REPLACE TRIGGER trg_notices_updated_at BEFORE UPDATE ON public.notices FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attempt_question_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attempt_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_imports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE
  public.users,
  public.exams,
  public.questions,
  public.exam_attempts,
  public.attempt_question_snapshots,
  public.attempt_answers,
  public.exam_imports,
  public.audit_logs,
  public.notices
FROM anon, authenticated;

GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO service_role;
