-- ============================================================================
-- 0004_family_membership.sql — Kolabo Family Membership (DRAFT, NOT APPLIED)
-- ============================================================================
-- Status: draft for review. Apply to a STAGING Supabase project first.
-- Production currently has NO Supabase project configured (audit 2026-12-15),
-- so this cannot run until Dany creates/approves the database.
--
-- Design (same rules as 0001–0003):
--   * RLS ENABLED on every table, NO permissive policies → deny-all for
--     anon/authenticated. Server code uses the service_role key only.
--     Member self-service reads go through server routes that check the
--     member's identity, never through the anon key.
--   * Money in integer cents. Percentages in basis points (10000 = 100%).
--   * Financial rows are never deleted: status changes + audit events.
--   * Signed terms are snapshots (jsonb) — a price change never edits them.
--   * Credit reservation is atomic (reserve_membership_credit below), so two
--     simultaneous bookings cannot overdraw entitlements.
--   * Stripe events are recorded by event id before processing → idempotent.
-- ============================================================================

create table if not exists public.membership_config_versions (
  version text primary key,
  config jsonb not null,
  approved boolean not null default false,
  approved_by text,
  approved_at timestamptz,
  effective_from timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.membership_customers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  full_name text not null,
  phone text,
  contact_preference text not null default 'email'
    check (contact_preference in ('email', 'sms', 'whatsapp')),
  stripe_customer_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.membership_quotes (
  id text primary key, -- KFM-<uuid> from the signed quote
  config_version text not null references public.membership_config_versions (version),
  input jsonb not null,
  quote jsonb not null,
  contract_total_cents integer not null check (contract_total_cents >= 0),
  deposit_cents integer not null check (deposit_cents >= 0),
  status text not null default 'issued'
    check (status in ('issued', 'checkout_started', 'converted', 'expired', 'rejected')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists public.memberships (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.membership_customers (id),
  quote_id text not null unique references public.membership_quotes (id), -- one membership per quote: blocks duplicates on refresh/retry
  config_version text not null references public.membership_config_versions (version),
  terms_snapshot jsonb not null,   -- signed plan, tier, prices, schedule
  members_count integer not null check (members_count >= 2),
  member_discount_bps integer not null check (member_discount_bps between 0 and 10000),
  settlement_option text not null,
  contract_total_cents integer not null check (contract_total_cents >= 0),
  core_net_cents integer not null check (core_net_cents >= 0),
  activation_date date not null,
  term_end_date date not null,
  status text not null default 'pending_payment'
    check (status in ('pending_payment', 'active', 'past_due', 'paused', 'completed', 'cancelled', 'refunded')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (term_end_date > activation_date)
);

create table if not exists public.membership_household_members (
  id uuid primary key default gen_random_uuid(),
  membership_id uuid not null references public.memberships (id),
  display_name text not null check (char_length(display_name) <= 60), -- no birth dates collected
  relationship text,
  planned_occasion text,
  planned_month smallint check (planned_month between 1 and 12),
  created_at timestamptz not null default now()
);

create table if not exists public.membership_credits (
  id uuid primary key default gen_random_uuid(),
  membership_id uuid not null references public.memberships (id),
  category text not null check (category in ('family', 'gift')),
  status text not null default 'issued'
    check (status in ('issued', 'reserved', 'redeemed', 'reversed', 'expired')),
  booking_id uuid,
  reserved_at timestamptz,
  redeemed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists membership_credits_membership_idx on public.membership_credits (membership_id, status);

create table if not exists public.membership_gift_invitations (
  id uuid primary key default gen_random_uuid(),
  credit_id uuid not null unique references public.membership_credits (id), -- one live invitation per gift credit
  token_hash text not null unique,  -- sha256 of the token; raw token never stored
  recipient_name text,
  message text check (char_length(message) <= 300),
  status text not null default 'issued'
    check (status in ('issued', 'claimed', 'booked', 'redeemed', 'cancelled')),
  claimed_by_email text,
  claimed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.membership_payment_schedule (
  id uuid primary key default gen_random_uuid(),
  membership_id uuid not null references public.memberships (id),
  seq integer not null,
  kind text not null check (kind in ('deposit', 'full', 'installment')),
  due_date date not null,
  amount_cents integer not null check (amount_cents > 0),
  status text not null default 'scheduled'
    check (status in ('scheduled', 'pending', 'paid', 'failed', 'waived', 'cancelled')),
  unique (membership_id, seq)
);

create table if not exists public.membership_payments (
  id uuid primary key default gen_random_uuid(),
  membership_id uuid not null references public.memberships (id),
  schedule_id uuid references public.membership_payment_schedule (id),
  stripe_payment_intent_id text unique,
  stripe_checkout_session_id text unique,
  amount_cents integer not null,   -- negative for refunds/reversals
  status text not null
    check (status in ('pending', 'succeeded', 'failed', 'refunded', 'disputed', 'reversed')),
  created_at timestamptz not null default now()
);

create table if not exists public.stripe_events (
  event_id text primary key,       -- idempotency: insert first, skip if exists
  type text not null,
  livemode boolean not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  error text
);

create table if not exists public.membership_bookings (
  id uuid primary key default gen_random_uuid(),
  membership_id uuid not null references public.memberships (id),
  credit_id uuid references public.membership_credits (id),   -- null = paid additional service
  beneficiary_name text,                                       -- member or another person
  service_key text not null,
  starts_at timestamptz not null,
  location text,
  price_cents integer not null default 0,
  member_discount_cents integer not null default 0,
  status text not null default 'requested'
    check (status in ('requested', 'confirmed', 'completed', 'cancelled', 'no_show')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.membership_consents (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.membership_customers (id),
  membership_id uuid references public.memberships (id),
  kind text not null check (kind in ('terms', 'installment_authorization', 'marketing', 'portrait_publication')),
  document_version text not null,
  granted boolean not null,
  ip_address text,
  created_at timestamptz not null default now()
);

create table if not exists public.membership_audit_events (
  id bigint generated always as identity primary key,
  membership_id uuid references public.memberships (id),
  actor text not null,             -- 'system', 'stripe', or admin email
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Atomic credit reservation. Locks the membership row so concurrent calls
-- serialize; checks the released allowance (computed by the server from
-- cleared payments and passed in) against credits already in use.
-- ---------------------------------------------------------------------------
create or replace function public.reserve_membership_credit(
  p_membership_id uuid,
  p_category text,
  p_booking_id uuid,
  p_released_allowance integer,
  p_actor text
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_used integer;
  v_credit uuid;
  v_status text;
begin
  select status into v_status from memberships where id = p_membership_id for update;
  if v_status is null then raise exception 'membership_not_found'; end if;
  if v_status <> 'active' then raise exception 'membership_not_active'; end if;

  select count(*) into v_used from membership_credits
   where membership_id = p_membership_id and status in ('reserved', 'redeemed');
  if v_used >= p_released_allowance then raise exception 'no_released_credit'; end if;

  select id into v_credit from membership_credits
   where membership_id = p_membership_id and category = p_category and status = 'issued'
   order by created_at limit 1 for update skip locked;
  if v_credit is null then raise exception 'no_credit_in_category'; end if;

  update membership_credits
     set status = 'reserved', booking_id = p_booking_id, reserved_at = now(), updated_at = now()
   where id = v_credit;

  insert into membership_audit_events (membership_id, actor, action, details)
  values (p_membership_id, p_actor, 'credit_reserved',
          jsonb_build_object('credit_id', v_credit, 'booking_id', p_booking_id, 'category', p_category));
  return v_credit;
end;
$$;

revoke all on function public.reserve_membership_credit(uuid, text, uuid, integer, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- RLS: deny-all (service_role only).
-- ---------------------------------------------------------------------------
alter table public.membership_config_versions enable row level security;
alter table public.membership_customers enable row level security;
alter table public.membership_quotes enable row level security;
alter table public.memberships enable row level security;
alter table public.membership_household_members enable row level security;
alter table public.membership_credits enable row level security;
alter table public.membership_gift_invitations enable row level security;
alter table public.membership_payment_schedule enable row level security;
alter table public.membership_payments enable row level security;
alter table public.stripe_events enable row level security;
alter table public.membership_bookings enable row level security;
alter table public.membership_consents enable row level security;
alter table public.membership_audit_events enable row level security;
