-- Public-facing student notices only. No internal/private company fields are modelled here.
create table if not exists public.techrise_student_notices (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 4 and 120),
  message text not null check (char_length(btrim(message)) between 10 and 2000),
  category text not null default 'Announcement' check (category in ('Announcement','Important update','Student reminder','Programme information')),
  is_published boolean not null default false,
  publish_at timestamptz,
  expires_at timestamptz,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint techrise_notice_dates check (expires_at is null or publish_at is null or expires_at > publish_at)
);
alter table public.techrise_student_notices enable row level security;
revoke all on table public.techrise_student_notices from anon, authenticated;
grant select, insert, update, delete on table public.techrise_student_notices to authenticated;
create policy "Students read currently published TechRise notices"
on public.techrise_student_notices for select to authenticated
using (
  (is_published = true and (publish_at is null or publish_at <= now()) and (expires_at is null or expires_at > now()))
  or (select coalesce(auth.jwt() -> 'app_metadata' ->> 'techrise_role','')) = 'moderator'
);
create policy "TechRise moderators publish student notices"
on public.techrise_student_notices for insert to authenticated
with check ((select coalesce(auth.jwt() -> 'app_metadata' ->> 'techrise_role','')) = 'moderator' and created_by = (select auth.uid()));
create policy "TechRise moderators update student notices"
on public.techrise_student_notices for update to authenticated
using ((select coalesce(auth.jwt() -> 'app_metadata' ->> 'techrise_role','')) = 'moderator')
with check ((select coalesce(auth.jwt() -> 'app_metadata' ->> 'techrise_role','')) = 'moderator');
create policy "TechRise moderators delete student notices"
on public.techrise_student_notices for delete to authenticated
using ((select coalesce(auth.jwt() -> 'app_metadata' ->> 'techrise_role','')) = 'moderator');
