-- Sarkar Super Market (Packed Groceries Only) - Full Supabase Schema

-- 1. Profiles
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text,
  phone text,
  email text,
  role text default 'customer' check (role in ('customer', 'staff', 'owner')),
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;
create policy "Users can view own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id);
create policy "Users can insert own profile" on public.profiles for insert with check (auth.uid() = id);

-- 2. Categories
create table if not exists public.categories (
  id text primary key,
  name text not null,
  subtitle text,
  icon text not null default '📦',
  image_url text,
  status text default 'active' check (status in ('active', 'inactive')),
  sort_order int default 0
);

alter table public.categories enable row level security;
create policy "Public read categories" on public.categories for select using (true);
create policy "Admin manage categories" on public.categories for all using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('staff', 'owner'))
);

-- 3. Products (Packed items only)
create table if not exists public.products (
  id text primary key,
  category_id text references public.categories(id) on delete cascade,
  name text not null,
  brand text not null,
  emoji text default '📦',
  image_url text,
  images jsonb default '[]'::jsonb,
  description text,
  pack_type text default 'Sealed Pack',
  shelf_life text default '6 Months',
  is_bestseller boolean default false,
  is_featured boolean default false,
  is_deal boolean default false,
  is_published boolean default true,
  in_stock boolean default true,
  stock_qty int default 45,
  low_stock_threshold int default 10,
  variants jsonb not null default '[]'::jsonb,
  tags text[] default '{}',
  created_at timestamptz default now()
);

alter table public.products enable row level security;
create policy "Public read products" on public.products for select using (true);
create policy "Staff/Owner manage products" on public.products for all using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('staff', 'owner'))
);

-- 4. Delivery Addresses
create table if not exists public.addresses (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  label text default 'Home',
  recipient_name text not null,
  phone text not null,
  house_no text not null,
  street text not null,
  landmark text,
  city text not null,
  pincode text not null,
  is_default boolean default false,
  created_at timestamptz default now()
);

alter table public.addresses enable row level security;
create policy "Users manage own addresses" on public.addresses for all using (auth.uid() = user_id);

-- 5. Orders
create table if not exists public.orders (
  id uuid default gen_random_uuid() primary key,
  order_number text unique not null,
  user_id uuid references auth.users on delete set null,
  status text default 'placed' check (status in ('placed', 'packed', 'out_for_delivery', 'delivered', 'cancelled')),
  delivery_slot text not null,
  payment_method text not null,
  address_snapshot jsonb not null,
  items_snapshot jsonb not null,
  item_total numeric not null,
  tax_amount numeric default 0,
  discount_amount numeric default 0,
  coupon_code text,
  delivery_fee numeric default 0,
  grand_total numeric not null,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.orders enable row level security;
create policy "Users view own orders" on public.orders for select using (
  auth.uid() = user_id or exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role in ('staff', 'owner')
  )
);
create policy "Users insert own orders" on public.orders for insert with check (auth.uid() = user_id);
create policy "Users and staff update orders" on public.orders for update using (
  auth.uid() = user_id or exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role in ('staff', 'owner')
  )
);

-- 6. Store Settings
create table if not exists public.store_settings (
  id text primary key default 'default',
  store_name text not null,
  logo_url text,
  phone text,
  email text,
  address text,
  delivery_fee numeric default 29,
  free_delivery_threshold numeric default 499,
  min_order_amount numeric default 0,
  currency_symbol text default '₹',
  tax_enabled boolean default false,
  tax_rate numeric default 5,
  tax_inclusive boolean default true,
  social_links jsonb default '{}'::jsonb,
  updated_at timestamptz default now()
);

alter table public.store_settings enable row level security;
create policy "Public read settings" on public.store_settings for select using (true);
create policy "Admin manage settings" on public.store_settings for all using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('staff', 'owner'))
);
