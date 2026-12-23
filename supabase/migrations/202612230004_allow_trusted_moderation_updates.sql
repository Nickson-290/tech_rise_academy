create or replace function public.techrise_prepare_student_project()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    new.owner_id := old.owner_id;
    new.created_at := old.created_at;
    if current_user in ('postgres', 'service_role', 'supabase_admin') then
      -- Trusted database operators can approve, reject, request changes and feature work.
      new.updated_at := now();
      return new;
    end if;
    -- Student edits always return to review and cannot self-publish or self-feature.
    new.moderation_status := 'pending_review';
    new.moderator_note := '';
    new.is_featured := false;
    new.published_at := null;
  else
    new.moderation_status := 'pending_review';
    new.moderator_note := '';
    new.is_featured := false;
    new.published_at := null;
  end if;
  new.updated_at := now();
  return new;
end;
$$;
