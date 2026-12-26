alter table public.student_onboarding_profiles add column if not exists public_nickname text;
alter table public.student_onboarding_profiles add constraint student_onboarding_public_nickname_check
check (public_nickname is null or char_length(public_nickname) between 2 and 50);
