alter table app_settings add column if not exists owner_sub text;
alter table app_settings add column if not exists owner_email text;
alter table app_settings add column if not exists owner_user_id integer;

update staff_members
set role = 'admin', preview_role = null
where is_sample = false
  and email is not null
  and id = (
    select id from staff_members
    where is_sample = false and email is not null
    order by created_at asc
    limit 1
  );

update app_settings
set owner_email = (
  select lower(email) from staff_members
  where is_sample = false and email is not null
  order by created_at asc
  limit 1
)
where id = 1
  and owner_email is null
  and exists (
    select 1 from staff_members
    where is_sample = false and email is not null
  );
