-- 0010_photo_club_waitlist.sql — Kolabo Photo Club waitlist (Dany, 2026-12-28).
-- SEPARATE product from the Family Membership: its own table, no shared rows.
-- Deny-all RLS like every other table: only the server (service role) reads
-- and writes; the admin page reads it server-side behind admin auth.

create table if not exists public.photo_club_waitlist (
  id uuid primary key default gen_random_uuid(),
  environment text not null default 'staging' check (environment in ('live', 'staging')),
  full_name text not null check (char_length(full_name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 254),
  phone text not null check (char_length(phone) between 7 and 20),
  preferred_day text not null check (preferred_day in ('saturday', 'sunday', 'either')),
  referred_by text check (referred_by is null or char_length(referred_by) <= 100),
  source text not null default 'direct',
  contact_consent boolean not null,
  contact_consent_at timestamptz not null default now(),
  status text not null default 'waiting' check (status in ('waiting', 'invited', 'enrolled', 'removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (environment, email)
);

create index if not exists photo_club_waitlist_created_idx
  on public.photo_club_waitlist (environment, created_at desc);

alter table public.photo_club_waitlist enable row level security;
