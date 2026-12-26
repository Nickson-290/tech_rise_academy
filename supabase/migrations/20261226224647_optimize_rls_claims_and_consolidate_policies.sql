-- Consolidate overlapping policies while preserving owner and moderator access.
DROP POLICY IF EXISTS "Students manage their own learning outcomes" ON public.student_learning_outcomes;
DROP POLICY IF EXISTS "TechRise moderators can view learning outcomes" ON public.student_learning_outcomes;
CREATE POLICY "Students and moderators read learning outcomes"
ON public.student_learning_outcomes FOR SELECT TO authenticated
USING (
  owner_id = (SELECT auth.uid())
  OR (SELECT COALESCE((auth.jwt() -> 'app_metadata' ->> 'techrise_role'), '')) = 'moderator'
);
CREATE POLICY "Students create own learning outcomes"
ON public.student_learning_outcomes FOR INSERT TO authenticated
WITH CHECK (owner_id = (SELECT auth.uid()));
CREATE POLICY "Students update own learning outcomes"
ON public.student_learning_outcomes FOR UPDATE TO authenticated
USING (owner_id = (SELECT auth.uid()))
WITH CHECK (owner_id = (SELECT auth.uid()));
CREATE POLICY "Students delete own learning outcomes"
ON public.student_learning_outcomes FOR DELETE TO authenticated
USING (owner_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Reporters can view their own reports" ON public.student_project_reports;
DROP POLICY IF EXISTS "TechRise moderators can view all reports" ON public.student_project_reports;
CREATE POLICY "Reporters and moderators read reports"
ON public.student_project_reports FOR SELECT TO authenticated
USING (
  reporter_id = (SELECT auth.uid())
  OR (SELECT COALESCE((auth.jwt() -> 'app_metadata' ->> 'techrise_role'), '')) = 'moderator'
);
DROP POLICY IF EXISTS "TechRise moderators can update reports" ON public.student_project_reports;
CREATE POLICY "Moderators update reports"
ON public.student_project_reports FOR UPDATE TO authenticated
USING ((SELECT COALESCE((auth.jwt() -> 'app_metadata' ->> 'techrise_role'), '')) = 'moderator')
WITH CHECK ((SELECT COALESCE((auth.jwt() -> 'app_metadata' ->> 'techrise_role'), '')) = 'moderator');

DROP POLICY IF EXISTS "Anyone can view approved student projects" ON public.student_projects;
DROP POLICY IF EXISTS "Students can view their own submissions" ON public.student_projects;
DROP POLICY IF EXISTS "TechRise moderators can view all projects" ON public.student_projects;
CREATE POLICY "Public owners and moderators read projects"
ON public.student_projects FOR SELECT TO anon, authenticated
USING (
  moderation_status = 'approved'
  OR (owner_id = (SELECT auth.uid()) AND (SELECT auth.uid()) IS NOT NULL)
  OR (SELECT COALESCE((auth.jwt() -> 'app_metadata' ->> 'techrise_role'), '')) = 'moderator'
);
DROP POLICY IF EXISTS "Students can edit only their own submissions" ON public.student_projects;
DROP POLICY IF EXISTS "TechRise moderators can update projects" ON public.student_projects;
CREATE POLICY "Owners and moderators update projects"
ON public.student_projects FOR UPDATE TO authenticated
USING (
  owner_id = (SELECT auth.uid())
  OR (SELECT COALESCE((auth.jwt() -> 'app_metadata' ->> 'techrise_role'), '')) = 'moderator'
)
WITH CHECK (
  owner_id = (SELECT auth.uid())
  OR (SELECT COALESCE((auth.jwt() -> 'app_metadata' ->> 'techrise_role'), '')) = 'moderator'
);
