-- Anonymous, consent-gated learner pilot feedback for TechRise Academy.
-- No names, email addresses, school names, IP addresses, or account IDs are collected.
create table if not exists public.learner_pilot_feedback (
  id uuid primary key default gen_random_uuid(),
  consent_confirmed boolean not null default false check (consent_confirmed = true),
  lesson_completed boolean not null default false,
  coding_lab_used boolean not null default false,
  project_tested_with_someone boolean not null default false,
  ease_rating smallint not null check (ease_rating between 1 and 5),
  confidence_rating smallint not null check (confidence_rating between 1 and 5),
  would_recommend text not null check (would_recommend in ('yes','not_sure','no')),
  liked_most text not null default '' check (char_length(liked_most) <= 400),
  confusing_part text not null default '' check (char_length(confusing_part) <= 400),
  improvement_idea text not null default '' check (char_length(improvement_idea) <= 400),
  quote_permission boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists learner_pilot_feedback_created_idx
  on public.learner_pilot_feedback (created_at desc);
alter table public.learner_pilot_feedback enable row level security;
revoke all on public.learner_pilot_feedback from anon, authenticated;
grant insert on public.learner_pilot_feedback to anon, authenticated;
grant select on public.learner_pilot_feedback to authenticated;
drop policy if exists "Consenting visitors can submit anonymous pilot feedback" on public.learner_pilot_feedback;
create policy "Consenting visitors can submit anonymous pilot feedback"
  on public.learner_pilot_feedback for insert to anon, authenticated
  with check (consent_confirmed = true);
drop policy if exists "TechRise moderators can view anonymous pilot feedback" on public.learner_pilot_feedback;
create policy "TechRise moderators can view anonymous pilot feedback"
  on public.learner_pilot_feedback for select to authenticated
  using ((select coalesce(auth.jwt() -> 'app_metadata' ->> 'techrise_role', '')) = 'moderator');
comment on table public.learner_pilot_feedback is
  'Anonymous, consent-gated learner pilot feedback. No direct identifiers are stored. Quote permission is separate and opt-in.';
