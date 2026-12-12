-- Placeholder prices. Edit them in the admin, or replace this file for a new property.
-- Summer seasons are examples for 2026–2028 and must not overlap each other.

insert into public.settings (
  id,
  base_nightly_cents,
  cleaning_fee_cents,
  extra_guest_fee_cents,
  included_guests,
  weekly_discount_percent,
  weekly_discount_min_nights,
  max_guests,
  min_nights,
  check_in_time,
  check_out_time,
  allowed_check_in_isodays,
  response_hours
) values (
  1,
  12000,
  8000,
  2000,
  2,
  10,
  7,
  4,
  3,
  '16:00',
  '11:00',
  null,
  24
) on conflict (id) do nothing;

insert into public.seasons (name, start_date, end_date, nightly_cents, min_nights) values
  ('Summer', '2026-06-15', '2026-09-15', 17500, 7),
  ('Summer', '2027-06-15', '2027-09-15', 17500, 7),
  ('Summer', '2028-06-15', '2028-09-15', 17500, 7);
