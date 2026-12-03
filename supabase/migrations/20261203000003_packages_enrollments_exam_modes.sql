-- Mission_JU-A: Exam Packages, Student IDs, Enrollments, Site Settings & Exam Modes

CREATE SEQUENCE IF NOT EXISTS public.student_code_seq START WITH 1001 INCREMENT BY 1;

DO $$ BEGIN
  CREATE TYPE public.enrollment_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.exam_mode AS ENUM ('SCHEDULED_LIVE', 'SELF_TEST', 'FREE_GUEST');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 1. Add student_code to users
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS student_code VARCHAR(24);

UPDATE public.users
SET student_code = 'JUA-' || nextval('public.student_code_seq')::text
WHERE student_code IS NULL;

ALTER TABLE public.users
  ALTER COLUMN student_code SET DEFAULT ('JUA-' || nextval('public.student_code_seq')::text);

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'uq_users_student_code'
  ) THEN
    ALTER TABLE public.users ADD CONSTRAINT uq_users_student_code UNIQUE (student_code);
  END IF;
END $$;

-- 2. Site settings (e.g., WhatsApp payment number)
CREATE TABLE IF NOT EXISTS public.site_settings (
  key VARCHAR(80) PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.site_settings (key, value)
VALUES ('whatsapp_number', '')
ON CONFLICT (key) DO NOTHING;

-- 3. Exam Packages
CREATE TABLE IF NOT EXISTS public.exam_packages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(200) NOT NULL,
  slug VARCHAR(220) NOT NULL UNIQUE,
  prep_focus VARCHAR(200) NOT NULL,
  subjects TEXT NOT NULL,
  planned_exam_count INT NOT NULL DEFAULT 10,
  price_bdt NUMERIC(10,2) NOT NULL DEFAULT 0,
  description TEXT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 0,
  created_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_package_exam_count CHECK (planned_exam_count >= 1),
  CONSTRAINT chk_package_price CHECK (price_bdt >= 0)
);

CREATE INDEX IF NOT EXISTS idx_exam_packages_active ON public.exam_packages (is_active, sort_order, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_exam_packages_created_by ON public.exam_packages (created_by);

-- 4. Package Enrollments
CREATE TABLE IF NOT EXISTS public.package_enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  package_id UUID NOT NULL REFERENCES public.exam_packages(id) ON DELETE CASCADE,
  status public.enrollment_status NOT NULL DEFAULT 'PENDING',
  payment_note TEXT NULL,
  approved_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_user_package_enrollment UNIQUE (user_id, package_id)
);

CREATE INDEX IF NOT EXISTS idx_enrollments_status ON public.package_enrollments (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_enrollments_package_id ON public.package_enrollments (package_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_user_id ON public.package_enrollments (user_id);

-- 5. Extend exams with exam_mode and package_id
ALTER TABLE public.exams
  ADD COLUMN IF NOT EXISTS exam_mode public.exam_mode NOT NULL DEFAULT 'SCHEDULED_LIVE',
  ADD COLUMN IF NOT EXISTS package_id UUID NULL REFERENCES public.exam_packages(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_exams_package_id ON public.exams (package_id);
CREATE INDEX IF NOT EXISTS idx_exams_mode_status ON public.exams (exam_mode, status);

-- 6. Guest exam attempts (for FREE_GUEST exams without login)
CREATE TABLE IF NOT EXISTS public.guest_exam_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  guest_name VARCHAR(120) NULL,
  status public.attempt_status NOT NULL DEFAULT 'IN_PROGRESS',
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  submitted_at TIMESTAMPTZ NULL,
  correct_count INT NULL,
  wrong_count INT NULL,
  skipped_count INT NULL,
  final_score NUMERIC(8,2) NULL,
  total_marks NUMERIC(8,2) NOT NULL,
  snapshot_payload JSONB NOT NULL,
  answers_payload JSONB NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_guest_attempts_exam_id ON public.guest_exam_attempts (exam_id, created_at DESC);

-- Triggers
CREATE OR REPLACE TRIGGER trg_site_settings_updated_at BEFORE UPDATE ON public.site_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE OR REPLACE TRIGGER trg_exam_packages_updated_at BEFORE UPDATE ON public.exam_packages FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE OR REPLACE TRIGGER trg_package_enrollments_updated_at BEFORE UPDATE ON public.package_enrollments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- RLS + Privileges
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.package_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guest_exam_attempts ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE
  public.site_settings,
  public.exam_packages,
  public.package_enrollments,
  public.guest_exam_attempts
FROM anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.site_settings,
  public.exam_packages,
  public.package_enrollments,
  public.guest_exam_attempts
TO service_role;

GRANT USAGE, SELECT ON SEQUENCE public.student_code_seq TO service_role;
