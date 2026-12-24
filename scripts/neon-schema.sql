-- KP Verse Full-Stack PostgreSQL Schema (Neon compatible — no Supabase-only roles required)
-- Run in Neon SQL Editor (dev branch first, then production branch).
-- All tables are accessed exclusively server-side through Vercel Functions via DATABASE_URL.

begin;

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Privacy-First Analytics (compatible with existing kp_analytics_* RPCs)
-- ---------------------------------------------------------------------------
create table if not exists public.kp_analytics_meta (
  singleton boolean primary key default true check (singleton),
  started_at timestamptz not null default now()
);
insert into public.kp_analytics_meta(singleton) values(true) on conflict do nothing;

create table if not exists public.kp_analytics_visitors (
  visitor text primary key check (visitor ~ '^[0-9a-f]{64}$'),
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
create index if not exists kp_analytics_last_seen_idx on public.kp_analytics_visitors(last_seen);

create table if not exists public.kp_analytics_events (
  id uuid primary key,
  visitor text not null references public.kp_analytics_visitors(visitor),
  kind text not null check(kind in ('page_view','resume_click','kai_open','enquiry_success')),
  page text not null check(page in (
    'index','about','education','skills','projects','experience','case-studies',
    'business','hub-products','hub-clients','hub-students','hub-research','hub-startups','contact'
  )),
  device text not null check(device in ('desktop','tablet','mobile','unknown')),
  source text not null check(source in ('direct','internal','search','social','external')),
  country text check(country ~ '^[A-Z]{2}$'),
  day date not null default ((now() at time zone 'Asia/Kolkata')::date)
);
create index if not exists kp_analytics_events_day_kind_idx on public.kp_analytics_events(day, kind);
create index if not exists kp_analytics_events_visitor_idx on public.kp_analytics_events(visitor);

create or replace function public.kp_analytics_record(
  p_id uuid, p_visitor text, p_kind text, p_page text, p_device text, p_source text, p_country text
)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare inserted integer;
begin
  if p_kind = 'heartbeat' then
    update public.kp_analytics_visitors set last_seen = now() where visitor = p_visitor;
    return found;
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_id::text, 0));
  if exists(select 1 from public.kp_analytics_events where id = p_id) then
    return exists(
      select 1 from public.kp_analytics_events
      where id = p_id and visitor = p_visitor and kind = p_kind and page = p_page
    );
  end if;
  if p_kind = 'page_view' then
    insert into public.kp_analytics_visitors(visitor) values(p_visitor)
      on conflict(visitor) do update set last_seen = now();
  elsif not exists(select 1 from public.kp_analytics_visitors where visitor = p_visitor) then
    return false;
  end if;
  insert into public.kp_analytics_events(id, visitor, kind, page, device, source, country)
    values(p_id, p_visitor, p_kind, p_page, p_device, p_source, p_country)
    on conflict(id) do nothing;
  get diagnostics inserted = row_count;
  return inserted = 1;
end;
$$;

create or replace function public.kp_analytics_summary()
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'visitors', (select count(distinct visitor) from public.kp_analytics_events where kind = 'page_view'),
    'views', (select count(*) from public.kp_analytics_events where kind = 'page_view'),
    'today', (select count(distinct visitor) from public.kp_analytics_events where kind = 'page_view' and day = (now() at time zone 'Asia/Kolkata')::date),
    'active', (select count(*) from public.kp_analytics_visitors where last_seen >= now() - interval '5 minutes'),
    'countries', (select count(distinct country) from public.kp_analytics_events where kind = 'page_view'),
    'since', (select started_at from public.kp_analytics_meta where singleton)
  );
$$;

create or replace function public.kp_analytics_report(p_days integer)
returns jsonb language sql stable security invoker set search_path = '' as $$
  with bounds as (
    select (now() at time zone 'Asia/Kolkata')::date as today,
      case when p_days = 0 then '-infinity'::date
           else (now() at time zone 'Asia/Kolkata')::date - (greatest(1, least(p_days, 30)) - 1) end as start_day
  ), selected as (
    select e.* from public.kp_analytics_events e, bounds b where e.day between b.start_day and b.today
  ), views as (select * from selected where kind = 'page_view'),
  unique_visitors as (select visitor, count(distinct day) as days_seen from views group by visitor),
  cohorts as (
    select u.visitor, ((v.first_seen at time zone 'Asia/Kolkata')::date < b.start_day or u.days_seen > 1) as is_returning
    from unique_visitors u join public.kp_analytics_visitors v using(visitor), bounds b
  ), daily as (
    select d::date as day, count(v.id) as views, count(distinct v.visitor) as visitors
    from bounds b
    cross join lateral generate_series(
      greatest(b.start_day, b.today - 29, (select (started_at at time zone 'Asia/Kolkata')::date from public.kp_analytics_meta))::timestamp,
      b.today::timestamp,
      interval '1 day'
    ) d
    left join views v on v.day = d::date
    group by d
  ),
  page_counts as (select page as label, count(*) as count from views group by page),
  device_counts as (select device as label, count(*) as count from views group by device),
  source_counts as (select source as label, count(*) as count from views group by source),
  country_counts as (select coalesce(country, 'Unknown') as label, count(*) as count from views group by country)
  select jsonb_build_object(
    'since', (select started_at from public.kp_analytics_meta where singleton),
    'range', p_days,
    'totals', jsonb_build_object(
      'visitors', (select count(*) from unique_visitors),
      'views', (select count(*) from views),
      'business', (select count(*) from views where page = 'business'),
      'resume', (select count(*) from selected where kind = 'resume_click'),
      'kai', (select count(*) from selected where kind = 'kai_open'),
      'enquiries', (select count(*) from selected where kind = 'enquiry_success'),
      'new', (select count(*) from cohorts where not is_returning),
      'returning', (select count(*) from cohorts where is_returning)
    ),
    'daily', coalesce((select jsonb_agg(to_jsonb(d) order by d.day) from daily d), '[]'::jsonb),
    'pages', coalesce((select jsonb_agg(to_jsonb(c) order by c.count desc, c.label) from page_counts c), '[]'::jsonb),
    'devices', coalesce((select jsonb_agg(to_jsonb(c) order by c.count desc, c.label) from device_counts c), '[]'::jsonb),
    'sources', coalesce((select jsonb_agg(to_jsonb(c) order by c.count desc, c.label) from source_counts c), '[]'::jsonb),
    'countries', coalesce((select jsonb_agg(to_jsonb(c) order by c.count desc, c.label) from country_counts c), '[]'::jsonb)
  );
