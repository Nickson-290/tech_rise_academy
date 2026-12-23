-- TechRise moderator console and self-reported learning outcomes.
-- Moderator authorization must be set by a trusted administrator in auth.users.app_metadata.
create or replace function public.techrise_prepare_student_project()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  is_moderator boolean := coalesce(auth.jwt() -> 'app_metadata' ->> 'techrise_role', '') = 'moderator';
begin
  if tg_op = 'UPDATE' then
    new.owner_id := old.owner_id;
    new.created_at := old.created_at;
    if is_moderator then
      new.updated_at := now();
      if new.moderation_status = 'approved' then
        new.published_at := coalesce(new.published_at, now());
      else
        new.published_at := null;
        new.is_featured := false;
      end if;
      return new;
    end if;
    new.moderation_status := 'pending_review';
    new.moderator_note := '';
    new.is_featured := false;
    new.published_at := null;
  else
    new.moderation_status := 'pending_review';
    new.moderator_note := '';
    new.is_featured := false;
    new.published_at := null;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

alter table public.student_projects
  add column if not exists moderation_score smallint check (moderation_score between 0 and 100),
  add column if not exists reviewed_at timestamptz,
  add column if not exists reviewed_by uuid references auth.users(id) on delete set null;

drop policy if exists "TechRise moderators can view all projects" on public.student_projects;
create policy "TechRise moderators can view all projects"
  on public.student_projects for select to authenticated
  using ((select coalesce(auth.jwt() -> 'app_metadata' ->> 'techrise_role', '')) = 'moderator');

drop policy if exists "TechRise moderators can update projects" on public.student_projects;
create policy "TechRise moderators can update projects"
  on public.student_projects for update to authenticated
  using ((select coalesce(auth.jwt() -> 'app_metadata' ->> 'techrise_role', '')) = 'moderator')
  with check ((select coalesce(auth.jwt() -> 'app_metadata' ->> 'techrise_role', '')) = 'moderator');

create table if not exists public.student_learning_outcomes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  baseline_confidence smallint not null check (baseline_confidence between 1 and 5),
  current_confidence smallint not null check (current_confidence between 1 and 5),
  lessons_completed smallint not null default 0 check (lessons_completed between 0 and 84),
  completed_project boolean not null default false,
  tested_with_people boolean not null default false,
  people_reached integer not null default 0 check (people_reached between 0 and 10000),
  reflection text not null default '' check (char_length(reflection) <= 700),
  updated_at timestamptz not null default now(),
  unique(owner_id)
);

alter table public.student_learning_outcomes enable row level security;
revoke all on public.student_learning_outcomes from anon, authenticated;
grant select, insert, update, delete on public.student_learning_outcomes to authenticated;

drop policy if exists "Students manage their own learning outcomes" on public.student_learning_outcomes;
create policy "Students manage their own learning outcomes"
  on public.student_learning_outcomes for all to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists "TechRise moderators can view learning outcomes" on public.student_learning_outcomes;
create policy "TechRise moderators can view learning outcomes"
  on public.student_learning_outcomes for select to authenticated
  using ((select coalesce(auth.jwt() -> 'app_metadata' ->> 'techrise_role', '')) = 'moderator');

drop policy if exists "TechRise moderators can view all reports" on public.student_project_reports;
create policy "TechRise moderators can view all reports"
  on public.student_project_reports for select to authenticated
  using ((select coalesce(auth.jwt() -> 'app_metadata' ->> 'techrise_role', '')) = 'moderator');

drop policy if exists "TechRise moderators can update reports" on public.student_project_reports;
create policy "TechRise moderators can update reports"
  on public.student_project_reports for update to authenticated
  using ((select coalesce(auth.jwt() -> 'app_metadata' ->> 'techrise_role', '')) = 'moderator')
  with check ((select coalesce(auth.jwt() -> 'app_metadata' ->> 'techrise_role', '')) = 'moderator');

grant select, update on public.student_project_reports to authenticated;
