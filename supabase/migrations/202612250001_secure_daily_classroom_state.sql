-- Harden the daily classroom state machine: one attempt per day, immutable marks, and derived progression status.
create or replace function public.techrise_guard_daily_lesson()
returns trigger language plpgsql set search_path = ''
as $$
declare expected_day integer;
begin
  if tg_op = 'INSERT' then
    if new.user_id <> (select auth.uid()) then raise exception 'You can only create your own lesson record.'; end if;
    if new.lesson_date <> (now() at time zone 'utc')::date then raise exception 'A lesson can only be started for today.'; end if;
    select min(n) into expected_day
      from generate_series(0,83) as n
      where not exists (
        select 1 from public.student_daily_lessons l
        where l.user_id = new.user_id and l.day_index = n and l.status = 'completed'
      );
    if expected_day is null then expected_day := 84; end if;
    if new.day_index <> expected_day then raise exception 'Complete the required lesson in sequence before opening another day.'; end if;
    if exists(select 1 from public.student_daily_lessons l where l.user_id = new.user_id and l.lesson_date = new.lesson_date) then
      raise exception 'Only one lesson may be attempted per day. Return tomorrow.';
    end if;
    new.quiz_score := null; new.quiz_passed := false; new.feedback_text := '';
    new.activity_path := ''; new.activity_score := null; new.activity_review := '';
    new.status := 'in_progress'; new.updated_at := now();
    return new;
  end if;
  if new.user_id <> old.user_id or new.day_index <> old.day_index or new.lesson_date <> old.lesson_date then
    raise exception 'The learner and lesson date cannot be changed.';
  end if;
  if old.status in ('quiz_failed','activity_failed','completed') then
    raise exception 'This daily attempt is locked. Return on the next day for a new attempt.';
  end if;
  if old.quiz_score is not null and new.quiz_score is distinct from old.quiz_score then raise exception 'The daily quiz can only be submitted once.'; end if;
  if old.activity_score is not null and new.activity_score is distinct from old.activity_score then raise exception 'The daily activity can only be assessed once.'; end if;
  if old.feedback_text <> '' and new.feedback_text is distinct from old.feedback_text then raise exception 'Published class feedback cannot be edited from this record.'; end if;
  if new.feedback_text <> '' and coalesce(new.quiz_score,0) < 8 then raise exception 'Pass the quiz before publishing class feedback.'; end if;
  if new.activity_score is not null then
    if coalesce(new.quiz_score,0) < 8 then raise exception 'Pass the quiz before submitting an activity.'; end if;
    if char_length(trim(new.feedback_text)) < 20 then raise exception 'Publish your class feedback before the activity can be marked.'; end if;
    if new.activity_path = '' then raise exception 'Upload your activity evidence before it can be assessed.'; end if;
  end if;
  new.quiz_passed := coalesce(new.quiz_score >= 8,false);
  if new.quiz_score is null then new.status := 'in_progress';
  elsif new.quiz_score < 8 then new.status := 'quiz_failed';
  elsif char_length(trim(new.feedback_text)) < 20 then new.status := 'feedback_pending';
  elsif new.activity_path = '' or new.activity_score is null then new.status := 'activity_pending';
  elsif new.activity_score < 7 then new.status := 'activity_failed';
  else new.status := 'completed';
  end if;
  new.updated_at := now();
  return new;
end;
$$;
