-- Daily curriculum mastery requires the AI lesson, a passing quiz and a submitted practical activity.
-- Community reflections are optional and do not block learner progression.
CREATE OR REPLACE FUNCTION public.techrise_guard_daily_lesson()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $function$
DECLARE expected_day integer;
BEGIN
  IF tg_op = 'INSERT' THEN
    IF new.user_id <> (SELECT auth.uid()) THEN RAISE EXCEPTION 'You can only create your own lesson record.'; END IF;
    IF new.lesson_date <> (now() AT TIME ZONE 'utc')::date THEN RAISE EXCEPTION 'A lesson can only be started for today.'; END IF;
    SELECT min(n) INTO expected_day
      FROM generate_series(0,83) AS n
      WHERE NOT EXISTS (
        SELECT 1 FROM public.student_daily_lessons l
        WHERE l.user_id = new.user_id AND l.day_index = n AND l.status = 'completed'
      );
    IF expected_day IS NULL THEN expected_day := 84; END IF;
    IF new.day_index <> expected_day THEN RAISE EXCEPTION 'Complete the required lesson in sequence before opening another day.'; END IF;
    IF EXISTS(SELECT 1 FROM public.student_daily_lessons l WHERE l.user_id = new.user_id AND l.lesson_date = new.lesson_date) THEN
      RAISE EXCEPTION 'Only one lesson may be attempted per day. Return tomorrow.';
    END IF;
    new.quiz_score := NULL;
    new.quiz_passed := false;
    new.feedback_text := '';
    new.activity_path := '';
    new.activity_score := NULL;
    new.activity_review := '';
    new.status := 'in_progress';
    new.updated_at := now();
    RETURN new;
  END IF;

  IF new.user_id <> old.user_id OR new.day_index <> old.day_index OR new.lesson_date <> old.lesson_date THEN
    RAISE EXCEPTION 'The learner and lesson date cannot be changed.';
  END IF;
  IF old.status IN ('quiz_failed','activity_failed','completed') THEN
    RAISE EXCEPTION 'This daily attempt is locked. Return on the next day for a new attempt.';
  END IF;
  IF old.quiz_score IS NOT NULL AND new.quiz_score IS DISTINCT FROM old.quiz_score THEN
    RAISE EXCEPTION 'The daily quiz can only be submitted once.';
  END IF;
  IF old.activity_score IS NOT NULL AND new.activity_score IS DISTINCT FROM old.activity_score THEN
    RAISE EXCEPTION 'The daily activity can only be assessed once.';
  END IF;
  IF old.feedback_text <> '' AND new.feedback_text IS DISTINCT FROM old.feedback_text THEN
    RAISE EXCEPTION 'Published class feedback cannot be edited from this record.';
  END IF;

  new.quiz_passed := COALESCE(new.quiz_score >= 8,false);
  IF new.quiz_score IS NULL THEN
    new.status := 'in_progress';
  ELSIF new.quiz_score < 8 THEN
    new.status := 'quiz_failed';
  ELSIF new.activity_score IS NULL THEN
    new.status := 'in_progress';
  ELSIF new.activity_score < 7 THEN
    new.status := 'activity_failed';
  ELSE
    new.status := 'completed';
  END IF;
  new.updated_at := now();
  RETURN new;
END;
$function$;

-- Re-evaluate existing passed quizzes under the activity-required completion rule.
UPDATE public.student_daily_lessons
SET updated_at = now()
WHERE quiz_score >= 8 AND status <> 'completed';
