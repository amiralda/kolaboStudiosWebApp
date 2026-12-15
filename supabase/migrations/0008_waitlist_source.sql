-- 0008_waitlist_source.sql — where each waitlist sign-up came from
-- (qr, link, banner, direct…) so Dany can see what works. 2026-12-15.
alter table public.membership_waitlist
  add column if not exists source text not null default 'direct'
    check (char_length(source) between 1 and 30);
