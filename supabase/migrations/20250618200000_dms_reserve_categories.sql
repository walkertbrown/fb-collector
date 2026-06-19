-- ============================================================
-- Direct Messages
-- ============================================================

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id),
  recipient_id uuid not null references auth.users(id),
  body text,
  image_url text,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  constraint messages_has_content check (body is not null or image_url is not null)
);

alter table public.messages enable row level security;

create policy "messages_select" on public.messages for select
  using (auth.uid() = sender_id or auth.uid() = recipient_id);

create policy "messages_insert" on public.messages for insert
  with check (auth.uid() = sender_id);

create policy "messages_update" on public.messages for update
  using (auth.uid() = recipient_id)
  with check (auth.uid() = recipient_id);

create index messages_recipient_idx on public.messages (recipient_id, created_at desc);
create index messages_sender_idx on public.messages (sender_id, created_at desc);

alter publication supabase_realtime add table public.messages;

-- dm-images storage bucket
insert into storage.buckets (id, name, public)
values ('dm-images', 'dm-images', true)
on conflict (id) do nothing;

create policy "dm_images_upload" on storage.objects for insert
  with check (bucket_id = 'dm-images' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "dm_images_select" on storage.objects for select
  using (bucket_id = 'dm-images');

-- ============================================================
-- Reserve matching
-- ============================================================

alter type public.auction_lot_status add value if not exists 'reserve_not_met';

alter table public.auction_lots
  add column if not exists reserve_offer_bidder_id uuid;

-- ============================================================
-- Categories on listings
-- ============================================================

alter table public.auctions add column if not exists category text;
alter table public.sales    add column if not exists category text;
alter table public.waffles  add column if not exists category text;

create index auctions_category_idx on public.auctions (category);
create index sales_category_idx    on public.sales (category);
create index waffles_category_idx  on public.waffles (category);
