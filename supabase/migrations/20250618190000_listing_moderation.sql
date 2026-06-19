-- Admin moderation for listings (auctions, sales, waffles)
-- Mirrors the board_posts moderation pattern: pause (host-fixable) or remove (permanent)

alter table public.auctions
  add column if not exists moderation_status text not null default 'active'
    check (moderation_status in ('active', 'paused', 'removed')),
  add column if not exists moderation_reason text,
  add column if not exists moderated_at timestamptz,
  add column if not exists moderated_by uuid;

alter table public.sales
  add column if not exists moderation_status text not null default 'active'
    check (moderation_status in ('active', 'paused', 'removed')),
  add column if not exists moderation_reason text,
  add column if not exists moderated_at timestamptz,
  add column if not exists moderated_by uuid;

alter table public.waffles
  add column if not exists moderation_status text not null default 'active'
    check (moderation_status in ('active', 'paused', 'removed')),
  add column if not exists moderation_reason text,
  add column if not exists moderated_at timestamptz,
  add column if not exists moderated_by uuid;

create index if not exists auctions_moderation_status_idx on public.auctions (moderation_status);
create index if not exists sales_moderation_status_idx on public.sales (moderation_status);
create index if not exists waffles_moderation_status_idx on public.waffles (moderation_status);
