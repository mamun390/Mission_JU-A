-- Mission_JU-A: Student profile/password vault fields + nullable draft exam schedules

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS encrypted_password TEXT NULL,
  ADD COLUMN IF NOT EXISTS college_name VARCHAR(200) NULL,
  ADD COLUMN IF NOT EXISTS hsc_batch VARCHAR(40) NULL,
  ADD COLUMN IF NOT EXISTS guardian_phone VARCHAR(24) NULL,
  ADD COLUMN IF NOT EXISTS address TEXT NULL;

-- Allow DRAFT exams to be saved without dates until Admin schedules them
ALTER TABLE public.exams
  ALTER COLUMN live_start_at DROP NOT NULL,
  ALTER COLUMN live_end_at DROP NOT NULL;

DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_exams_live_window'
  ) THEN
    ALTER TABLE public.exams DROP CONSTRAINT chk_exams_live_window;
  END IF;
END $$;

ALTER TABLE public.exams
  ADD CONSTRAINT chk_exams_live_window CHECK (
    (live_start_at IS NULL AND live_end_at IS NULL)
    OR (live_start_at IS NOT NULL AND live_end_at IS NOT NULL AND live_end_at > live_start_at)
  );

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_exams_schedule_pair'
  ) THEN
    ALTER TABLE public.exams ADD CONSTRAINT chk_exams_schedule_pair CHECK ((live_start_at IS NULL) = (live_end_at IS NULL));
  END IF;
END $$;
