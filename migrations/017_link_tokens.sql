alter table payment_intents add column if not exists expires_at timestamptz;

update portal_links
set token = replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')
where length(token) < 32
   or token !~ '^[A-Za-z0-9_-]{32,86}$';

update payment_intents
set token = replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')
where length(token) < 32
   or token !~ '^[A-Za-z0-9_-]{32,86}$';

update contracts
set accept_token = replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')
where length(accept_token) < 32
   or accept_token !~ '^[A-Za-z0-9_-]{32,86}$';

update payment_intents
set expires_at = now() + interval '30 days'
where expires_at is null;
