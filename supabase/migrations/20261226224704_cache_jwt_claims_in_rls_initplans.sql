-- Cache moderator JWT claims once per statement in RLS policy expressions.
DROP POLICY IF EXISTS "TechRise moderators can view anonymous pilot feedback" ON public.learner_pilot_feedback;
CREATE POLICY "TechRise moderators can view anonymous pilot feedback"
ON public.learner_pilot_feedback FOR SELECT TO authenticated
USING (((SELECT auth.jwt()) -> 'app_metadata' ->> 'techrise_role') = 'moderator');

DROP POLICY IF EXISTS "TechRise moderators manage class feedback" ON public.student_class_feedback;
CREATE POLICY "TechRise moderators manage class feedback"
ON public.student_class_feedback FOR UPDATE TO authenticated
USING (((SELECT auth.jwt()) -> 'app_metadata' ->> 'techrise_role') = 'moderator')
WITH CHECK (((SELECT auth.jwt()) -> 'app_metadata' ->> 'techrise_role') = 'moderator');

DROP POLICY IF EXISTS "Learners and moderators read daily lessons" ON public.student_daily_lessons;
CREATE POLICY "Learners and moderators read daily lessons"
ON public.student_daily_lessons FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()) OR ((SELECT auth.jwt()) -> 'app_metadata' ->> 'techrise_role') = 'moderator');

DROP POLICY IF EXISTS "Students and moderators read learning outcomes" ON public.student_learning_outcomes;
CREATE POLICY "Students and moderators read learning outcomes"
ON public.student_learning_outcomes FOR SELECT TO authenticated
USING (owner_id = (SELECT auth.uid()) OR ((SELECT auth.jwt()) -> 'app_metadata' ->> 'techrise_role') = 'moderator');

DROP POLICY IF EXISTS "Reporters and moderators read reports" ON public.student_project_reports;
CREATE POLICY "Reporters and moderators read reports"
ON public.student_project_reports FOR SELECT TO authenticated
USING (reporter_id = (SELECT auth.uid()) OR ((SELECT auth.jwt()) -> 'app_metadata' ->> 'techrise_role') = 'moderator');
DROP POLICY IF EXISTS "Moderators update reports" ON public.student_project_reports;
CREATE POLICY "Moderators update reports"
ON public.student_project_reports FOR UPDATE TO authenticated
USING (((SELECT auth.jwt()) -> 'app_metadata' ->> 'techrise_role') = 'moderator')
WITH CHECK (((SELECT auth.jwt()) -> 'app_metadata' ->> 'techrise_role') = 'moderator');

DROP POLICY IF EXISTS "Public owners and moderators read projects" ON public.student_projects;
CREATE POLICY "Public owners and moderators read projects"
ON public.student_projects FOR SELECT TO anon, authenticated
USING (
  moderation_status = 'approved'
  OR (owner_id = (SELECT auth.uid()) AND (SELECT auth.uid()) IS NOT NULL)
  OR ((SELECT auth.jwt()) -> 'app_metadata' ->> 'techrise_role') = 'moderator'
);
DROP POLICY IF EXISTS "Owners and moderators update projects" ON public.student_projects;
CREATE POLICY "Owners and moderators update projects"
ON public.student_projects FOR UPDATE TO authenticated
USING (
  owner_id = (SELECT auth.uid())
  OR ((SELECT auth.jwt()) -> 'app_metadata' ->> 'techrise_role') = 'moderator'
)
WITH CHECK (
  owner_id = (SELECT auth.uid())
  OR ((SELECT auth.jwt()) -> 'app_metadata' ->> 'techrise_role') = 'moderator'
);

DROP POLICY IF EXISTS "Students read currently published TechRise notices" ON public.techrise_student_notices;
CREATE POLICY "Students read currently published TechRise notices"
ON public.techrise_student_notices FOR SELECT TO authenticated
USING (
  (is_published = true AND (publish_at IS NULL OR publish_at <= now()) AND (expires_at IS NULL OR expires_at > now()))
  OR ((SELECT auth.jwt()) -> 'app_metadata' ->> 'techrise_role') = 'moderator'
);
DROP POLICY IF EXISTS "TechRise moderators delete student notices" ON public.techrise_student_notices;
CREATE POLICY "TechRise moderators delete student notices"
ON public.techrise_student_notices FOR DELETE TO authenticated
USING (((SELECT auth.jwt()) -> 'app_metadata' ->> 'techrise_role') = 'moderator');
DROP POLICY IF EXISTS "TechRise moderators publish student notices" ON public.techrise_student_notices;
CREATE POLICY "TechRise moderators publish student notices"
ON public.techrise_student_notices FOR INSERT TO authenticated
WITH CHECK (((SELECT auth.jwt()) -> 'app_metadata' ->> 'techrise_role') = 'moderator' AND created_by = (SELECT auth.uid()));
DROP POLICY IF EXISTS "TechRise moderators update student notices" ON public.techrise_student_notices;
CREATE POLICY "TechRise moderators update student notices"
ON public.techrise_student_notices FOR UPDATE TO authenticated
USING (((SELECT auth.jwt()) -> 'app_metadata' ->> 'techrise_role') = 'moderator')
WITH CHECK (((SELECT auth.jwt()) -> 'app_metadata' ->> 'techrise_role') = 'moderator');
