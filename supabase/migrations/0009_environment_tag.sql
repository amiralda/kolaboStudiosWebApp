-- 0009_environment_tag.sql — Dany, 2026-12-15: until a Pro plan allows a
-- separate production database, the live site and staging share this one.
-- Every waitlist entry and notification is tagged so they never mix.
-- Staff views/exports must filter environment = 'live'.
alter table public.membership_waitlist
  add column if not exists environment text not null default 'staging'
    check (environment in ('live', 'staging'));
alter table public.membership_notifications
  add column if not exists environment text not null default 'staging'
    check (environment in ('live', 'staging'));
-- Same email may exist once per environment (a staging test must never
-- overwrite a real customer's entry).
alter table public.membership_waitlist drop constraint if exists membership_waitlist_email_key;
create unique index if not exists membership_waitlist_env_email_key on public.membership_waitlist (environment, email);
