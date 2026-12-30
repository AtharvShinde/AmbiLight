-- ============================================================================
-- AmbiLights — Supabase Database, RLS, Server-Side Pricing RPC & Storage Setup
-- Run this entire script once in Supabase Dashboard → SQL Editor → New query.
-- ============================================================================

-- 1. Extensions
create extension if not exists pgcrypto;

-- 2. Admin Allowlist Table
-- Stores the Supabase Auth user UUID(s) permitted to view/manage orders.
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

-- Only an admin can read their own allowlist row (nobody else can enumerate admins).
drop policy if exists "Admins can read own row" on public.admins;
create policy "Admins can read own row"
  on public.admins
  for select
  to authenticated
  using (auth.uid() = user_id);

-- Helper function used by all admin RLS policies.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, extensions
as $$
  select
    auth.role() = 'authenticated'
    and exists (
      select 1 from public.admins where user_id = auth.uid()
    );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- 3. Orders Table
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text unique not null,
  created_at timestamptz not null default now(),
  full_name text not null check (char_length(trim(full_name)) >= 2 and char_length(full_name) <= 120),
  mobile text not null check (mobile ~ '^[0-9]{10}$'),
  email text check (email is null or email = '' or char_length(email) <= 160),
  address text not null check (char_length(trim(address)) >= 5 and char_length(address) <= 500),
  city text not null check (char_length(trim(city)) >= 2 and char_length(city) <= 100),
  pincode text not null check (pincode ~ '^[0-9]{6}$'),
  monitor_size text not null check (monitor_size in ('22', '24', '27')),
  quantity integer not null check (quantity >= 1 and quantity <= 50),
  unit_price integer not null check (unit_price > 0),
  total_amount integer not null check (total_amount > 0),
  utr text not null check (char_length(trim(utr)) >= 6 and char_length(trim(utr)) <= 30),
  screenshot_path text not null check (screenshot_path like 'orders/%'),
  payment_status text not null default 'Pending'
    check (payment_status in ('Pending', 'Verified', 'Rejected')),
  order_status text not null default 'New'
    check (order_status in ('New', 'Packed', 'Shipped', 'Delivered', 'Cancelled')),
  notes text check (notes is null or char_length(notes) <= 500)
);

-- Indexes for fast admin search, sorting, filtering, and duplicate-UTR flagging
create index if not exists idx_orders_created_at on public.orders (created_at desc);
create index if not exists idx_orders_utr on public.orders (upper(trim(utr)));
create index if not exists idx_orders_mobile_created on public.orders (mobile, created_at desc);
create index if not exists idx_orders_payment_status on public.orders (payment_status);
create index if not exists idx_orders_order_status on public.orders (order_status);

-- Canonical server-side pricing helper (mirrors src/lib/config.ts)
create or replace function public.get_unit_price(p_size text)
returns integer
language plpgsql
immutable
set search_path = public
as $$
begin
  case p_size
    when '22' then return 1700;
    when '24' then return 1800;
    when '27' then return 2200;
    else
      raise exception 'Invalid monitor size: %', p_size;
  end case;
end;
$$;

-- Defense-in-depth trigger: always recompute unit_price & total_amount server-side
create or replace function public.enforce_order_pricing()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.unit_price := public.get_unit_price(new.monitor_size);
  new.total_amount := new.unit_price * new.quantity;
  new.utr := upper(trim(new.utr));
  new.full_name := trim(new.full_name);
  new.address := trim(new.address);
  new.city := trim(new.city);
  return new;
end;
$$;

drop trigger if exists trg_enforce_order_pricing on public.orders;
create trigger trg_enforce_order_pricing
  before insert or update of monitor_size, quantity, unit_price, total_amount, utr
  on public.orders
  for each row
  execute function public.enforce_order_pricing();

-- 4. Row Level Security on public.orders
alter table public.orders enable row level security;

-- Drop any old policies to keep this script idempotent
drop policy if exists "Admin can view all orders" on public.orders;
drop policy if exists "Admin can update orders" on public.orders;
drop policy if exists "Admin can delete orders" on public.orders;

-- Visitors have NO direct SELECT, INSERT, UPDATE, or DELETE on public.orders.
-- Order creation happens strictly through the SECURITY DEFINER RPC below,
-- which enforces server-side price calculation, validation, and rate limiting.
create policy "Admin can view all orders"
  on public.orders
  for select
  to authenticated
  using (public.is_admin());

create policy "Admin can update orders"
  on public.orders
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admin can delete orders"
  on public.orders
  for delete
  to authenticated
  using (public.is_admin());

