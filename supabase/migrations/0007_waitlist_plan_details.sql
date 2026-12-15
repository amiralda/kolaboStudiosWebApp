-- 0007_waitlist_plan_details.sql — keep the extras and chosen deposit a
-- waitlist family picked, so follow-ups match what they saw (2026-12-15).
alter table public.membership_waitlist
  add column if not exists add_ons jsonb not null default '[]'::jsonb,
  add column if not exists chosen_deposit_cents integer check (chosen_deposit_cents is null or chosen_deposit_cents >= 0);
