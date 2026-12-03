-- Transactional RPC functions for Mission_JU-A
-- Callable only by service_role from Next.js server routes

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
BEGIN
  -- Lock per user+exam to prevent race conditions
  PERFORM pg_advisory_xact_lock(hashtext(p_exam_id::text || ':' || p_user_id::text));

  SELECT id, is_blocked INTO v_user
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

  IF p_mode = 'OFFICIAL_LIVE' THEN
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

  -- Check for an existing active attempt of this mode
  SELECT * INTO v_existing
  FROM public.exam_attempts
  WHERE exam_id = p_exam_id
    AND user_id = p_user_id
    AND attempt_type = p_mode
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
        -- Auto-finalize expired active attempt
        PERFORM public.grade_and_submit_attempt(v_existing.id, p_user_id, '[]'::jsonb, 'auto-expire-' || v_existing.id::text, true);
        IF p_mode = 'OFFICIAL_LIVE' THEN
          RETURN jsonb_build_object('error', 'OFFICIAL_ATTEMPT_ALREADY_USED', 'status', 409, 'attemptId', v_existing.id);
        END IF;
      END IF;
    ELSIF p_mode = 'OFFICIAL_LIVE' THEN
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

  IF p_mode = 'OFFICIAL_LIVE' THEN
    v_expires_at := LEAST(v_now + make_interval(mins => v_exam.duration_minutes), v_exam.live_end_at);
  ELSE
    v_expires_at := v_now + make_interval(mins => v_exam.duration_minutes);
  END IF;

  INSERT INTO public.exam_attempts (
    exam_id, user_id, attempt_type, status, started_at, expires_at, total_marks
  ) VALUES (
    p_exam_id, p_user_id, p_mode, 'IN_PROGRESS', v_now, v_expires_at, v_total_marks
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


CREATE OR REPLACE FUNCTION public.grade_and_submit_attempt(
  p_attempt_id UUID,
  p_user_id UUID,
  p_answers JSONB DEFAULT '[]'::jsonb,
  p_idempotency_key TEXT DEFAULT NULL,
  p_is_auto BOOLEAN DEFAULT false
)
RETURNS JSONB
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_attempt RECORD;
  v_exam RECORD;
  v_now TIMESTAMPTZ := now();
  v_grace_seconds INT := 15;
  v_item JSONB;
  v_q_id UUID;
  v_sel CHAR(1);
  v_snap RECORD;
  v_ans RECORD;
  v_correct INT := 0;
  v_wrong INT := 0;
  v_skipped INT := 0;
  v_score NUMERIC(8,2) := 0;
  v_awarded NUMERIC(8,2);
  v_is_correct BOOLEAN;
  v_final_status public.attempt_status;
BEGIN
  SELECT * INTO v_attempt
  FROM public.exam_attempts
  WHERE id = p_attempt_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'ATTEMPT_NOT_FOUND', 'status', 404);
  END IF;

  IF v_attempt.user_id <> p_user_id THEN
    RETURN jsonb_build_object('error', 'FORBIDDEN', 'status', 403);
  END IF;

  -- Idempotent return if already finalized
  IF v_attempt.status IN ('SUBMITTED', 'AUTO_SUBMITTED') THEN
    RETURN jsonb_build_object(
      'attemptId', v_attempt.id,
      'status', v_attempt.status,
      'score', v_attempt.final_score,
      'totalMarks', v_attempt.total_marks,
      'correct', v_attempt.correct_count,
      'wrong', v_attempt.wrong_count,
      'skipped', v_attempt.skipped_count,
      'submittedAt', v_attempt.submitted_at,
      'alreadySubmitted', true
    );
  END IF;

  IF v_attempt.status <> 'IN_PROGRESS' THEN
    RETURN jsonb_build_object('error', 'ATTEMPT_NOT_ACTIVE', 'status', 409);
  END IF;

  SELECT * INTO v_exam
  FROM public.exams
  WHERE id = v_attempt.exam_id;

  -- Accept final answer payload if within expiry + grace window
  IF jsonb_typeof(p_answers) = 'array' AND v_now <= (v_attempt.expires_at + make_interval(secs => v_grace_seconds)) THEN
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_answers)
    LOOP
      v_q_id := (v_item ->> 'questionId')::uuid;
      v_sel := NULLIF(upper(trim(COALESCE(v_item ->> 'selectedOption', ''))), '');

      IF v_sel IS NOT NULL AND v_sel NOT IN ('A', 'B', 'C', 'D') THEN
        v_sel := NULL;
      END IF;

      -- Ensure question belongs to attempt's frozen snapshots
      IF EXISTS (
        SELECT 1 FROM public.attempt_question_snapshots
        WHERE attempt_id = p_attempt_id AND question_id = v_q_id
      ) THEN
        INSERT INTO public.attempt_answers (attempt_id, question_id, selected_option)
        VALUES (p_attempt_id, v_q_id, v_sel)
        ON CONFLICT (attempt_id, question_id)
        DO UPDATE SET selected_option = EXCLUDED.selected_option;
      END IF;
    END LOOP;
  END IF;

  -- Grade each frozen question
  FOR v_snap IN
    SELECT s.question_id, s.correct_option_snapshot
    FROM public.attempt_question_snapshots s
    WHERE s.attempt_id = p_attempt_id
  LOOP
    SELECT * INTO v_ans
    FROM public.attempt_answers
    WHERE attempt_id = p_attempt_id AND question_id = v_snap.question_id;

    IF NOT FOUND OR v_ans.selected_option IS NULL THEN
      v_skipped := v_skipped + 1;
      v_is_correct := NULL;
      v_awarded := 0;
    ELSIF v_ans.selected_option = v_snap.correct_option_snapshot THEN
      v_correct := v_correct + 1;
      v_is_correct := true;
      v_awarded := v_exam.marks_per_question;
      v_score := v_score + v_awarded;
    ELSE
      v_wrong := v_wrong + 1;
      v_is_correct := false;
      IF v_exam.negative_marking_enabled THEN
        v_awarded := -1 * v_exam.negative_mark_value;
      ELSE
        v_awarded := 0;
      END IF;
      v_score := v_score + v_awarded;
    END IF;

    INSERT INTO public.attempt_answers (
      attempt_id, question_id, selected_option, is_marked_for_review, is_correct, awarded_marks
    ) VALUES (
      p_attempt_id,
      v_snap.question_id,
      CASE WHEN FOUND THEN v_ans.selected_option ELSE NULL END,
      CASE WHEN FOUND THEN v_ans.is_marked_for_review ELSE false END,
      v_is_correct,
      v_awarded
    )
    ON CONFLICT (attempt_id, question_id)
    DO UPDATE SET
      is_correct = EXCLUDED.is_correct,
      awarded_marks = EXCLUDED.awarded_marks;
  END LOOP;

  v_score := ROUND(v_score, 2);

  IF p_is_auto OR v_now > v_attempt.expires_at THEN
    v_final_status := 'AUTO_SUBMITTED';
  ELSE
    v_final_status := 'SUBMITTED';
  END IF;

  UPDATE public.exam_attempts
  SET
    status = v_final_status,
    submitted_at = LEAST(v_now, v_attempt.expires_at),
    correct_count = v_correct,
    wrong_count = v_wrong,
    skipped_count = v_skipped,
    final_score = v_score,
    submit_idempotency_key = COALESCE(p_idempotency_key, submit_idempotency_key)
  WHERE id = p_attempt_id;

  RETURN jsonb_build_object(
    'attemptId', p_attempt_id,
    'status', v_final_status,
    'score', v_score,
    'totalMarks', v_attempt.total_marks,
    'correct', v_correct,
    'wrong', v_wrong,
    'skipped', v_skipped,
    'submittedAt', LEAST(v_now, v_attempt.expires_at),
    'alreadySubmitted', false
  );
