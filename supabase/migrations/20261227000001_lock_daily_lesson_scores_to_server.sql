-- Learners can create only their own daily record and can edit only the reflection.
-- All assessment marks, evidence paths, and progression state must be written by trusted server code.
REVOKE INSERT, UPDATE ON TABLE public.student_daily_lessons FROM authenticated;
GRANT INSERT (user_id, day_index, lesson_date) ON TABLE public.student_daily_lessons TO authenticated;
GRANT UPDATE (feedback_text) ON TABLE public.student_daily_lessons TO authenticated;

-- Reserve an unexposed schema for future server-only assessment state.
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;
