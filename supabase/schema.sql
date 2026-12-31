-- BengalAssist — Supabase schema, Row Level Security and triggers.
-- Run this once in the Supabase SQL editor (Dashboard → SQL → New query → Run).
-- Safe to re-run: every statement is idempotent.

-- ---------------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------------

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  role text not null default 'user' check (role in ('user', 'admin')),
  verified boolean not null default false,
  bio text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  module text not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  owner_name text not null default 'User',
  title text not null,
  description text not null default '',
  category text not null default '',
  location text not null default '',
  status text not null default 'open',
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists items_module_created_idx on public.items (module, created_at desc);
create index if not exists items_owner_idx on public.items (owner_id);
create index if not exists items_status_idx on public.items (status);

create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  path text not null,
  label text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, path)
);

create index if not exists bookmarks_user_idx on public.bookmarks (user_id, created_at desc);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  body text not null default '',
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);

create table if not exists public.votes (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  module text not null,
  created_at timestamptz not null default now(),
  unique (item_id, user_id)
);

create index if not exists votes_item_idx on public.votes (item_id);
create index if not exists votes_module_idx on public.votes (module);

create table if not exists public.contact_requests (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items(id) on delete cascade,
  module text not null,
  requester_id uuid not null references auth.users(id) on delete cascade,
  requester_name text not null default 'User',
  message text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists contact_requests_item_idx on public.contact_requests (item_id);

-- ---------------------------------------------------------------------------
-- 2. Helper functions
-- ---------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Modules whose entries are public community boards. Everything else
-- (personal trackers, saved analyses, letters, case files, verification
-- requests) is visible only to its owner and admins.
create or replace function public.is_public_module(m text)
returns boolean
language sql
immutable
as $$
  select m in (
    'skillswap',
    'needradar',
    'lostlink',
    'reverseworld',
    'thenandnow',
    'achenaki',
    'linefree',
    'kachracash'
  );
$$;

-- ---------------------------------------------------------------------------
-- 3. Triggers
-- ---------------------------------------------------------------------------

-- Create a profile row automatically when a user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, role, verified)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'display_name', ''),
      split_part(coalesce(new.email, 'user'), '@', 1)
    ),
    'user',
    false
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Users may edit their own profile but cannot promote themselves or grant
-- themselves a verified badge. Admins (and SQL editor / service role, where
-- auth.uid() is null) may change role and verified.
create or replace function public.protect_profile_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.role := 'user';
    new.verified := false;
    return new;
  end if;
  new.role := old.role;
  new.verified := old.verified;
  return new;
end;
$$;

drop trigger if exists profiles_protect_columns on public.profiles;
create trigger profiles_protect_columns
  before insert or update on public.profiles
  for each row execute function public.protect_profile_columns();

-- Enforce ownership and integrity on items.
create or replace function public.enforce_item_rules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- SQL editor / service role / auth trigger (no JWT): allow as-is.
  if auth.uid() is null or public.is_admin() then
    new.updated_at := now();
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.owner_id := auth.uid();
    if new.module = 'proofly' then
      new.status := 'pending';
    end if;
    return new;
  end if;

  -- UPDATE: nobody can move an entry to another owner or module.
  new.owner_id := old.owner_id;
  new.owner_name := old.owner_name;
  new.module := old.module;
  new.created_at := old.created_at;

  -- Non-owners may only change `data` (used by LineFree queue tokens,
  -- appointment slots and call-next actions). They cannot edit the listing.
  if old.owner_id is distinct from auth.uid() then
    new.title := old.title;
    new.description := old.description;
    new.category := old.category;
    new.location := old.location;
    new.status := old.status;
  end if;

  -- Verification requests are decided by admins only.
  if old.module = 'proofly' then
    new.status := old.status;
    new.data := old.data;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists items_enforce_rules on public.items;
create trigger items_enforce_rules
  before insert or update on public.items
  for each row execute function public.enforce_item_rules();