$$;

-- ---------------------------------------------------------------------------
-- 2. Contact Messages (replaces legacy Render messages.json)
-- ---------------------------------------------------------------------------
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 254),
  phone text not null check (char_length(phone) between 7 and 35),
  message text not null check (char_length(message) between 1 and 5000),
  status text not null default 'new' check (status in ('new','read','replied','archived')),
  email_sent boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists contact_messages_created_idx on public.contact_messages(created_at desc);

-- ---------------------------------------------------------------------------
-- 3. Business & Student Enquiries (persistent CRM backing KP-... references)
-- ---------------------------------------------------------------------------
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null unique,
  reference text not null unique,
  source text not null default 'business' check (source in ('business','student')),
  client_type text not null,
  services text[] not null check (cardinality(services) >= 1),
  title text not null check (char_length(title) between 3 and 120),
  requirements text not null check (char_length(requirements) between 20 and 3000),
  budget text not null,
  timeline text not null,
  name text not null check (char_length(name) between 2 and 100),
  email text not null check (char_length(email) between 3 and 254),
  company text not null default '',
  phone text not null default '',
  status text not null default 'new' check (status in ('new','replied','won','closed')),
  email_sent boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists enquiries_created_idx on public.enquiries(created_at desc);
create index if not exists enquiries_status_idx on public.enquiries(status);

-- ---------------------------------------------------------------------------
-- 4. Product Waitlist (planned Innovation Hub tools)
-- ---------------------------------------------------------------------------
create table if not exists public.product_waitlist (
  id uuid primary key default gen_random_uuid(),
  product_slug text not null check (char_length(product_slug) between 2 and 80),
  email text not null check (char_length(email) between 3 and 254),
  note text not null default '' check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  unique (product_slug, email)
);

-- ---------------------------------------------------------------------------
-- 5. KAI Feedback (anonymous answer quality signals)
-- ---------------------------------------------------------------------------
create table if not exists public.kai_feedback (
  id uuid primary key default gen_random_uuid(),
  page text not null default 'index',
  mode text not null default 'auto',
  rating text not null check (rating in ('up','down')),
  created_at timestamptz not null default now()
);
create index if not exists kai_feedback_created_idx on public.kai_feedback(created_at desc);

-- ---------------------------------------------------------------------------
-- 6. RAG Sync State (tracks content hashes for incremental updates)
-- ---------------------------------------------------------------------------
create table if not exists public.rag_sync_state (
  source_id text primary key,
  url text not null,
  source_type text not null check (source_type in ('page','resume','llms','db_live','github')),
  content_hash text not null,
  chunk_count integer not null default 0,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 7. Hybrid RAG Vector Store (Neon pgvector + tsvector BM25-style RRF search)
-- ---------------------------------------------------------------------------
create extension if not exists vector;

create table if not exists public.kai_documents (
  id text primary key,
  source_id text not null,
  url text not null,
  heading text not null,
  source_type text not null check (source_type in ('page','resume','llms','db_live','github')),
  content text not null,
  content_hash text not null,
  embedding vector(768) not null,
  tsv tsvector generated always as (to_tsvector('english', coalesce(heading, '') || ' ' || coalesce(content, ''))) stored,
  updated_at timestamptz not null default now()
);
create index if not exists kai_documents_source_idx on public.kai_documents(source_id);
create index if not exists kai_documents_tsv_idx on public.kai_documents using gin(tsv);
create index if not exists kai_documents_embedding_idx on public.kai_documents using hnsw(embedding vector_cosine_ops);

create or replace function public.kai_hybrid_search(
  p_query text,
  p_embedding vector(768),
  p_limit integer default 6
)
returns table(
  id text,
  source_id text,
  url text,
  heading text,
  source_type text,
  content text,
  score double precision
)
language sql stable set search_path = public as $$
  with dense as (
    select d.id, row_number() over (order by d.embedding <=> p_embedding) as rnk
    from public.kai_documents d
    order by d.embedding <=> p_embedding
    limit greatest(p_limit * 4, 20)
  ),
  sparse as (
    select d.id, row_number() over (order by ts_rank_cd(d.tsv, plainto_tsquery('english', p_query)) desc) as rnk
    from public.kai_documents d
    where p_query is not null and btrim(p_query) <> '' and d.tsv @@ plainto_tsquery('english', p_query)
    limit greatest(p_limit * 4, 20)
  ),
  fused as (
    select
      coalesce(dense.id, sparse.id) as id,
      coalesce(1.0 / (60 + dense.rnk), 0.0) + coalesce(1.0 / (60 + sparse.rnk), 0.0) as score
    from dense
    full outer join sparse on dense.id = sparse.id
  )
  select d.id, d.source_id, d.url, d.heading, d.source_type, d.content, f.score
  from fused f
  join public.kai_documents d on d.id = f.id
  order by f.score desc
  limit p_limit;
$$;

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

commit;
