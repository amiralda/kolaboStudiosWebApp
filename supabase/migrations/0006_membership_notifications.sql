-- ============================================================================
-- 0006_membership_notifications.sql — customer notifications (email now, SMS later)
-- ============================================================================
-- Dany, 2026-12-15: customers get a confirmation by email now, and by text
-- message later.
--
-- * membership_waitlist.sms_consent: separate, explicit opt-in to texts
--   (US TCPA / carrier rules). Never assumed from contact_preference.
-- * membership_notifications: one row per message attempted, on any
--   channel, so staff can see who was told what and when. Stores no message
--   body and no full phone number (last 4 digits only).
-- RLS enabled, no policies (deny-all); server-side service role only.
-- ============================================================================

alter table public.membership_waitlist
  add column if not exists sms_consent boolean not null default false,
  add column if not exists sms_consent_at timestamptz;

create table if not exists public.membership_notifications (
  id uuid primary key default gen_random_uuid(),
  waitlist_email text,
  membership_id uuid references public.memberships (id),
  channel text not null check (channel in ('email', 'sms')),
  audience text not null check (audience in ('customer', 'staff')),
  template text not null,
  recipient_hint text,            -- e.g. email domain or phone last 4
  status text not null check (status in ('sent', 'failed', 'skipped')),
  provider_message_id text,
  detail text,                    -- skip reason or error message (no PII)
  created_at timestamptz not null default now()
);
create index if not exists membership_notifications_email_idx on public.membership_notifications (waitlist_email, created_at desc);

alter table public.membership_notifications enable row level security;
