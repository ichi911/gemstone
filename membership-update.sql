-- GEMSTONE MEMBERSHIP VALUES UPDATE
-- Run this ONCE in Supabase SQL Editor.
-- This is a migration for your existing database. Do NOT delete your users.

alter table public.gemstones
add column if not exists max_per_user integer not null default 1
check (max_per_user > 0);

-- Ensure these 11 Gemstone records exist and match the new membership table.
insert into public.gemstones
(name, description, max_per_user, required_points, daily_points, expiration_days, sort_order, is_active)
values
('Quartz',        'Starter Gemstone membership', 1,   300,  20,  25,  1, true),
('Amethyst',      'Amethyst membership',          2,   500,  25,  30,  2, true),
('Citrine',       'Citrine membership',           2,  1000,  32,  50,  3, true),
('Topaz',         'Topaz membership',             5,  2000,  63,  50,  4, true),
('Garnet',        'Garnet membership',            5,  3000,  64,  50,  5, true),
('Aquamarine',    'Aquamarine membership',        5,  5000, 157,  50,  6, true),
('Emerald',       'Emerald membership',           5,  7500, 188, 100,  7, true),
('Sapphire',      'Sapphire membership',          5, 10000, 250, 100,  8, true),
('Ruby',          'Ruby membership',              3, 15000, 375, 100,  9, true),
('Diamond',       'Diamond membership',           3, 25000, 500, 120, 10, true),
('Black Diamond', 'Black Diamond membership',     3, 35000, 700, 120, 11, true)
on conflict (name) do update set
  description     = excluded.description,
  max_per_user    = excluded.max_per_user,
  required_points = excluded.required_points,
  daily_points    = excluded.daily_points,
  expiration_days = excluded.expiration_days,
  sort_order       = excluded.sort_order,
  is_active        = excluded.is_active;

-- Quick verification result:
select
  sort_order as level,
  name,
  max_per_user,
  required_points,
  daily_points,
  expiration_days
from public.gemstones
where is_active = true
order by sort_order;
