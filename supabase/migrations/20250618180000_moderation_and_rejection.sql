-- Track when a member was last rejected (for 30-day reapply cooldown)
alter table public.profiles
  add column if not exists rejected_at timestamptz;

-- Board post moderation: admins can pause or remove posts
alter table public.board_posts
  add column if not exists moderation_status text not null default 'active'
    check (moderation_status in ('active', 'paused', 'removed')),
  add column if not exists moderation_reason text,
  add column if not exists moderated_at timestamptz,
  add column if not exists moderated_by uuid;

create index if not exists board_posts_moderation_status_idx
  on public.board_posts (moderation_status);

-- Enable realtime on auction_lots so clients can subscribe to bid updates
alter publication supabase_realtime add table public.auction_lots;
