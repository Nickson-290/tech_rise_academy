create table if not exists public.student_onboarding_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  preferred_name text not null check (char_length(btrim(preferred_name)) between 1 and 60),
  referral_source text not null check (referral_source in ('Friend or family','School or teacher','Social media','Search engine','Event or competition','Other')),
  referral_detail text not null default '' check (char_length(referral_detail) <= 160),
  producer_status text not null check (producer_status in ('Yes, I am','Not yet, but I want to','No','Not sure yet')),
  learner_role text not null check (learner_role in ('Student','Independent learner','Teacher or educator','Parent or guardian','Other')),
  interest_areas text[] not null default '{}',
  experience_level text not null check (experience_level in ('Complete beginner','Know a little','Have built a few things','Already build projects')),
  twelve_week_goal text not null check (char_length(btrim(twelve_week_goal)) between 20 and 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  onboarding_completed_at timestamptz not null default now(),
  constraint student_onboarding_interest_count check (cardinality(interest_areas) between 1 and 5)
);
alter table public.student_onboarding_profiles enable row level security;
grant select, insert, update on public.student_onboarding_profiles to authenticated;
drop policy if exists "Learners can read their own onboarding profile" on public.student_onboarding_profiles;
create policy "Learners can read their own onboarding profile"
  on public.student_onboarding_profiles for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists "Learners can create their own onboarding profile" on public.student_onboarding_profiles;
create policy "Learners can create their own onboarding profile"
  on public.student_onboarding_profiles for insert to authenticated
  with check ((select auth.uid()) = user_id);
drop policy if exists "Learners can update their own onboarding profile" on public.student_onboarding_profiles;
create policy "Learners can update their own onboarding profile"
  on public.student_onboarding_profiles for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
