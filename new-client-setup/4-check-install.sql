-- FILE 4: check the installation. This only reads. Every check should say OK.
select 'One active owner' as check_name,
  case when (select count(*) from public.profiles where role='Owner' and active)=1 then 'OK' else 'PROBLEM' end as result
union all select 'Row security on every table',
  case when not exists(select from pg_tables where schemaname='public' and not rowsecurity) then 'OK' else 'PROBLEM' end
union all select 'Visitors cannot read business data',
  case when not has_table_privilege('anon','public.sales_records','select')
    and not has_table_privilege('anon','public.booked_orders','select')
    and not has_table_privilege('anon','public.profiles','select') then 'OK' else 'PROBLEM' end
union all select 'Text limits installed',
  case when exists(select from pg_constraint where conname='message_size') then 'OK' else 'PROBLEM' end
union all select 'Closed-day price rule installed',
  case when exists(select from pg_trigger where tgname='guard_price') then 'OK' else 'PROBLEM' end
union all select 'Permission matrix installed',
  case when to_regclass('public.role_permissions') is not null
    and exists(select from pg_policies where tablename='day_locks' and policyname='remove'
      and qual like '%day.reopen%') then 'OK' else 'PROBLEM' end
union all select 'Cart sales installed',
  case when to_regprocedure('public.record_sale(uuid,jsonb,date)') is not null then 'OK' else 'PROBLEM' end
union all select 'Live updates enabled',
  case when (select count(*) from pg_publication_tables where pubname='supabase_realtime'
    and tablename in ('bakery_changes','business_branding'))=2 then 'OK' else 'PROBLEM' end
-- These two show your settings. They must match business.json.
union all select 'Time zone', (select zone from bakery_private.settings)
union all select 'Day starts at hour', (select cutoff::text from bakery_private.settings);
