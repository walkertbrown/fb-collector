-- Member verification workflow
-- Run in Supabase SQL Editor after the initial schema migration.

create type public.verification_status as enum (
  'incomplete',
  'pending',
  'approved',
  'rejected'
);

alter table public.profiles
  add column if not exists email text,
  add column if not exists referred_by text,
  add column if not exists verification_status public.verification_status not null default 'incomplete',
  add column if not exists verified_at timestamptz,
  add column if not exists rejection_reason text,
  add column if not exists is_admin boolean not null default false;

create index if not exists profiles_verification_status_idx
  on public.profiles (verification_status);

-- Sync email onto profile at signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username, email)
  values (
    new.id,
    'user_' || substr(replace(new.id::text, '-', ''), 1, 8),
    new.email
  );
  return new;
end;
$$;

-- Prevent members from approving themselves; allow submit-for-review only.
create or replace function public.profiles_protect_verification()
returns trigger
language plpgsql
as $$
begin
  if coalesce(auth.role(), '') is distinct from 'service_role' then
    if new.verification_status is distinct from old.verification_status then
      if not (
        new.verification_status = 'pending'
        and old.verification_status in ('incomplete', 'rejected')
      ) then
        new.verification_status := old.verification_status;
      end if;
    end if;

    new.verified_at := old.verified_at;
    new.rejection_reason := old.rejection_reason;
    new.is_admin := old.is_admin;
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_protect_verification on public.profiles;

create trigger profiles_protect_verification
  before update on public.profiles
  for each row execute function public.profiles_protect_verification();

-- Backfill email for existing profiles where possible
update public.profiles p
set email = u.email
from auth.users u
where p.id = u.id
  and p.email is null;
