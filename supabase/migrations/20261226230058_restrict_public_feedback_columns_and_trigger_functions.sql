-- Reduce the public feedback surface and prevent direct RPC execution of trigger-only functions.
REVOKE EXECUTE ON FUNCTION public.techrise_guard_daily_lesson() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.techrise_prepare_student_project() FROM PUBLIC, anon, authenticated;

-- Published feedback needs only these fields on the public wall.
-- Do not expose the learner UUID or the private daily-lesson record UUID.
REVOKE SELECT ON TABLE public.student_class_feedback FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, day_index, public_nickname, feedback, status, created_at)
  ON TABLE public.student_class_feedback TO anon, authenticated;
