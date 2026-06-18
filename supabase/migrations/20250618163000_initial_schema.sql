-- FB Collector v1 schema
-- Run this in the SQL Editor of your Supabase project (Dashboard → SQL → New query)

-- Extensions
create extension if not exists "pgcrypto";

-- Enums
create type public.post_type as enum (
  'discussion',
  'wants',
  'showcase',
  'for_sale',
  'auction',
  'waffle'
);

create type public.listing_kind as enum ('sale', 'auction', 'waffle');

create type public.waffle_status as enum ('draft', 'open', 'closed', 'drawn', 'cancelled');

create type public.waffle_spot_status as enum (
  'available',
  'claimed',
  'pending_payment',
  'paid',
  'amoe'
);

create type public.auction_status as enum ('draft', 'scheduled', 'live', 'ended', 'cancelled');

create type public.auction_close_type as enum ('hard', 'auto_extend');

create type public.auction_lot_status as enum ('pending', 'live', 'sold', 'unsold', 'cancelled');

create type public.sale_status as enum ('active', 'pending_payment', 'sold', 'cancelled');

create type public.flag_status as enum ('active', 'disputed', 'resolved', 'dismissed');

create type public.transaction_kind as enum ('waffle', 'auction_lot', 'sale');

-- Profiles
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique not null,
  display_name text,
  bio text,
  avatar_url text,
  facebook_handle text,
  instagram_handle text,
  venmo_handle text,
  paypal_handle text,
  cashapp_handle text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[a-zA-Z0-9_]{3,30}$'),
  profile_complete boolean not null default false
);

create index profiles_username_idx on public.profiles (username);

-- Board posts (community + listing promos)
create table public.board_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  post_type public.post_type not null default 'discussion',
  title text not null,
  body text not null default '',
  linked_listing_kind public.listing_kind,
  linked_listing_id uuid,
  is_pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint board_posts_linked_listing_consistency check (
    (linked_listing_kind is null and linked_listing_id is null)
    or (linked_listing_kind is not null and linked_listing_id is not null)
  )
);

create index board_posts_created_at_idx on public.board_posts (created_at desc);
create index board_posts_post_type_idx on public.board_posts (post_type);
create index board_posts_author_id_idx on public.board_posts (author_id);
create index board_posts_linked_listing_idx on public.board_posts (linked_listing_kind, linked_listing_id);

