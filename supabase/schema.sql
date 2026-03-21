-- Extensions
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- Profiles map to Supabase auth.users
create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  email text unique not null,
  full_name text,
  avatar_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique,
  owner_id uuid references profiles(id) on delete set null,
  created_at timestamptz default now()
);

create table if not exists memberships (
  profile_id uuid references profiles(id) on delete cascade,
  organization_id uuid references organizations(id) on delete cascade,
  role text not null check (role in ('owner','admin','editor','viewer')),
  created_at timestamptz default now(),
  primary key (profile_id, organization_id)
);

create table if not exists teams (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade,
  name text not null,
  created_at timestamptz default now()
);

create table if not exists social_accounts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade,
  team_id uuid references teams(id) on delete set null,
  platform text not null,
  handle text not null,
  status text default 'connected',
  avatar_url text,
  access_token text,
  refresh_token text,
  token_expires_at timestamptz,
  scopes text[],
  access_expires_at timestamptz,
  created_at timestamptz default now(),
  unique (organization_id, platform, handle)
);

create table if not exists campaigns (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade,
  name text not null,
  objective text,
  starts_at timestamptz,
  ends_at timestamptz,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz default now()
);

create table if not exists templates (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade,
  title text not null,
  body text not null,
  category text,
  industry text,
  image_urls text[],
  tags text[],
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz default now()
);

-- Backfill columns if table pre-existed without them
alter table public.templates add column if not exists category text;
alter table public.templates add column if not exists industry text;
alter table public.templates add column if not exists image_urls text[];

create table if not exists media_assets (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade,
  uploaded_by uuid references profiles(id) on delete set null,
  title text not null,
  url text not null,
  storage_path text,
  type text not null,
  tags text[],
  created_at timestamptz default now()
);

-- Backfill column if table pre-existed without it
alter table public.media_assets add column if not exists storage_path text;

create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade,
  campaign_id uuid references campaigns(id) on delete set null,
  author_id uuid references profiles(id) on delete set null,
  social_account_id uuid references social_accounts(id) on delete set null,
  template_id uuid references templates(id) on delete set null,
  status text not null default 'draft' check (status in ('draft','scheduled','published','failed')),
  content text not null,
  media_ids uuid[],
  scheduled_for timestamptz,
  published_at timestamptz,
  timezone text default 'UTC',
  created_at timestamptz default now()
);

create table if not exists hashtags (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade,
  tag text not null,
  created_at timestamptz default now(),
  unique (organization_id, tag)
);

create table if not exists post_hashtags (
  post_id uuid references posts(id) on delete cascade,
  hashtag_id uuid references hashtags(id) on delete cascade,
  primary key (post_id, hashtag_id)
);

create table if not exists schedules (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade,
  post_id uuid references posts(id) on delete cascade,
  slot timestamptz not null,
  recurrence text,
  created_at timestamptz default now()
);

create table if not exists bulk_imports (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade,
  created_by uuid references profiles(id) on delete set null,
  filename text,
  total_rows int not null default 0,
  created_count int not null default 0,
  failed_count int not null default 0,
  created_at timestamptz default now()
);

create table if not exists bulk_import_rows (
  id uuid primary key default gen_random_uuid(),
  bulk_import_id uuid references bulk_imports(id) on delete cascade,
  organization_id uuid references organizations(id) on delete cascade,
  row_index int not null,
  platform text,
  content text,
  media_url text,
  scheduled_time timestamptz,
  hashtags text[],
  status text not null default 'pending' check (status in ('pending','scheduled','failed')),
  error_message text,
  post_id uuid references posts(id) on delete set null,
  schedule_id uuid references schedules(id) on delete set null,
  created_at timestamptz default now(),
  unique (bulk_import_id, row_index)
);

create index if not exists bulk_imports_org_created_idx on bulk_imports (organization_id, created_at desc);
create index if not exists bulk_import_rows_import_idx on bulk_import_rows (bulk_import_id, row_index);

create table if not exists analytics_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade,
  post_id uuid references posts(id) on delete cascade,
  metric text not null,
  value numeric not null,
  recorded_at timestamptz default now()
);