-- ---------------------------------------------------------------------------
-- 4. Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.items enable row level security;
alter table public.bookmarks enable row level security;
alter table public.notifications enable row level security;
alter table public.votes enable row level security;
alter table public.contact_requests enable row level security;

-- profiles ------------------------------------------------------------------
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select using (true);

drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles
  for insert with check (id = auth.uid());

drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles
  for update using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- items ---------------------------------------------------------------------
drop policy if exists items_select on public.items;
create policy items_select on public.items
  for select using (
    public.is_admin()
    or owner_id = auth.uid()
    or public.is_public_module(module)
  );

drop policy if exists items_insert on public.items;
create policy items_insert on public.items
  for insert with check (owner_id = auth.uid());

drop policy if exists items_update on public.items;
create policy items_update on public.items
  for update using (
    public.is_admin()
    or owner_id = auth.uid()
    or (module = 'linefree' and auth.role() = 'authenticated')
  )
  with check (
    public.is_admin()
    or owner_id = auth.uid()
    or (module = 'linefree' and auth.role() = 'authenticated')
  );

drop policy if exists items_delete on public.items;
create policy items_delete on public.items
  for delete using (public.is_admin() or owner_id = auth.uid());

-- bookmarks -----------------------------------------------------------------
drop policy if exists bookmarks_select on public.bookmarks;
create policy bookmarks_select on public.bookmarks
  for select using (user_id = auth.uid());

drop policy if exists bookmarks_insert on public.bookmarks;
create policy bookmarks_insert on public.bookmarks
  for insert with check (user_id = auth.uid());

drop policy if exists bookmarks_delete on public.bookmarks;
create policy bookmarks_delete on public.bookmarks
  for delete using (user_id = auth.uid());

-- notifications -------------------------------------------------------------
drop policy if exists notifications_select on public.notifications;
create policy notifications_select on public.notifications
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists notifications_insert on public.notifications;
create policy notifications_insert on public.notifications
  for insert with check (user_id = auth.uid() or public.is_admin());

drop policy if exists notifications_update on public.notifications;
create policy notifications_update on public.notifications
  for update using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

drop policy if exists notifications_delete on public.notifications;
create policy notifications_delete on public.notifications
  for delete using (user_id = auth.uid() or public.is_admin());

-- votes ---------------------------------------------------------------------
drop policy if exists votes_select on public.votes;
create policy votes_select on public.votes
  for select using (true);

drop policy if exists votes_insert on public.votes;
create policy votes_insert on public.votes
  for insert with check (
    user_id = auth.uid()
    and exists (select 1 from public.items i where i.id = item_id)
  );

drop policy if exists votes_delete on public.votes;
create policy votes_delete on public.votes
  for delete using (user_id = auth.uid());

-- contact requests ----------------------------------------------------------
drop policy if exists contact_requests_insert on public.contact_requests;
create policy contact_requests_insert on public.contact_requests
  for insert with check (
    requester_id = auth.uid()
    and exists (select 1 from public.items i where i.id = item_id)
  );

drop policy if exists contact_requests_select on public.contact_requests;
create policy contact_requests_select on public.contact_requests
  for select using (
    requester_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1 from public.items i
      where i.id = item_id and i.owner_id = auth.uid()
    )
  );

drop policy if exists contact_requests_delete on public.contact_requests;
create policy contact_requests_delete on public.contact_requests
  for delete using (public.is_admin() or requester_id = auth.uid());

-- ---------------------------------------------------------------------------
-- 5. Promote the owner to admin (run manually after first sign-up)
-- ---------------------------------------------------------------------------
-- Replace the email, then run once in the SQL editor:
--
--   update public.profiles
--   set role = 'admin', verified = true
--   where id = (select id from auth.users where email = 'YOUR_EMAIL@example.com');
--
-- Also see docs/DEPLOYMENT.md for the full setup checklist.
