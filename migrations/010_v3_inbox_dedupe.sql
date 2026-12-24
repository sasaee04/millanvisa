create unique index if not exists inbox_external_uidx on inbox_messages (external_id) where external_id is not null;
