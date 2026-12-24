alter table staff_members add column if not exists identity_sub text;
alter table staff_members add column if not exists identity_user_id integer;

create unique index if not exists staff_members_identity_sub_idx
  on staff_members (identity_sub)
  where identity_sub is not null;
