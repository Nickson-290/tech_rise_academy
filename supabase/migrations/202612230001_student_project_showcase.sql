-- TechRise Academy: public student project showcase
-- All submissions begin in review. Only trusted moderators (service role) can publish/feature.
create extension if not exists pgcrypto;

create table if not exists public.student_projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 80),
  creator_name text not null default 'Student creator' check (char_length(creator_name) between 1 and 50),
  stage text not null default 'Idea' check (stage in ('Idea','Planning','Prototype in progress','Testing','Working prototype','Completed demo')),
  category text not null default 'Other' check (category in ('Education','Community','Environment','Accessibility','Health and wellbeing','Productivity','Other')),
  problem text not null check (char_length(problem) between 10 and 600),
  solution text not null check (char_length(solution) between 10 and 700),
  features text not null default '' check (char_length(features) <= 500),
  tools text not null default '' check (char_length(tools) <= 300),
  testing_feedback text not null default '' check (char_length(testing_feedback) <= 500),
  impact text not null default '' check (char_length(impact) <= 400),
  learning text not null default '' check (char_length(learning) <= 500),
  demo_url text not null default '' check (demo_url = '' or demo_url ~* '^https?://'),
  moderation_status text not null default 'pending_review' check (moderation_status in ('pending_review','approved','changes_requested','rejected')),
  moderator_note text not null default '',
  is_featured boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists student_projects_public_feed_idx
  on public.student_projects (published_at desc)
  where moderation_status = 'approved';
create index if not exists student_projects_owner_idx
  on public.student_projects (owner_id, updated_at desc);

alter table public.student_projects enable row level security;

drop policy if exists "Anyone can view approved student projects" on public.student_projects;
create policy "Anyone can view approved student projects"
  on public.student_projects for select to anon, authenticated
  using (moderation_status = 'approved');

drop policy if exists "Students can view their own submissions" on public.student_projects;
create policy "Students can view their own submissions"
  on public.student_projects for select to authenticated
  using ((select auth.uid()) = owner_id);

drop policy if exists "Signed-in students can submit projects for review" on public.student_projects;
create policy "Signed-in students can submit projects for review"
  on public.student_projects for insert to authenticated
  with check (
    (select auth.uid()) = owner_id
    and moderation_status = 'pending_review'
    and is_featured = false
    and published_at is null
  );

drop policy if exists "Students can edit only their own submissions" on public.student_projects;
create policy "Students can edit only their own submissions"
  on public.student_projects for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists "Students can delete only their own submissions" on public.student_projects;
create policy "Students can delete only their own submissions"
  on public.student_projects for delete to authenticated
  using ((select auth.uid()) = owner_id);

create or replace function public.techrise_prepare_student_project()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    new.owner_id := old.owner_id;
    new.moderation_status := 'pending_review';
    new.moderator_note := '';
    new.is_featured := false;
    new.published_at := null;
    new.created_at := old.created_at;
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

drop trigger if exists techrise_student_project_guard on public.student_projects;
create trigger techrise_student_project_guard
  before insert or update on public.student_projects
  for each row execute function public.techrise_prepare_student_project();

create table if not exists public.student_project_reports (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.student_projects(id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (reason in ('Personal information','Inappropriate content','Copyright concern','Misleading claim','Broken or unsafe link','Other')),
  details text not null default '' check (char_length(details) <= 500),
  status text not null default 'open' check (status in ('open','reviewed','dismissed','actioned')),
  created_at timestamptz not null default now(),
  unique (project_id, reporter_id)
);

alter table public.student_project_reports enable row level security;

drop policy if exists "Signed-in users can report a project" on public.student_project_reports;
create policy "Signed-in users can report a project"
  on public.student_project_reports for insert to authenticated
  with check ((select auth.uid()) = reporter_id);

drop policy if exists "Reporters can view their own reports" on public.student_project_reports;
create policy "Reporters can view their own reports"
  on public.student_project_reports for select to authenticated
  using ((select auth.uid()) = reporter_id);

grant select on public.student_projects to anon, authenticated;
grant insert, update, delete on public.student_projects to authenticated;
grant select, insert on public.student_project_reports to authenticated;
