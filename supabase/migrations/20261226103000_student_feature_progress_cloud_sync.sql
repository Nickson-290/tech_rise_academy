-- Private, per-learner cloud progress for features outside the daily classroom.
create table if not exists public.student_feature_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  feature_key text not null check (feature_key in ('coding-lab-projects','skills-check','community-challenge','ai-tutor-progress')),
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, feature_key),
  constraint student_feature_progress_payload_object check (jsonb_typeof(payload) = 'object')
);
alter table public.student_feature_progress enable row level security;
revoke all on public.student_feature_progress from anon, authenticated;
grant select, insert, update, delete on public.student_feature_progress to authenticated;
create policy "Learners read their own feature progress"
on public.student_feature_progress for select to authenticated
using ((select auth.uid()) = user_id);
create policy "Learners save their own feature progress"
on public.student_feature_progress for insert to authenticated
with check ((select auth.uid()) = user_id);
create policy "Learners update their own feature progress"
on public.student_feature_progress for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
create policy "Learners delete their own feature progress"
on public.student_feature_progress for delete to authenticated
using ((select auth.uid()) = user_id);