create table if not exists short_links (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade,
  created_by uuid references profiles(id) on delete set null,
  code text not null,
  long_url text not null,
  clicks bigint not null default 0,
  last_clicked_at timestamptz,
  created_at timestamptz default now(),
  unique (organization_id, code)
);

create index if not exists short_links_org_code_idx on short_links (organization_id, code);
create unique index if not exists short_links_code_unique on short_links (code);

create table if not exists short_link_clicks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade,
  short_link_id uuid references short_links(id) on delete cascade,
  clicked_at timestamptz default now(),
  referer text,
  user_agent text,
  ip_hash text,
  meta jsonb default '{}'::jsonb
);

create index if not exists short_link_clicks_org_clicked_idx on short_link_clicks (organization_id, clicked_at desc);

create table if not exists comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references posts(id) on delete cascade,
  author_id uuid references profiles(id) on delete set null,
  content text not null,
  created_at timestamptz default now()
);

create table if not exists mentions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade,
  social_account_id uuid references social_accounts(id) on delete set null,
  platform text not null,
  sender_handle text,
  content text not null,
  occurred_at timestamptz default now(),
  status text not null default 'open' check (status in ('open','resolved')),
  resolved_at timestamptz
);

create index if not exists mentions_org_status_idx on mentions (organization_id, status, occurred_at desc);

create table if not exists direct_messages (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade,
  social_account_id uuid references social_accounts(id) on delete set null,
  platform text not null,
  sender_handle text,
  content text not null,
  occurred_at timestamptz default now(),
  status text not null default 'open' check (status in ('open','resolved')),
  resolved_at timestamptz
);

create index if not exists direct_messages_org_status_idx on direct_messages (organization_id, status, occurred_at desc);

-- Trending hashtags helper (used for hashtag suggestions)
create or replace function public.trending_hashtags(org_id uuid, days int default 30, lim int default 20)
returns table(tag text, uses bigint)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_org_member(org_id) then
    raise exception 'forbidden';
  end if;

  return query
  select h.tag, count(*)::bigint as uses
  from post_hashtags ph
  join posts p on p.id = ph.post_id
  join hashtags h on h.id = ph.hashtag_id
  where p.organization_id = org_id
    and p.created_at >= now() - make_interval(days => days)
  group by h.tag
  order by uses desc
  limit lim;
end$$;

grant execute on function public.trending_hashtags(uuid, int, int) to authenticated;

create table if not exists reports (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade,
  title text not null,
  body text,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz default now()
);

create table if not exists integrations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade,
  name text not null,
  status text default 'connected',
  config jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

create table if not exists webhooks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade,
  target_url text not null,
  event text not null,
  secret text,
  created_at timestamptz default now()
);

create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade,
  actor_id uuid references profiles(id) on delete set null,
  action text not null,
  entity text,
  meta jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

create table if not exists post_approvals (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade,
  post_id uuid unique references posts(id) on delete cascade,
  requested_by uuid references profiles(id) on delete set null,
  decided_by uuid references profiles(id) on delete set null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  note text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Helper to check membership
create or replace function public.is_org_member(org_id uuid)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists(
    select 1 from memberships m
    where m.organization_id = org_id
      and m.profile_id = auth.uid()
  );
$$;

-- Enable RLS and basic policies
alter table profiles enable row level security;
alter table organizations enable row level security;
alter table memberships enable row level security;
alter table teams enable row level security;
alter table social_accounts enable row level security;
alter table campaigns enable row level security;
alter table templates enable row level security;
alter table media_assets enable row level security;
alter table posts enable row level security;
alter table hashtags enable row level security;
alter table post_hashtags enable row level security;
alter table schedules enable row level security;
alter table bulk_imports enable row level security;
alter table bulk_import_rows enable row level security;
alter table analytics_events enable row level security;
alter table comments enable row level security;
alter table short_links enable row level security;
alter table short_link_clicks enable row level security;
alter table mentions enable row level security;
alter table direct_messages enable row level security;
alter table reports enable row level security;
alter table integrations enable row level security;
alter table webhooks enable row level security;
alter table audit_logs enable row level security;
alter table post_approvals enable row level security;

-- Profiles
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
      and policyname = 'Profiles select own'
  ) then
    execute 'create policy "Profiles select own" on profiles for select using (auth.uid() = id)';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
      and policyname = 'Profiles insert own'
  ) then
    execute 'create policy "Profiles insert own" on profiles for insert with check (auth.uid() = id)';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
      and policyname = 'Profiles update own'
  ) then
    execute 'create policy "Profiles update own" on profiles for update using (auth.uid() = id) with check (auth.uid() = id)';
  end if;