-- 5. Server-Side Order Creation RPC (with pricing & basic spam protection)
create or replace function public.create_order(
  p_full_name text,
  p_mobile text,
  p_email text,
  p_address text,
  p_city text,
  p_pincode text,
  p_monitor_size text,
  p_quantity integer,
  p_utr text,
  p_screenshot_path text,
  p_notes text default null,
  p_honeypot text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_unit_price integer;
  v_total_amount integer;
  v_order_code text;
  v_order_id uuid;
  v_created_at timestamptz;
  v_recent_count integer;
  v_clean_mobile text := regexp_replace(coalesce(p_mobile, ''), '\D', '', 'g');
  v_clean_pin text := regexp_replace(coalesce(p_pincode, ''), '\D', '', 'g');
  v_clean_utr text := upper(trim(coalesce(p_utr, '')));
  v_clean_path text := trim(coalesce(p_screenshot_path, ''));
begin
  -- Honeypot check (bots tend to fill hidden fields)
  if coalesce(trim(p_honeypot), '') <> '' then
    raise exception 'Order submission rejected.';
  end if;

  -- Input validation
  if char_length(trim(coalesce(p_full_name, ''))) < 2 then
    raise exception 'Please enter a valid full name.';
  end if;

  if v_clean_mobile !~ '^[0-9]{10}$' then
    raise exception 'Mobile number must be exactly 10 digits.';
  end if;

  if v_clean_pin !~ '^[0-9]{6}$' then
    raise exception 'PIN code must be exactly 6 digits.';
  end if;

  if p_monitor_size not in ('22', '24', '27') then
    raise exception 'Invalid monitor size selected.';
  end if;

  if p_quantity is null or p_quantity < 1 or p_quantity > 50 then
    raise exception 'Quantity must be between 1 and 50.';
  end if;

  if char_length(v_clean_utr) < 6 or char_length(v_clean_utr) > 30 then
    raise exception 'Please enter a valid UPI transaction ID (UTR).';
  end if;

  if v_clean_path !~ '^orders/[A-Za-z0-9._-]+\.(jpg|jpeg|png|webp)$' then
    raise exception 'Invalid payment screenshot upload path.';
  end if;

  -- Basic rate limit: max 5 orders per mobile number per 10 minutes
  select count(*) into v_recent_count
  from public.orders
  where mobile = v_clean_mobile
    and created_at > now() - interval '10 minutes';

  if v_recent_count >= 5 then
    raise exception 'Too many submissions from this mobile number. Please wait a few minutes or contact support on WhatsApp.';
  end if;

  -- Server-side amount calculation (never trusts browser)
  v_unit_price := public.get_unit_price(p_monitor_size);
  v_total_amount := v_unit_price * p_quantity;

  -- Generate unique order code e.g. AMB-4F9A2C
  loop
    v_order_code := 'AMB-' || upper(substr(encode(extensions.gen_random_bytes(4), 'hex'), 1, 6));
    exit when not exists (select 1 from public.orders where order_code = v_order_code);
  end loop;

  insert into public.orders (
    order_code,
    full_name,
    mobile,
    email,
    address,
    city,
    pincode,
    monitor_size,
    quantity,
    unit_price,
    total_amount,
    utr,
    screenshot_path,
    payment_status,
    order_status,
    notes
  )
  values (
    v_order_code,
    trim(p_full_name),
    v_clean_mobile,
    nullif(trim(coalesce(p_email, '')), ''),
    trim(p_address),
    trim(p_city),
    v_clean_pin,
    p_monitor_size,
    p_quantity,
    v_unit_price,
    v_total_amount,
    v_clean_utr,
    v_clean_path,
    'Pending',
    'New',
    nullif(trim(coalesce(p_notes, '')), '')
  )
  returning id, created_at into v_order_id, v_created_at;

  return jsonb_build_object(
    'id', v_order_id,
    'order_code', v_order_code,
    'total_amount', v_total_amount,
    'created_at', v_created_at
  );
end;
$$;

revoke all on function public.create_order(
  text, text, text, text, text, text, text, integer, text, text, text, text
) from public;

grant execute on function public.create_order(
  text, text, text, text, text, text, text, integer, text, text, text, text
) to anon, authenticated;

-- 6. Private Storage Bucket for Payment Screenshots
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'payment-screenshots',
  'payment-screenshots',
  false,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- Storage RLS Policies (visitors can ONLY upload into orders/, NEVER read/list/delete)
drop policy if exists "Public can upload payment screenshots" on storage.objects;
drop policy if exists "Admin can view payment screenshots" on storage.objects;
drop policy if exists "Admin can delete payment screenshots" on storage.objects;

create policy "Public can upload payment screenshots"
  on storage.objects
  for insert
  to anon, authenticated
  with check (
    bucket_id = 'payment-screenshots'
    and (storage.foldername(name))[1] = 'orders'
    and lower(storage.extension(name)) in ('jpg', 'jpeg', 'png', 'webp')
  );

create policy "Admin can view payment screenshots"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'payment-screenshots'
    and public.is_admin()
  );

create policy "Admin can delete payment screenshots"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'payment-screenshots'
    and public.is_admin()
  );

-- ============================================================================
-- FINAL STEP — Register your Admin User UUID
-- 1. In Supabase Dashboard → Authentication → Users → Add user (Auto Confirm ON)
-- 2. Copy that user's UUID
-- 3. Uncomment and run the line below with your actual UUID:
--
--    insert into public.admins (user_id) values ('PASTE-YOUR-ADMIN-USER-UUID-HERE');
--
-- 4. Disable public sign-ups:
--    Supabase Dashboard → Authentication → Providers → Email → turn OFF "Enable Sign Ups"
--    (or Authentication → Settings → toggle OFF "Allow new users to sign up").
-- ============================================================================
