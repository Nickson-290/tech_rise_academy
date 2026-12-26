-- Tighten exposed-table privileges and correct the class-feedback ownership/day check.
REVOKE TRUNCATE, TRIGGER, REFERENCES ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON TABLE public.student_onboarding_profiles FROM anon;

DROP POLICY IF EXISTS "Learners publish their own class feedback" ON public.student_class_feedback;
CREATE POLICY "Learners publish their own class feedback"
ON public.student_class_feedback
FOR INSERT TO authenticated
WITH CHECK (
  user_id = (SELECT auth.uid())
  AND EXISTS (
    SELECT 1
    FROM public.student_daily_lessons AS lesson
    WHERE lesson.id = student_class_feedback.daily_lesson_id
      AND lesson.user_id = (SELECT auth.uid())
      AND lesson.day_index = student_class_feedback.day_index
      AND lesson.quiz_passed = true
      AND char_length(trim(lesson.feedback_text)) >= 20
  )
);

CREATE INDEX IF NOT EXISTS student_class_feedback_user_id_idx
  ON public.student_class_feedback(user_id);
CREATE INDEX IF NOT EXISTS student_project_reports_reporter_id_idx
  ON public.student_project_reports(reporter_id);
CREATE INDEX IF NOT EXISTS student_projects_reviewed_by_idx
  ON public.student_projects(reviewed_by);
CREATE INDEX IF NOT EXISTS techrise_student_notices_created_by_idx
  ON public.techrise_student_notices(created_by);
