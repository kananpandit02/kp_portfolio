-- Run ONLY in a dedicated analytics database/project after reviewing setup docs.
-- The public RPC surface is service-role-only; the tables also deny anonymous access.
begin;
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
  page text not null check(page in ('index','about','education','skills','projects','experience','case-studies','business','contact')),
  device text not null check(device in ('desktop','tablet','mobile','unknown')),
  source text not null check(source in ('direct','internal','search','social','external')),
  country text check(country ~ '^[A-Z]{2}$'),
  day date not null default ((now() at time zone 'Asia/Kolkata')::date)
);
create index if not exists kp_analytics_events_day_kind_idx on public.kp_analytics_events(day,kind);
create index if not exists kp_analytics_events_visitor_idx on public.kp_analytics_events(visitor);

alter table public.kp_analytics_meta enable row level security;
alter table public.kp_analytics_visitors enable row level security;
alter table public.kp_analytics_events enable row level security;
revoke all on public.kp_analytics_meta,public.kp_analytics_visitors,public.kp_analytics_events from public,anon,authenticated;
grant select on public.kp_analytics_meta to service_role;
grant select,insert,update on public.kp_analytics_visitors to service_role;
grant select,insert on public.kp_analytics_events to service_role;

create or replace function public.kp_analytics_record(p_id uuid,p_visitor text,p_kind text,p_page text,p_device text,p_source text,p_country text)
returns boolean language plpgsql security invoker set search_path='' as $$
declare inserted integer;
begin
  if p_kind = 'heartbeat' then
    update public.kp_analytics_visitors set last_seen=now() where visitor=p_visitor;
    return found;
  end if;
  -- Serialize retries for the same event before creating a visitor.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_id::text,0));
  if exists(select 1 from public.kp_analytics_events where id=p_id) then
    return exists(select 1 from public.kp_analytics_events where id=p_id and visitor=p_visitor and kind=p_kind and page=p_page);
  end if;
  if p_kind='page_view' then
    insert into public.kp_analytics_visitors(visitor) values(p_visitor)
      on conflict(visitor) do update set last_seen=now();
  elsif not exists(select 1 from public.kp_analytics_visitors where visitor=p_visitor) then
    return false;
  end if;
  insert into public.kp_analytics_events(id,visitor,kind,page,device,source,country)
    values(p_id,p_visitor,p_kind,p_page,p_device,p_source,p_country)
    on conflict(id) do nothing;
  get diagnostics inserted=row_count;
  return inserted=1;
end;
$$;

create or replace function public.kp_analytics_summary()
returns jsonb language sql stable security invoker set search_path='' as $$
  select jsonb_build_object(
    'visitors',(select count(distinct visitor) from public.kp_analytics_events where kind='page_view'),
    'views',(select count(*) from public.kp_analytics_events where kind='page_view'),
    'today',(select count(distinct visitor) from public.kp_analytics_events where kind='page_view' and day=(now() at time zone 'Asia/Kolkata')::date),
    'active',(select count(*) from public.kp_analytics_visitors where last_seen>=now()-interval '5 minutes'),
    'countries',(select count(distinct country) from public.kp_analytics_events where kind='page_view'),
    'since',(select started_at from public.kp_analytics_meta where singleton)
  )
$$;

create or replace function public.kp_analytics_report(p_days integer)
returns jsonb language sql stable security invoker set search_path='' as $$
  with bounds as (
    select (now() at time zone 'Asia/Kolkata')::date as today,
    case when p_days=0 then '-infinity'::date else (now() at time zone 'Asia/Kolkata')::date-(greatest(1,least(p_days,30))-1) end as start_day
  ), selected as (
    select e.* from public.kp_analytics_events e,bounds b where e.day between b.start_day and b.today
  ), views as (select * from selected where kind='page_view'),
  unique_visitors as (select visitor,count(distinct day) as days_seen from views group by visitor),
  cohorts as (select u.visitor,((v.first_seen at time zone 'Asia/Kolkata')::date<b.start_day or u.days_seen>1) as is_returning from unique_visitors u join public.kp_analytics_visitors v using(visitor),bounds b),
  daily as (
    select d::date as day,count(v.id) as views,count(distinct v.visitor) as visitors
    from bounds b cross join lateral generate_series(greatest(b.start_day,b.today-29,(select (started_at at time zone 'Asia/Kolkata')::date from public.kp_analytics_meta))::timestamp,b.today::timestamp,interval '1 day') d
    left join views v on v.day=d::date group by d
  ), page_counts as (select page as label,count(*) as count from views group by page),
  device_counts as (select device as label,count(*) as count from views group by device),
  source_counts as (select source as label,count(*) as count from views group by source),
  country_counts as (select coalesce(country,'Unknown') as label,count(*) as count from views group by country)
  select jsonb_build_object(
    'since',(select started_at from public.kp_analytics_meta where singleton),
    'range',p_days,'totals',jsonb_build_object(
      'visitors',(select count(*) from unique_visitors),
      'views',(select count(*) from views),
      'business',(select count(*) from views where page='business'),
      'resume',(select count(*) from selected where kind='resume_click'),
      'kai',(select count(*) from selected where kind='kai_open'),
      'enquiries',(select count(*) from selected where kind='enquiry_success'),
      'new',(select count(*) from cohorts where not is_returning),
      'returning',(select count(*) from cohorts where is_returning)
    ),
    'daily',coalesce((select jsonb_agg(to_jsonb(d) order by d.day) from daily d),'[]'::jsonb),
    'pages',coalesce((select jsonb_agg(to_jsonb(c) order by c.count desc,c.label) from page_counts c),'[]'::jsonb),
    'devices',coalesce((select jsonb_agg(to_jsonb(c) order by c.count desc,c.label) from device_counts c),'[]'::jsonb),
    'sources',coalesce((select jsonb_agg(to_jsonb(c) order by c.count desc,c.label) from source_counts c),'[]'::jsonb),
    'countries',coalesce((select jsonb_agg(to_jsonb(c) order by c.count desc,c.label) from country_counts c),'[]'::jsonb)
  )
$$;

revoke all on function public.kp_analytics_record(uuid,text,text,text,text,text,text),public.kp_analytics_summary(),public.kp_analytics_report(integer) from public,anon,authenticated;
grant execute on function public.kp_analytics_record(uuid,text,text,text,text,text,text),public.kp_analytics_summary(),public.kp_analytics_report(integer) to service_role;
commit;
