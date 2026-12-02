-- KELAS DIGITAL — 001: skema tabel. Jalankan berurutan 001 → 004 di Supabase SQL Editor.
create extension if not exists pgcrypto;

create type user_role      as enum ('customer', 'admin');
create type payment_status as enum ('pending', 'paid', 'expired', 'cancelled', 'refunded');
create type work_status    as enum ('created', 'awaiting_payment', 'paid', 'in_progress', 'revision', 'completed', 'cancelled');
create type discount_type  as enum ('percent', 'fixed');
create type priority_level as enum ('normal', 'express');

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text,
  phone text default '',
  role user_role not null default 'customer',
  created_at timestamptz not null default now()
);

create table categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text default '',
  icon text default 'Sparkles',
  is_active boolean not null default true,
  sort_order int not null default 0
);

create table products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references categories(id) on delete restrict,
  slug text not null unique,
  name text not null,
  description text not null default '',
  icon text default 'FileText',
  thumbnail_url text,
  terms text default '',
  is_popular boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table product_packages (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  name text not null,
  description text default '',
  price bigint not null check (price >= 0),     -- rupiah, diatur admin
  eta_days int not null default 3 check (eta_days >= 0),
  revisions int not null default 1,
  is_active boolean not null default true,
  sort_order int not null default 0
);

create table vouchers (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_type discount_type not null,
  discount_value bigint not null check (discount_value > 0),
  max_discount bigint,
  min_order bigint not null default 0,
  valid_from timestamptz,
  valid_until timestamptz,
  usage_limit int,
  used_count int not null default 0,
  is_active boolean not null default true
);

create or replace function gen_order_code() returns text language sql volatile as $$
  select 'KD-' || to_char(now(), 'YYMMDD') || '-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 5))
$$;

create table orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique default gen_order_code(),
  user_id uuid references profiles(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  subtotal bigint not null check (subtotal >= 0),
  discount bigint not null default 0 check (discount >= 0),
  extra_fee bigint not null default 0 check (extra_fee >= 0),
  unique_code int not null default 0,
  total bigint not null check (total >= 0),      -- yang dibayar pelanggan (termasuk kode unik)
  priority priority_level not null default 'normal',
  voucher_id uuid references vouchers(id) on delete set null,
  payment_status payment_status not null default 'pending',
  work_status work_status not null default 'awaiting_payment',
  expires_at timestamptz,
  estimated_done_at timestamptz,
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table order_items (            -- snapshot nama & harga saat checkout
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  package_id uuid references product_packages(id) on delete set null,
  product_name text not null,
  package_name text not null,
  price bigint not null check (price >= 0),
  qty int not null default 1 check (qty > 0)
);

create table order_requirements (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  details text not null default '',
  extra jsonb not null default '{}'::jsonb
);

-- Pembayaran QRIS mandiri: nominal dasar + kode unik; konfirmasi lewat notifikasi atau admin.
create table payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  method text not null default 'qris_self',
  amount bigint not null check (amount > 0),
  unique_code int not null default 0,
  qris_payload text,                              -- string EMV QRIS dinamis hasil generate server
  status payment_status not null default 'pending',
  expires_at timestamptz not null,
  paid_at timestamptz,
  confirmed_by text check (confirmed_by in ('notification', 'admin')),
  confirmed_by_user uuid references profiles(id) on delete set null,
  notification_ref text,                          -- id unik notifikasi (anti-duplikat)
  created_at timestamptz not null default now()
);
-- Dua pembayaran pending tidak boleh punya nominal sama (agar bisa dicocokkan dengan mutasi).
create unique index payments_pending_amount_uq on payments(amount) where status = 'pending';
create unique index payments_notification_ref_uq on payments(notification_ref) where notification_ref is not null;
create index payments_order_idx on payments(order_id);

create table payment_logs (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid references payments(id) on delete set null,
  order_id uuid references orders(id) on delete set null,
  source text not null,                           -- 'notification' | 'admin' | 'system'
  event text not null,
  amount bigint,
  accepted boolean not null default false,
  raw jsonb,
  created_at timestamptz not null default now()
);

create table voucher_usage (
  id uuid primary key default gen_random_uuid(),
  voucher_id uuid not null references vouchers(id) on delete cascade,
  order_id uuid not null unique references orders(id) on delete cascade,
  user_id uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  order_id uuid references orders(id) on delete cascade,
  title text not null,
  body text not null default '',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on notifications(user_id, created_at desc);

create table reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  product_id uuid references products(id) on delete cascade,
  order_id uuid not null unique references orders(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text default '',
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table website_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table order_files (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  uploader_id uuid references profiles(id) on delete set null,
  kind text not null check (kind in ('requirement', 'deliverable')),
  storage_path text not null,
  file_name text not null,
  mime_type text,
  size_bytes bigint,
  created_at timestamptz not null default now()
);

create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id text,
  meta jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index orders_user_idx on orders(user_id, created_at desc);
create index orders_status_idx on orders(payment_status, work_status);
create index products_cat_idx on products(category_id);
create index packages_product_idx on product_packages(product_id);
create index order_items_order_idx on order_items(order_id);
create index order_files_order_idx on order_files(order_id);
