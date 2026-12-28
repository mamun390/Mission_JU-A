-- A package can include every other package: a student approved in it can take
-- the exams of all packages (used by "Mission JU-A Unit Combine Preparation").
ALTER TABLE public.exam_packages
  ADD COLUMN IF NOT EXISTS includes_all_packages BOOLEAN NOT NULL DEFAULT false;

-- start_or_resume_attempt as it is live (this also records its null check on the
-- live window, which was added outside the migrations), with one change: the
-- package check also accepts an approved enrollment in a package that includes
-- all packages.
CREATE OR REPLACE FUNCTION public.start_or_resume_attempt(
  p_exam_id UUID,
  p_user_id UUID,
  p_mode public.attempt_type
)
RETURNS JSONB
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_user RECORD;
  v_exam RECORD;
  v_now TIMESTAMPTZ := now();
  v_existing RECORD;
  v_question_count INT;
  v_total_marks NUMERIC(8,2);
  v_expires_at TIMESTAMPTZ;
  v_attempt_id UUID;
  v_q RECORD;
  v_display_order INT := 0;
  v_keys TEXT[];
  v_orig_to_text JSONB;
  v_options_snapshot JSONB;
  v_new_correct CHAR(1);
  v_idx INT;
  v_effective_mode public.attempt_type;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext(p_exam_id::text || ':' || p_user_id::text));

  SELECT id, role, is_blocked INTO v_user
  FROM public.users
  WHERE id = p_user_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'UNAUTHENTICATED', 'status', 401);
  END IF;

  IF v_user.is_blocked THEN
    RETURN jsonb_build_object('error', 'ACCOUNT_BLOCKED', 'status', 403);
  END IF;

  SELECT * INTO v_exam
  FROM public.exams
  WHERE id = p_exam_id;

  IF NOT FOUND OR v_exam.status <> 'PUBLISHED' THEN
    RETURN jsonb_build_object('error', 'EXAM_NOT_FOUND', 'status', 404);
  END IF;

  IF v_exam.exam_mode <> 'FREE_GUEST' AND v_exam.package_id IS NOT NULL AND v_user.role = 'STUDENT' THEN
    -- Approved in the exam's own package, or in a package that includes all packages.
    IF NOT EXISTS (
      SELECT 1
      FROM public.package_enrollments pe
      JOIN public.exam_packages pkg ON pkg.id = pe.package_id
      WHERE pe.user_id = p_user_id
        AND pe.status = 'APPROVED'
        AND (pe.package_id = v_exam.package_id OR pkg.includes_all_packages)
    ) THEN
      RETURN jsonb_build_object('error', 'PACKAGE_APPROVAL_REQUIRED', 'status', 403);
    END IF;
  END IF;

  IF v_exam.exam_mode = 'SELF_TEST' OR v_exam.exam_mode = 'FREE_GUEST' THEN
    v_effective_mode := 'PRACTICE';
  ELSE
    IF v_exam.live_start_at IS NULL OR v_exam.live_end_at IS NULL THEN
      RETURN jsonb_build_object('error', 'EXAM_NOT_STARTED', 'status', 400);
    END IF;
    v_effective_mode := p_mode;
    IF v_effective_mode = 'OFFICIAL_LIVE' THEN
      IF v_now < v_exam.live_start_at THEN
        RETURN jsonb_build_object('error', 'EXAM_NOT_STARTED', 'status', 400);
      END IF;
      IF v_now > v_exam.live_end_at THEN
        RETURN jsonb_build_object('error', 'EXAM_WINDOW_CLOSED', 'status', 410);
      END IF;
    ELSE
      IF v_now <= v_exam.live_end_at THEN
        RETURN jsonb_build_object('error', 'PRACTICE_NOT_OPEN_YET', 'status', 400);
      END IF;
    END IF;
  END IF;

  SELECT * INTO v_existing
  FROM public.exam_attempts
  WHERE exam_id = p_exam_id
    AND user_id = p_user_id
    AND attempt_type = v_effective_mode
  ORDER BY created_at DESC
  LIMIT 1;

  IF FOUND THEN
    IF v_existing.status = 'IN_PROGRESS' THEN
      IF v_now <= v_existing.expires_at THEN
        RETURN jsonb_build_object(
          'attemptId', v_existing.id,
          'resumed', true
        );
      ELSE
        PERFORM public.grade_and_submit_attempt(v_existing.id, p_user_id, '[]'::jsonb, 'auto-expire-' || v_existing.id::text, true);
        IF v_effective_mode = 'OFFICIAL_LIVE' THEN
          RETURN jsonb_build_object('error', 'OFFICIAL_ATTEMPT_ALREADY_USED', 'status', 409, 'attemptId', v_existing.id);
        END IF;
      END IF;
    ELSIF v_effective_mode = 'OFFICIAL_LIVE' THEN
      RETURN jsonb_build_object('error', 'OFFICIAL_ATTEMPT_ALREADY_USED', 'status', 409, 'attemptId', v_existing.id);
    END IF;
  END IF;

  SELECT COUNT(*) INTO v_question_count
  FROM public.questions
  WHERE exam_id = p_exam_id;

  IF v_question_count = 0 THEN
    RETURN jsonb_build_object('error', 'NO_QUESTIONS', 'status', 400);
  END IF;

  v_total_marks := ROUND((v_question_count * v_exam.marks_per_question)::numeric, 2);

  IF v_effective_mode = 'OFFICIAL_LIVE' THEN
    v_expires_at := LEAST(v_now + make_interval(mins => v_exam.duration_minutes), v_exam.live_end_at);
  ELSE
    v_expires_at := v_now + make_interval(mins => v_exam.duration_minutes);
  END IF;

  INSERT INTO public.exam_attempts (
    exam_id, user_id, attempt_type, status, started_at, expires_at, total_marks
  ) VALUES (
    p_exam_id, p_user_id, v_effective_mode, 'IN_PROGRESS', v_now, v_expires_at, v_total_marks
  )
  RETURNING id INTO v_attempt_id;

  FOR v_q IN
    SELECT *
    FROM public.questions
    WHERE exam_id = p_exam_id
    ORDER BY
      CASE WHEN v_exam.shuffle_questions THEN random() ELSE 0 END,
      sort_order ASC
  LOOP
    v_display_order := v_display_order + 1;

    IF v_exam.shuffle_options THEN
      SELECT array_agg(k ORDER BY random()) INTO v_keys
      FROM unnest(ARRAY['A', 'B', 'C', 'D']) AS k;
    ELSE
      v_keys := ARRAY['A', 'B', 'C', 'D'];
    END IF;

    v_orig_to_text := jsonb_build_object(
      'A', v_q.option_a,
      'B', v_q.option_b,
      'C', v_q.option_c,
      'D', v_q.option_d
    );

    v_options_snapshot := jsonb_build_array(
      jsonb_build_object('key', 'A', 'text', v_orig_to_text ->> v_keys[1]),
      jsonb_build_object('key', 'B', 'text', v_orig_to_text ->> v_keys[2]),
      jsonb_build_object('key', 'C', 'text', v_orig_to_text ->> v_keys[3]),
      jsonb_build_object('key', 'D', 'text', v_orig_to_text ->> v_keys[4])
    );

    v_new_correct := 'A';
    FOR v_idx IN 1..4 LOOP
      IF v_keys[v_idx] = v_q.correct_option THEN
        v_new_correct := (ARRAY['A', 'B', 'C', 'D'])[v_idx];
      END IF;
    END LOOP;

    INSERT INTO public.attempt_question_snapshots (
      attempt_id,
      question_id,
      display_order,
      option_order,
      question_text_snapshot,
      options_snapshot,
      correct_option_snapshot,
      explanation_snapshot,
      tag_snapshot,
      image_url_snapshot
    ) VALUES (
      v_attempt_id,
      v_q.id,
      v_display_order,
      to_jsonb(v_keys),
      v_q.question_text,
      v_options_snapshot,
      v_new_correct,
      v_q.explanation,
      v_q.tag,
      v_q.image_url
    );
  END LOOP;

  RETURN jsonb_build_object(
    'attemptId', v_attempt_id,
    'resumed', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.start_or_resume_attempt(UUID, UUID, public.attempt_type) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.start_or_resume_attempt(UUID, UUID, public.attempt_type) TO service_role;
