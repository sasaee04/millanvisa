create unique index if not exists staff_members_identity_user_idx
  on staff_members (identity_user_id)
  where identity_user_id is not null and identity_user_id > 0;

update staff_members
set role = 'admin', preview_role = null, active = true
where is_sample = false
  and email is not null
  and lower(email) = (
    select lower(owner_email) from app_settings where id = 1
  );
