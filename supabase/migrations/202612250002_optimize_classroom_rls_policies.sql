-- Combine learner/moderator read access and wrap JWT lookups in SELECT for efficient RLS evaluation.
drop policy if exists "Learners read their own daily lessons" on public.student_daily_lessons;
drop policy if exists "TechRise moderators read daily lessons" on public.student_daily_lessons;
create policy "Learners and moderators read daily lessons" on public.student_daily_lessons
for select to authenticated using (
  (select auth.uid()) = user_id or
  (select coalesce(auth.jwt() -> 'app_metadata' ->> 'techrise_role','')) = 'moderator'
);
drop policy if exists "TechRise moderators manage class feedback" on public.student_class_feedback;
create policy "TechRise moderators manage class feedback" on public.student_class_feedback
for update to authenticated using (
  (select coalesce(auth.jwt() -> 'app_metadata' ->> 'techrise_role','')) = 'moderator'
) with check (
  (select coalesce(auth.jwt() -> 'app_metadata' ->> 'techrise_role','')) = 'moderator'
);
