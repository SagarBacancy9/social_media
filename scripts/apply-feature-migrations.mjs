import { Client } from "pg";

async function main() {
  const supabaseDbUrl = process.env.SUPABASE_DB_URL;
  if (!supabaseDbUrl) throw new Error("Missing SUPABASE_DB_URL");

  const url = new URL(supabaseDbUrl);
  const client = new Client({
    host: url.hostname,
    port: url.port ? Number(url.port) : 5432,
    database: url.pathname.replace(/^\//, "") || "postgres",
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    ssl: { rejectUnauthorized: false },
  });

  await client.connect();
  try {
    await client.query("begin");

    await client.query(`alter table public.media_assets add column if not exists storage_path text;`);
    await client.query(`alter table public.templates add column if not exists category text;`);
    await client.query(`alter table public.templates add column if not exists industry text;`);
    await client.query(`alter table public.templates add column if not exists image_urls text[];`);

    await client.query(`
      create table if not exists public.short_links (
        id uuid primary key default gen_random_uuid(),
        organization_id uuid references public.organizations(id) on delete cascade,
        created_by uuid references public.profiles(id) on delete set null,
        code text not null,
        long_url text not null,
        clicks bigint not null default 0,
        last_clicked_at timestamptz,
        created_at timestamptz default now(),
        unique (organization_id, code)
      );
    `);
    await client.query(`create index if not exists short_links_org_code_idx on public.short_links (organization_id, code);`);
    await client.query(`create unique index if not exists short_links_code_unique on public.short_links (code);`);

    await client.query(`
      create table if not exists public.short_link_clicks (
        id uuid primary key default gen_random_uuid(),
        organization_id uuid references public.organizations(id) on delete cascade,
        short_link_id uuid references public.short_links(id) on delete cascade,
        clicked_at timestamptz default now(),
        referer text,
        user_agent text,
        ip_hash text,
        meta jsonb default '{}'::jsonb
      );
    `);
    await client.query(
      `create index if not exists short_link_clicks_org_clicked_idx on public.short_link_clicks (organization_id, clicked_at desc);`
    );

    await client.query(`
      create table if not exists public.mentions (
        id uuid primary key default gen_random_uuid(),
        organization_id uuid references public.organizations(id) on delete cascade,
        social_account_id uuid references public.social_accounts(id) on delete set null,
        platform text not null,
        sender_handle text,
        content text not null,
        occurred_at timestamptz default now(),
        status text not null default 'open' check (status in ('open','resolved')),
        resolved_at timestamptz
      );
    `);
    await client.query(`create index if not exists mentions_org_status_idx on public.mentions (organization_id, status, occurred_at desc);`);

    await client.query(`
      create table if not exists public.direct_messages (
        id uuid primary key default gen_random_uuid(),
        organization_id uuid references public.organizations(id) on delete cascade,
        social_account_id uuid references public.social_accounts(id) on delete set null,
        platform text not null,
        sender_handle text,
        content text not null,
        occurred_at timestamptz default now(),
        status text not null default 'open' check (status in ('open','resolved')),
        resolved_at timestamptz
      );
    `);
    await client.query(
      `create index if not exists direct_messages_org_status_idx on public.direct_messages (organization_id, status, occurred_at desc);`
    );

    await client.query(`
      create table if not exists public.bulk_imports (
        id uuid primary key default gen_random_uuid(),
        organization_id uuid references public.organizations(id) on delete cascade,
        created_by uuid references public.profiles(id) on delete set null,
        filename text,
        total_rows int not null default 0,
        created_count int not null default 0,
        failed_count int not null default 0,
        created_at timestamptz default now()
      );
    `);
    await client.query(
      `create index if not exists bulk_imports_org_created_idx on public.bulk_imports (organization_id, created_at desc);`
    );

    await client.query(`
      create table if not exists public.bulk_import_rows (
        id uuid primary key default gen_random_uuid(),
        bulk_import_id uuid references public.bulk_imports(id) on delete cascade,
        organization_id uuid references public.organizations(id) on delete cascade,
        row_index int not null,
        platform text,
        content text,
        media_url text,
        scheduled_time timestamptz,
        hashtags text[],
        status text not null default 'pending' check (status in ('pending','scheduled','failed')),
        error_message text,
        post_id uuid references public.posts(id) on delete set null,
        schedule_id uuid references public.schedules(id) on delete set null,
        created_at timestamptz default now(),
        unique (bulk_import_id, row_index)
      );
    `);
    await client.query(`create index if not exists bulk_import_rows_import_idx on public.bulk_import_rows (bulk_import_id, row_index);`);

    await client.query("commit");

    await client.query(`alter table public.short_links enable row level security;`);
    await client.query(`alter table public.short_link_clicks enable row level security;`);
    await client.query(`alter table public.mentions enable row level security;`);
    await client.query(`alter table public.direct_messages enable row level security;`);
    await client.query(`alter table public.bulk_imports enable row level security;`);
    await client.query(`alter table public.bulk_import_rows enable row level security;`);

    await client.query(`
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
        from public.post_hashtags ph
        join public.posts p on p.id = ph.post_id
        join public.hashtags h on h.id = ph.hashtag_id
        where p.organization_id = org_id
          and p.created_at >= now() - make_interval(days => days)
        group by h.tag
        order by uses desc
        limit lim;
      end$$;
    `);
    await client.query(`grant execute on function public.trending_hashtags(uuid, int, int) to authenticated;`);

    await client.query(`
      do $$
      declare
        tbl text;
        read_policy text;
        write_policy text;
      begin
        foreach tbl in array array['short_links','short_link_clicks','mentions','direct_messages','bulk_imports','bulk_import_rows']
        loop
          read_policy := tbl || ' read';
          write_policy := tbl || ' write';

          if not exists (
            select 1 from pg_policies
            where schemaname = 'public'
              and tablename = tbl
              and policyname = read_policy
          ) then
            execute format('create policy "%s" on %I for select using (public.is_org_member(organization_id));', read_policy, tbl);
          end if;

          if not exists (
            select 1 from pg_policies
            where schemaname = 'public'
              and tablename = tbl
              and policyname = write_policy
          ) then
            execute format('create policy "%s" on %I for all using (public.is_org_member(organization_id));', write_policy, tbl);
          end if;
        end loop;
      end$$;
    `);

    await client.query(`notify pgrst, 'reload schema';`);
    await client.query(`select pg_notify('pgrst', 'reload schema');`);
    console.log("MIGRATIONS_OK");
  } catch (err) {
    await client.query("rollback");
    throw err;
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
