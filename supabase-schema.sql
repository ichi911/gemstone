-- GEMSTONE MEMBERSHIP - SUPABASE SETUP
-- Run this entire file in Supabase SQL Editor.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  mobile_number text not null default '',
  email text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.gemstones (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text not null default '',
  required_points integer not null check (required_points > 0),
  daily_points integer not null check (daily_points > 0),
  expiration_days integer not null check (expiration_days > 0),
  sort_order integer not null default 0,
  is_active boolean not null default true
);

create table if not exists public.memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  gemstone_id uuid not null references public.gemstones(id),
  status text not null default 'collecting' check (status in ('collecting','active','expired','cancelled')),
  points integer not null default 0 check (points >= 0),
  started_at timestamptz not null default now(),
  activated_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.daily_point_claims (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  membership_id uuid not null references public.memberships(id) on delete cascade,
  claim_date date not null,
  points integer not null check (points > 0),
  created_at timestamptz not null default now(),
  unique(user_id, membership_id, claim_date)
);

create table if not exists public.wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance numeric(18,2) not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.wallet_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('deposit','withdraw')),
  amount numeric(18,2) not null check (amount > 0),
  status text not null default 'pending' check (status in ('pending','approved','rejected','completed')),
  created_at timestamptz not null default now()
);

-- Automatically create profile + wallet when a new Supabase Auth user is created.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles(id,name,mobile_number,email)
  values(
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name',''),
    coalesce(new.raw_user_meta_data ->> 'mobile_number',''),
    coalesce(new.email,'')
  );
  insert into public.wallets(user_id,balance) values(new.id,0);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- RLS
alter table public.profiles enable row level security;
alter table public.gemstones enable row level security;
alter table public.memberships enable row level security;
alter table public.daily_point_claims enable row level security;
alter table public.wallets enable row level security;
alter table public.wallet_requests enable row level security;

drop policy if exists "profile_self_read" on public.profiles;
create policy "profile_self_read" on public.profiles for select to authenticated using (auth.uid()=id);

drop policy if exists "gemstones_members_only" on public.gemstones;
create policy "gemstones_members_only" on public.gemstones for select to authenticated using (is_active=true);

drop policy if exists "memberships_self_read" on public.memberships;
create policy "memberships_self_read" on public.memberships for select to authenticated using (auth.uid()=user_id);

drop policy if exists "claims_self_read" on public.daily_point_claims;
create policy "claims_self_read" on public.daily_point_claims for select to authenticated using (auth.uid()=user_id);

drop policy if exists "wallet_self_read" on public.wallets;
create policy "wallet_self_read" on public.wallets for select to authenticated using (auth.uid()=user_id);

drop policy if exists "wallet_requests_self_read" on public.wallet_requests;
create policy "wallet_requests_self_read" on public.wallet_requests for select to authenticated using (auth.uid()=user_id);

drop policy if exists "wallet_requests_self_insert" on public.wallet_requests;
create policy "wallet_requests_self_insert" on public.wallet_requests for insert to authenticated with check (auth.uid()=user_id);

-- Start a new Gemstone membership. Existing collecting/active membership is cancelled.
create or replace function public.start_membership(p_gemstone_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  new_id uuid;
begin
  if uid is null then raise exception 'Login required'; end if;
  if not exists(select 1 from gemstones where id=p_gemstone_id and is_active=true) then
    raise exception 'Gemstone not available';
  end if;

  update memberships
  set status='cancelled'
  where user_id=uid and status in ('collecting','active');

  insert into memberships(user_id,gemstone_id,status,points)
  values(uid,p_gemstone_id,'collecting',0)
  returning id into new_id;

  return new_id;
end;
$$;

grant execute on function public.start_membership(uuid) to authenticated;

-- Claim daily points once per Manila day.
create or replace function public.claim_daily_points()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  mid uuid;
  dp integer;
  req integer;
  current_points integer;
  exp_days integer;
  manila_date date := (now() at time zone 'Asia/Manila')::date;
begin
  if uid is null then raise exception 'Login required'; end if;

  select m.id,g.daily_points,g.required_points,m.points,g.expiration_days
  into mid,dp,req,current_points,exp_days
  from memberships m
  join gemstones g on g.id=m.gemstone_id
  where m.user_id=uid and m.status in ('collecting','active')
  order by m.created_at desc
  limit 1
  for update of m;

  if mid is null then raise exception 'Choose a Gemstone membership first'; end if;

  if exists(select 1 from daily_point_claims where user_id=uid and membership_id=mid and claim_date=manila_date) then
    raise exception 'You already collected points today';
  end if;

  insert into daily_point_claims(user_id,membership_id,claim_date,points)
  values(uid,mid,manila_date,dp);

  update memberships set points=points+dp where id=mid returning points into current_points;

  if current_points >= req then
    update memberships
    set status='active',
        activated_at=coalesce(activated_at,now()),
        expires_at=coalesce(expires_at,now() + make_interval(days=>exp_days))
    where id=mid;
  end if;

  return dp;
end;
$$;

grant execute on function public.claim_daily_points() to authenticated;

-- Example 11 Gemstones. Replace names/numbers with your real membership rules.
insert into public.gemstones(name,description,required_points,daily_points,expiration_days,sort_order,is_active)
values
('Quartz','Starter Gemstone membership',300,10,30,1,true),
('Amethyst','Level 2 Gemstone membership',600,15,30,2,true),
('Citrine','Level 3 Gemstone membership',1000,20,30,3,true),
('Topaz','Level 4 Gemstone membership',1500,25,45,4,true),
('Garnet','Level 5 Gemstone membership',2200,30,45,5,true),
('Aquamarine','Level 6 Gemstone membership',3000,40,60,6,true),
('Emerald','Level 7 Gemstone membership',4000,50,60,7,true),
('Sapphire','Level 8 Gemstone membership',5500,65,75,8,true),
('Ruby','Level 9 Gemstone membership',7500,80,90,9,true),
('Diamond','Level 10 Gemstone membership',10000,100,90,10,true),
('Black Diamond','Top Gemstone membership',15000,150,120,11,true)
on conflict(name) do update set
description=excluded.description,
required_points=excluded.required_points,
daily_points=excluded.daily_points,
expiration_days=excluded.expiration_days,
sort_order=excluded.sort_order,
is_active=excluded.is_active;
