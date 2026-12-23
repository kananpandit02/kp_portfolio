-- Run after analytics-schema.sql in an EMPTY dedicated test database only.
-- All fixtures roll back. Production/preview data must not be mixed.
begin;
do $$
declare a jsonb; report jsonb; v text:=repeat('a',64); v2 text:=repeat('b',64);
begin
  if exists(select 1 from public.kp_analytics_events) or exists(select 1 from public.kp_analytics_visitors) then
    raise exception 'Use an empty test project';
  end if;
  if has_table_privilege('anon','public.kp_analytics_events','select')
    or has_table_privilege('authenticated','public.kp_analytics_visitors','select')
    or has_function_privilege('anon','public.kp_analytics_summary()','execute')
    or has_function_privilege('authenticated','public.kp_analytics_report(integer)','execute')
    or has_function_privilege('anon','public.kp_analytics_record(uuid,text,text,text,text,text,text)','execute') then
    raise exception 'Unexpected public privileges';
  end if;
  if not public.kp_analytics_record('10000000-0000-4000-8000-000000000001',v,'page_view','index','desktop','direct','IN') then raise exception 'First view failed'; end if;
  if not public.kp_analytics_record('10000000-0000-4000-8000-000000000001',v,'page_view','index','desktop','direct','IN') then raise exception 'Retry not acknowledged'; end if;
  if public.kp_analytics_record('10000000-0000-4000-8000-000000000001',v2,'page_view','index','desktop','direct','IN') then raise exception 'Foreign duplicate accepted'; end if;
  perform public.kp_analytics_record('10000000-0000-4000-8000-000000000002',v,'page_view','business','desktop','internal','IN');
  perform public.kp_analytics_record('10000000-0000-4000-8000-000000000003',v2,'page_view','contact','mobile','social','GB');
  perform public.kp_analytics_record('10000000-0000-4000-8000-000000000004',v,'enquiry_success','business','desktop','internal','IN');
  perform public.kp_analytics_record('10000000-0000-4000-8000-000000000005',v,'heartbeat','business','desktop','internal','IN');
  a:=public.kp_analytics_summary();
  if (a->>'visitors')::int<>2 or (a->>'views')::int<>3 or (a->>'today')::int<>2 or (a->>'active')::int<>2 or (a->>'countries')::int<>2 then raise exception 'Unexpected summary: %',a; end if;
  report:=public.kp_analytics_report(7);
  if (report->'totals'->>'enquiries')::int<>1 or (report->'totals'->>'business')::int<>1 then raise exception 'Unexpected report: %',report; end if;
end $$;
rollback;
