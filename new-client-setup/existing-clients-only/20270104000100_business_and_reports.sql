-- Apply after page access. Branding is public, staff profiles remain restricted.
begin;
alter table public.business_branding add column business_name text
  check (business_name = btrim(business_name) and length(business_name) between 1 and 80);
grant update(business_name) on public.business_branding to authenticated;

-- Keep the seller's display name at the time of sale, even after renaming.
alter table public.sales_records add column seller_name text;
update public.sales_records s set seller_name=p.name from public.profiles p where p.id=s.sold_by;
create function bakery_private.stamp_seller() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  select name into new.seller_name from public.profiles where id=new.sold_by;
  return new;
end $$;
create trigger stamp_seller before insert on public.sales_records
for each row execute function bakery_private.stamp_seller();

-- Limit support requests to one per active account per minute.
create table bakery_private.report_limits (
  member uuid primary key references public.profiles(id) on delete cascade,
  sent_at timestamptz not null
);
alter table bakery_private.report_limits enable row level security;
create function public.reserve_report() returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  if bakery_private.staff_role() is null then raise exception 'Access denied'; end if;
  insert into bakery_private.report_limits as r(member,sent_at) values(auth.uid(),now())
    on conflict(member) do update set sent_at=now() where r.sent_at < now()-interval '1 minute';
  if not found then raise exception 'Wait a minute'; end if;
  return (select jsonb_build_object('name',p.name,'role',p.role,'business',b.business_name)
    from public.profiles p cross join public.business_branding b where p.id=auth.uid());
end $$;
revoke all on function public.reserve_report() from public,anon;
grant execute on function public.reserve_report() to authenticated;
commit;
