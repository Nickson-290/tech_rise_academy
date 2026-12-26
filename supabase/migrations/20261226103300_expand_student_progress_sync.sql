alter table public.student_feature_progress drop constraint if exists student_feature_progress_feature_key_check;
alter table public.student_feature_progress add constraint student_feature_progress_feature_key_check
check (feature_key in (
  'coding-lab-projects',
  'skills-check',
  'community-challenge',
  'ai-tutor-progress',
  'curriculum-local-progress',
  'daily-classroom-support',
  'project-showcase-drafts'
));