END;
$$;


CREATE OR REPLACE FUNCTION public.confirm_excel_import(
  p_exam_id UUID,
  p_uploaded_by UUID,
  p_filename TEXT,
  p_total_rows INT,
  p_valid_rows INT,
  p_error_rows INT,
  p_questions JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_exam RECORD;
  v_has_attempts BOOLEAN;
  v_next_order INT;
  v_item JSONB;
  v_inserted INT := 0;
BEGIN
  SELECT * INTO v_exam
  FROM public.exams
  WHERE id = p_exam_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'EXAM_NOT_FOUND', 'status', 404);
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.exam_attempts WHERE exam_id = p_exam_id
  ) INTO v_has_attempts;

  IF v_has_attempts THEN
    RETURN jsonb_build_object('error', 'EXAM_HAS_ATTEMPTS', 'status', 409);
  END IF;

  SELECT COALESCE(MAX(sort_order), 0) INTO v_next_order
  FROM public.questions
  WHERE exam_id = p_exam_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_questions)
  LOOP
    v_next_order := v_next_order + 1;
    v_inserted := v_inserted + 1;

    INSERT INTO public.questions (
      exam_id,
      question_text,
      option_a,
      option_b,
      option_c,
      option_d,
      correct_option,
      explanation,
      tag,
      image_url,
      sort_order
    ) VALUES (
      p_exam_id,
      v_item ->> 'questionText',
      v_item ->> 'optionA',
      v_item ->> 'optionB',
      v_item ->> 'optionC',
      v_item ->> 'optionD',
      v_item ->> 'correctOption',
      NULLIF(v_item ->> 'explanation', ''),
      NULLIF(v_item ->> 'tag', ''),
      NULLIF(v_item ->> 'imageUrl', ''),
      v_next_order
    );
  END LOOP;

  INSERT INTO public.exam_imports (
    exam_id, uploaded_by, original_filename, total_rows, valid_rows, error_rows
  ) VALUES (
    p_exam_id, p_uploaded_by, p_filename, p_total_rows, p_valid_rows, p_error_rows
  );

  INSERT INTO public.audit_logs (
    actor_user_id, action, entity_type, entity_id, metadata
  ) VALUES (
    p_uploaded_by,
    'IMPORT_QUESTIONS_EXCEL',
    'exam',
    p_exam_id,
    jsonb_build_object('filename', p_filename, 'inserted', v_inserted, 'totalRows', p_total_rows)
  );

  RETURN jsonb_build_object('inserted', v_inserted);
END;
$$;

REVOKE ALL ON FUNCTION public.start_or_resume_attempt(UUID, UUID, public.attempt_type) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.grade_and_submit_attempt(UUID, UUID, JSONB, TEXT, BOOLEAN) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.confirm_excel_import(UUID, UUID, TEXT, INT, INT, INT, JSONB) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.start_or_resume_attempt(UUID, UUID, public.attempt_type) TO service_role;
GRANT EXECUTE ON FUNCTION public.grade_and_submit_attempt(UUID, UUID, JSONB, TEXT, BOOLEAN) TO service_role;
GRANT EXECUTE ON FUNCTION public.confirm_excel_import(UUID, UUID, TEXT, INT, INT, INT, JSONB) TO service_role;
