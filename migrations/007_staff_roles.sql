alter table staff_members add column if not exists preview_role text;

update app_settings set preview_role = null where preview_role is not null;

create unique index if not exists staff_members_email_idx on staff_members (lower(email)) where email is not null;
