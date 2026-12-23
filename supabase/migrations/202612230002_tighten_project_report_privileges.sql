-- Keep reports private and limit the public Data API to approved project reads.
revoke all on table public.student_project_reports from anon;
revoke update, delete on table public.student_project_reports from authenticated;
grant select, insert on table public.student_project_reports to authenticated;
revoke insert, update, delete on table public.student_projects from anon;
grant select on table public.student_projects to anon;
