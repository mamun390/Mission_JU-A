-- Allow fractional marks with three decimals (e.g. 1.125 per question -> 80 x 1.125 = 90).
-- Before this, NUMERIC(6,2) rounded 1.125 to 1.13 and grading added 1.13 per correct answer.

ALTER TABLE public.exams
  ALTER COLUMN marks_per_question TYPE NUMERIC(6,3),
  ALTER COLUMN negative_mark_value TYPE NUMERIC(6,3);

ALTER TABLE public.attempt_answers
  ALTER COLUMN awarded_marks TYPE NUMERIC(8,3);

ALTER TABLE public.exam_attempts
  ALTER COLUMN final_score TYPE NUMERIC(10,3);

ALTER TABLE public.guest_exam_attempts
  ALTER COLUMN final_score TYPE NUMERIC(10,3);

-- Same function as in 20261203000002, with three-decimal score arithmetic.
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
  v_score NUMERIC(10,3) := 0;
  v_awarded NUMERIC(8,3);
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

  v_score := ROUND(v_score, 3);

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

REVOKE ALL ON FUNCTION public.grade_and_submit_attempt(UUID, UUID, JSONB, TEXT, BOOLEAN) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.grade_and_submit_attempt(UUID, UUID, JSONB, TEXT, BOOLEAN) TO service_role;
