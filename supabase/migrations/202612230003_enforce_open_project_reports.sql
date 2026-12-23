drop policy if exists "Signed-in users can report a project" on public.student_project_reports;
create policy "Signed-in users can report a project"
  on public.student_project_reports for insert to authenticated
  with check ((select auth.uid()) = reporter_id and status = 'open');
