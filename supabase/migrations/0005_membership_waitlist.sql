-- ============================================================================
-- 0005_membership_waitlist.sql — Kolabo Family Membership waitlist
-- ============================================================================
-- Decision #11 (Dany, 2026-12-15): Jan 1, 2027 opens the page, plan builder
-- and a waitlist; paid enrollment opens later. This stores waitlist sign-ups.
--
-- Data minimization: no family member names, no birth dates — only counts,
-- the chosen payment preferences and planned occasions/months.
-- RLS enabled, no policies (deny-all); written only by the server with the
-- service-role key. One row per email (a repeat sign-up updates it).
-- ============================================================================

create table if not exists public.membership_waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  full_name text not null check (char_length(full_name) between 1 and 100),
  phone text check (phone is null or char_length(phone) <= 20),
  contact_preference text not null default 'email'
    check (contact_preference in ('email', 'sms', 'whatsapp')),
  members_count integer not null check (members_count between 2 and 50),
  settlement_option text,
  payment_method text check (payment_method is null or payment_method in ('invoice', 'autopay')),
  planned_occasions jsonb not null default '[]'::jsonb,
  contact_consent boolean not null check (contact_consent),
  marketing_consent boolean not null default false,
  config_version text not null,
  status text not null default 'waiting'
    check (status in ('waiting', 'invited', 'enrolled', 'removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.membership_waitlist enable row level security;