-- Waffles (raffles / tacos)
create table public.waffles (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  description text not null default '',
  image_url text,
  donation_per_spot numeric(10, 2) not null check (donation_per_spot > 0),
  total_spots integer not null check (total_spots > 0),
  status public.waffle_status not null default 'draft',
  ends_at timestamptz,
  amoe_enabled boolean not null default true,
  amoe_instructions text not null default 'Email the host to request a free thank-you entry. No donation required.',
  draw_seed text,
  draw_hash text,
  winning_spot_id uuid,
  drawn_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index waffles_host_id_idx on public.waffles (host_id);
create index waffles_status_idx on public.waffles (status);
create index waffles_ends_at_idx on public.waffles (ends_at);

create table public.waffle_spots (
  id uuid primary key default gen_random_uuid(),
  waffle_id uuid not null references public.waffles (id) on delete cascade,
  spot_number integer not null check (spot_number > 0),
  claimant_id uuid references public.profiles (id) on delete set null,
  status public.waffle_spot_status not null default 'available',
  payment_reference text,
  payment_proof_url text,
  claimed_at timestamptz,
  paid_at timestamptz,
  unique (waffle_id, spot_number)
);

create index waffle_spots_waffle_id_idx on public.waffle_spots (waffle_id);
create index waffle_spots_claimant_id_idx on public.waffle_spots (claimant_id);

alter table public.waffles
  add constraint waffles_winning_spot_fkey
  foreign key (winning_spot_id) references public.waffle_spots (id) on delete set null;

-- Auctions
create table public.auctions (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  description text not null default '',
  status public.auction_status not null default 'draft',
  starts_at timestamptz,
  ends_at timestamptz,
  close_type public.auction_close_type not null default 'hard',
  extend_window_minutes integer not null default 3 check (extend_window_minutes >= 0),
  extend_by_minutes integer not null default 3 check (extend_by_minutes >= 0),
  payment_window_hours integer not null default 48 check (payment_window_hours > 0),
  host_fee_paid boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index auctions_host_id_idx on public.auctions (host_id);
create index auctions_status_idx on public.auctions (status);
create index auctions_ends_at_idx on public.auctions (ends_at);

create table public.auction_lots (
  id uuid primary key default gen_random_uuid(),
  auction_id uuid not null references public.auctions (id) on delete cascade,
  lot_number integer not null check (lot_number > 0),
  title text not null,
  description text not null default '',
  image_url text,
  condition_notes text,
  grade text,
  cert_number text,
  has_signature boolean not null default false,
  signature_verified boolean not null default false,
  signature_auth_company text,
  signature_cert_number text,
  starting_bid numeric(10, 2) not null default 1 check (starting_bid >= 0),
  current_bid numeric(10, 2) not null default 0 check (current_bid >= 0),
  reserve_price numeric(10, 2) check (reserve_price is null or reserve_price >= 0),
  bid_increment numeric(10, 2) not null default 1 check (bid_increment > 0),
  winner_id uuid references public.profiles (id) on delete set null,
  winning_bid numeric(10, 2) check (winning_bid is null or winning_bid >= 0),
  status public.auction_lot_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (auction_id, lot_number),
  constraint auction_lots_signature_rules check (
    (has_signature = false)
    or (
      signature_verified = true
      and signature_auth_company is not null
      and signature_cert_number is not null
    )
    or (signature_verified = false)
  )
);

create index auction_lots_auction_id_idx on public.auction_lots (auction_id);
create index auction_lots_winner_id_idx on public.auction_lots (winner_id);

create table public.auction_bids (
  id uuid primary key default gen_random_uuid(),
  lot_id uuid not null references public.auction_lots (id) on delete cascade,
  bidder_id uuid not null references public.profiles (id) on delete cascade,
  amount numeric(10, 2) not null check (amount > 0),
  created_at timestamptz not null default now()
);

create index auction_bids_lot_id_idx on public.auction_bids (lot_id, created_at desc);
create index auction_bids_bidder_id_idx on public.auction_bids (bidder_id);

-- Direct sales
create table public.sales (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  description text not null default '',
  image_url text,
  price numeric(10, 2) not null check (price > 0),
  condition_notes text,
  grade text,
  cert_number text,
  has_signature boolean not null default false,
  signature_verified boolean not null default false,
  signature_auth_company text,
  signature_cert_number text,
  status public.sale_status not null default 'active',
  buyer_id uuid references public.profiles (id) on delete set null,
  payment_window_hours integer not null default 48 check (payment_window_hours > 0),
  sold_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sales_signature_rules check (
    (has_signature = false)
    or (signature_auth_company is not null)
  )
);

create index sales_seller_id_idx on public.sales (seller_id);
create index sales_status_idx on public.sales (status);
create index sales_buyer_id_idx on public.sales (buyer_id);

-- Reputation flags
create table public.flags (
  id uuid primary key default gen_random_uuid(),
  flagged_user_id uuid not null references public.profiles (id) on delete cascade,
  flagger_id uuid not null references public.profiles (id) on delete cascade,
  transaction_kind public.transaction_kind not null,
  transaction_id uuid not null,
  reason text not null,
  status public.flag_status not null default 'active',
  payment_proof_url text,
  dispute_notes text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  constraint flags_not_self check (flagged_user_id <> flagger_id)
);

create index flags_flagged_user_id_idx on public.flags (flagged_user_id);
create index flags_status_idx on public.flags (status);
create index flags_transaction_idx on public.flags (transaction_kind, transaction_id);

-- Updated-at helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger board_posts_set_updated_at
  before update on public.board_posts
  for each row execute function public.set_updated_at();

create trigger waffles_set_updated_at
  before update on public.waffles
  for each row execute function public.set_updated_at();

create trigger auctions_set_updated_at
  before update on public.auctions
  for each row execute function public.set_updated_at();

create trigger auction_lots_set_updated_at
  before update on public.auction_lots
  for each row execute function public.set_updated_at();

create trigger sales_set_updated_at
  before update on public.sales
  for each row execute function public.set_updated_at();

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username)
  values (
    new.id,
    'user_' || substr(replace(new.id::text, '-', ''), 1, 8)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Seed waffle spots when a waffle opens
create or replace function public.seed_waffle_spots(p_waffle_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  spot_count integer;
begin
  select total_spots into spot_count from public.waffles where id = p_waffle_id;
  if spot_count is null then
    raise exception 'Waffle not found';
  end if;

  insert into public.waffle_spots (waffle_id, spot_number)
  select p_waffle_id, generate_series(1, spot_count);
end;
$$;

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.board_posts enable row level security;
alter table public.waffles enable row level security;
alter table public.waffle_spots enable row level security;
alter table public.auctions enable row level security;
alter table public.auction_lots enable row level security;
alter table public.auction_bids enable row level security;
alter table public.sales enable row level security;
alter table public.flags enable row level security;

-- Profiles
create policy "Profiles are viewable by everyone"
  on public.profiles for select
  using (true);

create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Board posts
create policy "Board posts are viewable by everyone"
  on public.board_posts for select
  using (true);

create policy "Authenticated users can create board posts"
  on public.board_posts for insert
  to authenticated
  with check (auth.uid() = author_id);

create policy "Authors can update own board posts"
  on public.board_posts for update
  to authenticated
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id);

create policy "Authors can delete own board posts"
  on public.board_posts for delete
  to authenticated
  using (auth.uid() = author_id);

-- Waffles
create policy "Public waffles are viewable by everyone"
  on public.waffles for select
  using (status <> 'draft' or auth.uid() = host_id);

create policy "Hosts can create waffles"
  on public.waffles for insert
  to authenticated
  with check (auth.uid() = host_id);

create policy "Hosts can update own waffles"
  on public.waffles for update
  to authenticated
  using (auth.uid() = host_id)
  with check (auth.uid() = host_id);

create policy "Hosts can delete own draft waffles"
  on public.waffles for delete
  to authenticated
  using (auth.uid() = host_id and status = 'draft');

-- Waffle spots
create policy "Waffle spots are viewable by everyone"
  on public.waffle_spots for select
  using (true);

create policy "Authenticated users can claim spots"
  on public.waffle_spots for update
  to authenticated
  using (true)
  with check (
    auth.uid() = claimant_id
    or exists (
      select 1 from public.waffles w
      where w.id = waffle_id and w.host_id = auth.uid()
    )
  );

-- Auctions
create policy "Public auctions are viewable by everyone"
  on public.auctions for select
  using (status <> 'draft' or auth.uid() = host_id);

create policy "Hosts can create auctions"
  on public.auctions for insert
  to authenticated
  with check (auth.uid() = host_id);

create policy "Hosts can update own auctions"
  on public.auctions for update
  to authenticated
  using (auth.uid() = host_id)
  with check (auth.uid() = host_id);

create policy "Hosts can delete own draft auctions"
  on public.auctions for delete
  to authenticated
  using (auth.uid() = host_id and status = 'draft');

-- Auction lots
create policy "Auction lots are viewable by everyone"
  on public.auction_lots for select
  using (true);

create policy "Auction hosts can manage lots"
  on public.auction_lots for all
  to authenticated
  using (
    exists (
      select 1 from public.auctions a
      where a.id = auction_id and a.host_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.auctions a
      where a.id = auction_id and a.host_id = auth.uid()
    )
  );

-- Auction bids
create policy "Auction bids are viewable by everyone"
  on public.auction_bids for select
  using (true);

create policy "Authenticated users can place bids"
  on public.auction_bids for insert
  to authenticated
  with check (auth.uid() = bidder_id);

-- Sales
create policy "Public sales are viewable by everyone"
  on public.sales for select
  using (status <> 'cancelled' or auth.uid() = seller_id);

create policy "Sellers can create sales"
  on public.sales for insert
  to authenticated
  with check (auth.uid() = seller_id);

create policy "Sellers can update own sales"
  on public.sales for update
  to authenticated
  using (auth.uid() = seller_id)
  with check (auth.uid() = seller_id);

create policy "Sellers can delete own active sales"
  on public.sales for delete
  to authenticated
  using (auth.uid() = seller_id and status = 'active');

-- Flags
create policy "Flags are viewable by everyone"
  on public.flags for select
  using (true);

create policy "Authenticated users can create flags"
  on public.flags for insert
  to authenticated
  with check (auth.uid() = flagger_id);

create policy "Involved parties can update flags"
  on public.flags for update
  to authenticated
  using (auth.uid() = flagger_id or auth.uid() = flagged_user_id)
  with check (auth.uid() = flagger_id or auth.uid() = flagged_user_id);

-- Storage bucket for listing images
insert into storage.buckets (id, name, public)
values ('listing-images', 'listing-images', true)
on conflict (id) do nothing;

create policy "Listing images are publicly accessible"
  on storage.objects for select
  using (bucket_id = 'listing-images');

create policy "Authenticated users can upload listing images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'listing-images'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can update own listing images"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'listing-images'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can delete own listing images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'listing-images'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