end$$;

-- Organizations + memberships
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'organizations'
      and policyname = 'Org readable to members'
  ) then
    execute 'create policy "Org readable to members" on organizations for select using (is_org_member(id))';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'organizations'
      and policyname = 'Org write for owners/admins'
  ) then
    execute $pol$
      create policy "Org write for owners/admins" on organizations
        for all using (
          exists(select 1 from memberships m where m.organization_id = id and m.profile_id = auth.uid() and m.role in ('owner','admin'))
        )
    $pol$;
  end if;
end$$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'memberships'
      and policyname = 'Membership read/write for members'
  ) then
    execute 'create policy "Membership read/write for members" on memberships for all using (is_org_member(organization_id))';
  end if;
end$$;

-- Generic policy template
do $$
declare
  tbl text;
  read_policy text;
  write_policy text;
begin
  foreach tbl in array array[
    'teams','social_accounts','campaigns','templates','media_assets','posts','hashtags','schedules','bulk_imports','bulk_import_rows','analytics_events','short_links','short_link_clicks','mentions','direct_messages','reports','integrations','webhooks','audit_logs','post_approvals'
  ]
  loop
    read_policy := tbl || ' read';
    write_policy := tbl || ' write';

    if not exists (
      select 1 from pg_policies
      where schemaname = 'public'
        and tablename = tbl
        and policyname = read_policy
    ) then
      execute format('create policy "%s" on %I for select using (is_org_member(organization_id));', read_policy, tbl);
    end if;

    if not exists (
      select 1 from pg_policies
      where schemaname = 'public'
        and tablename = tbl
        and policyname = write_policy
    ) then
      execute format('create policy "%s" on %I for all using (is_org_member(organization_id));', write_policy, tbl);
    end if;
  end loop;
end$$;

-- Post approvals: members can read; members can request; owners/admins can decide
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'post_approvals'
      and policyname = 'post_approvals request'
  ) then
    execute $pol$
      create policy "post_approvals request" on post_approvals
        for insert with check (is_org_member(organization_id) and requested_by = auth.uid())
    $pol$;
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'post_approvals'
      and policyname = 'post_approvals decide'
  ) then
    execute $pol$
      create policy "post_approvals decide" on post_approvals
        for update using (
          exists(
            select 1 from memberships m
            where m.organization_id = organization_id
              and m.profile_id = auth.uid()
              and m.role in ('owner','admin')
          )
        ) with check (
          exists(
            select 1 from memberships m
            where m.organization_id = organization_id
              and m.profile_id = auth.uid()
              and m.role in ('owner','admin')
          )
        )
    $pol$;
  end if;
end$$;

-- Comments + post_hashtags derive org from posts
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'comments'
      and policyname = 'comments read'
  ) then
    execute $pol$
      create policy "comments read" on comments
        for select using (
          exists(select 1 from posts p where p.id = post_id and is_org_member(p.organization_id))
        )
    $pol$;
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'comments'
      and policyname = 'comments write'
  ) then
    execute $pol$
      create policy "comments write" on comments
        for all using (
          exists(select 1 from posts p where p.id = post_id and is_org_member(p.organization_id))
        ) with check (
          exists(select 1 from posts p where p.id = post_id and is_org_member(p.organization_id))
        )
    $pol$;
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'post_hashtags'
      and policyname = 'post_hashtags read'
  ) then
    execute $pol$
      create policy "post_hashtags read" on post_hashtags
        for select using (
          exists(select 1 from posts p where p.id = post_id and is_org_member(p.organization_id))
        )
    $pol$;
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'post_hashtags'
      and policyname = 'post_hashtags write'
  ) then
    execute $pol$
      create policy "post_hashtags write" on post_hashtags
        for all using (
          exists(select 1 from posts p where p.id = post_id and is_org_member(p.organization_id))
        ) with check (
          exists(select 1 from posts p where p.id = post_id and is_org_member(p.organization_id))
        )
    $pol$;
  end if;
end$$;
