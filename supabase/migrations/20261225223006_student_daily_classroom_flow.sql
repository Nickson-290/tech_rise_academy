-- Five-stage TechRise daily classroom: one lesson attempt per UTC day, public reflections, and private photo evidence.
create table if not exists public.student_daily_lessons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  day_index smallint not null check (day_index between 0 and 83),
  lesson_date date not null default (now() at time zone 'utc')::date,
  quiz_score smallint check (quiz_score between 0 and 10),
  quiz_passed boolean not null default false,
  feedback_text text not null default '' check (char_length(feedback_text) <= 700),
  activity_path text not null default '',
  activity_score smallint check (activity_score between 0 and 10),
  activity_review text not null default '' check (char_length(activity_review) <= 1000),
  status text not null default 'in_progress'
    check (status in ('in_progress','quiz_failed','feedback_pending','activity_pending','activity_failed','completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, lesson_date)
);
create index if not exists student_daily_lessons_user_day_idx
  on public.student_daily_lessons(user_id, day_index, lesson_date desc);
alter table public.student_daily_lessons enable row level security;
revoke all on public.student_daily_lessons from anon, authenticated;
grant select, insert, update on public.student_daily_lessons to authenticated;
create policy "Learners read their own daily lessons" on public.student_daily_lessons
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Learners create their own daily lesson" on public.student_daily_lessons
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Learners update their own daily lesson" on public.student_daily_lessons
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "TechRise moderators read daily lessons" on public.student_daily_lessons
  for select to authenticated using ((select coalesce(auth.jwt() -> 'app_metadata' ->> 'techrise_role','')) = 'moderator');

create or replace function public.techrise_guard_daily_lesson()
returns trigger language plpgsql set search_path = ''
as $$
declare expected_day integer;
begin
  if tg_op = 'INSERT' then
    if new.user_id <> (select auth.uid()) then raise exception 'You can only create your own lesson record.'; end if;
    if new.lesson_date <> (now() at time zone 'utc')::date then raise exception 'A lesson can only be started for today.'; end if;
    select min(n) into expected_day from generate_series(0,83) as n
      where not exists (select 1 from public.student_daily_lessons l
        where l.user_id = new.user_id and l.day_index = n and l.status = 'completed');
    if expected_day is null then expected_day := 84; end if;
    if new.day_index <> expected_day then raise exception 'Complete the required lesson in sequence before opening another day.'; end if;
    if exists(select 1 from public.student_daily_lessons l where l.user_id = new.user_id and l.lesson_date = new.lesson_date) then
      raise exception 'Only one lesson may be attempted per day. Return tomorrow.';
    end if;
    new.quiz_score := null; new.quiz_passed := false; new.feedback_text := '';
    new.activity_path := ''; new.activity_score := null; new.activity_review := '';
    new.status := 'in_progress'; new.updated_at := now(); return new;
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
  else new.status := 'completed'; end if;
  new.updated_at := now(); return new;
end;
$$;
create trigger techrise_guard_daily_lesson before insert or update on public.student_daily_lessons
for each row execute function public.techrise_guard_daily_lesson();

create table if not exists public.student_class_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  daily_lesson_id uuid not null references public.student_daily_lessons(id) on delete cascade,
  day_index smallint not null check (day_index between 0 and 83),
  public_nickname text not null check (char_length(public_nickname) between 2 and 40),
  feedback text not null check (char_length(feedback) between 20 and 700),
  status text not null default 'published' check (status in ('published','hidden')),
  created_at timestamptz not null default now(),
  unique(daily_lesson_id)
);
create index if not exists student_class_feedback_public_idx
  on public.student_class_feedback(status, created_at desc);
alter table public.student_class_feedback enable row level security;
revoke all on public.student_class_feedback from anon, authenticated;
grant select, insert on public.student_class_feedback to anon, authenticated;
grant update on public.student_class_feedback to authenticated;
create policy "Anyone can read published class feedback" on public.student_class_feedback
  for select to anon, authenticated using (status = 'published');
create policy "Learners publish their own class feedback" on public.student_class_feedback
  for insert to authenticated with check (
    user_id = (select auth.uid()) and exists (
      select 1 from public.student_daily_lessons l
      where l.id = daily_lesson_id and l.user_id = (select auth.uid())
        and l.day_index = day_index and l.quiz_passed = true
        and char_length(trim(l.feedback_text)) >= 20
    )
  );
create policy "TechRise moderators manage class feedback" on public.student_class_feedback
  for update to authenticated using (
    (select coalesce(auth.jwt() -> 'app_metadata' ->> 'techrise_role','')) = 'moderator'
  ) with check ((select coalesce(auth.jwt() -> 'app_metadata' ->> 'techrise_role','')) = 'moderator');

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('class-activity-evidence','class-activity-evidence',false,4194304,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=false,file_size_limit=4194304,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
create policy "Learners upload their own class evidence" on storage.objects
for insert to authenticated with check (
  bucket_id = 'class-activity-evidence' and (storage.foldername(name))[1] = (select auth.uid()::text)
);
create policy "Learners read their own class evidence" on storage.objects
for select to authenticated using (
  bucket_id = 'class-activity-evidence' and (storage.foldername(name))[1] = (select auth.uid()::text)
);
