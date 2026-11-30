-- Supabase SQL Editor에서 전체 실행하세요.
-- 중요: 기본 회원은 자신의 프로필 role을 admin으로 바꿀 수 없습니다.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  role text not null default 'user' check (role in ('user','admin')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id,email,role) values(new.id,new.email,'user')
  on conflict (id) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles where id=auth.uid() and role='admin');
$$;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'Legendary',
  price integer not null default 0 check (price >= 0),
  image_url text,
  description text default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  user_email text,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  price integer not null check (price >= 0),
  roblox_username text not null,
  note text default '',
  status text not null default '접수',
  created_at timestamptz not null default now()
);

create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  user_email text,
  category text not null,
  title text not null,
  body text not null,
  reply text,
  status text not null default '접수',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.tickets enable row level security;

drop policy if exists "profile own read" on public.profiles;
create policy "profile own read" on public.profiles for select to authenticated using (id=auth.uid() or public.is_admin());
drop policy if exists "public active products" on public.products;
create policy "public active products" on public.products for select to anon,authenticated using (active=true or public.is_admin());
drop policy if exists "admin product insert" on public.products;
create policy "admin product insert" on public.products for insert to authenticated with check (public.is_admin());
drop policy if exists "admin product update" on public.products;
create policy "admin product update" on public.products for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin product delete" on public.products;
create policy "admin product delete" on public.products for delete to authenticated using (public.is_admin());

drop policy if exists "user own orders read" on public.orders;
create policy "user own orders read" on public.orders for select to authenticated using (user_id=auth.uid() or public.is_admin());
drop policy if exists "user create own orders" on public.orders;
create policy "user create own orders" on public.orders for insert to authenticated with check (user_id=auth.uid());
drop policy if exists "admin update orders" on public.orders;
create policy "admin update orders" on public.orders for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "user own tickets read" on public.tickets;
create policy "user own tickets read" on public.tickets for select to authenticated using (user_id=auth.uid() or public.is_admin());
drop policy if exists "user create own tickets" on public.tickets;
create policy "user create own tickets" on public.tickets for insert to authenticated with check (user_id=auth.uid());
drop policy if exists "admin update tickets" on public.tickets;
create policy "admin update tickets" on public.tickets for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- 관리자 지정: 가입 후 아래 SQL을 실행하고 이메일을 본인 계정 이메일로 바꾸세요.
-- update public.profiles set role='admin' where email='YOUR_EMAIL@example.com';
