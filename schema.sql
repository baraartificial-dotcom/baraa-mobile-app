-- À exécuter uniquement dans le nouveau projet BARA’A MOBILE (SQL Editor).
create extension if not exists pgcrypto;
create table if not exists public.profiles(
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text, phone text,
 role text not null default 'customer' check(role in ('customer','admin')),
 created_at timestamptz not null default now()
);
create table if not exists public.apartments(
 id uuid primary key default gen_random_uuid(), title text not null, description text,
 neighborhood text, bedrooms int not null default 1 check(bedrooms>=0),
 bathrooms int not null default 1 check(bathrooms>=0), max_guests int not null default 2 check(max_guests>0),
 price_per_night_xof int not null default 0 check(price_per_night_xof>=0),
 price_per_month_xof int, cover_image_url text, is_active boolean not null default true,
 created_at timestamptz not null default now()
);
create table if not exists public.reservations(
 id uuid primary key default gen_random_uuid(),
 apartment_id uuid not null references public.apartments(id),
 user_id uuid not null references auth.users(id) on delete cascade,
 arrival_date date not null, departure_date date not null,
 guests int not null check(guests>0), message text,
 status text not null default 'pending' check(status in ('pending','confirmed','cancelled','completed')),
 created_at timestamptz not null default now(),
 constraint valid_dates check(departure_date>arrival_date)
);
create index if not exists reservations_user_idx on public.reservations(user_id);
create index if not exists reservations_apartment_idx on public.reservations(apartment_id);
alter table public.profiles enable row level security;
alter table public.apartments enable row level security;
alter table public.reservations enable row level security;
create policy "profile_read_own" on public.profiles for select to authenticated using(id=(select auth.uid()));
create policy "profile_insert_own_customer" on public.profiles for insert to authenticated with check(id=(select auth.uid()) and role='customer');
create policy "profile_update_own_customer" on public.profiles for update to authenticated using(id=(select auth.uid())) with check(id=(select auth.uid()) and role='customer');
create policy "public_read_active_apartments" on public.apartments for select to anon,authenticated using(is_active=true);
create policy "customer_read_own_reservations" on public.reservations for select to authenticated using(user_id=(select auth.uid()));
create policy "customer_create_pending_reservation" on public.reservations for insert to authenticated with check(user_id=(select auth.uid()) and status='pending');
grant select on public.apartments to anon,authenticated;
grant select,insert,update on public.profiles to authenticated;
grant select,insert on public.reservations to authenticated;
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path='' as $$
begin insert into public.profiles(id,full_name,role) values(new.id,new.raw_user_meta_data->>'full_name','customer') on conflict(id) do nothing; return new; end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();
insert into storage.buckets(id,name,public) values('apartment-photos','apartment-photos',true) on conflict(id) do nothing;
create policy "public_read_apartment_photos" on storage.objects for select to anon,authenticated using(bucket_id='apartment-photos');
-- Pas de rôle admin auto-attribué. Les droits d'administration seront ajoutés après vérification du compte propriétaire.
