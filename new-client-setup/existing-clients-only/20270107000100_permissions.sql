-- Apply after owner reopens day. Everyone keeps the access they have now.
begin;

-- Every page and action the owner can switch. A permission works only while the
-- one it requires is also on.
create table bakery_private.permission_keys(
  key text primary key,
  requires text references bakery_private.permission_keys(key)
);
alter table bakery_private.permission_keys enable row level security;
insert into bakery_private.permission_keys(key,requires) values
  ('orders',null),('products',null),('targets',null),('inventory',null),('stock',null),('production',null),
  ('cashier',null),('expenses',null),('waste',null),('financials',null),('dailyhub',null),
  ('sales.record','cashier'),('sales.history','cashier'),('sales.reverse','sales.history'),
  ('orders.create','orders'),('orders.prepare','orders'),('orders.complete','orders'),
  ('batches.submit','production'),('batches.review',null),('batches.delete','production'),
  ('targets.manage','targets'),('products.manage','products'),('products.price','products.manage'),
  ('inventory.add','inventory'),('inventory.edit','inventory'),
  ('waste.record','waste'),('expenses.record','expenses'),('petty.record','financials'),
  ('day.close',null),('day.reopen',null),('chat.send','dailyhub'),
  ('staff.manage',null),('branding.manage',null);

-- The owner always has full access and has no rows here.
create table public.role_permissions(
  id text generated always as (role || ':' || permission) stored primary key,
  role text not null check(role in ('Manager','Baker','Salesperson')),
  permission text not null references bakery_private.permission_keys(key),
  allowed boolean not null,
  created_at timestamptz not null default now()
);
alter table public.role_permissions enable row level security;
revoke all on public.role_permissions from public,anon,authenticated;
grant select on public.role_permissions to authenticated;
create policy read on public.role_permissions for select to authenticated
  using (bakery_private.staff_role()='Owner');
create trigger bakery_notify after insert or update or delete on public.role_permissions
for each statement execute function bakery_private.notify_change();

-- Defaults match the rules before this upgrade.
insert into public.role_permissions(role,permission,allowed)
select r.role, k.key, case
  when k.key in ('sales.reverse','batches.delete','petty.record','day.reopen','staff.manage','branding.manage') then false
  when k.requires is null and k.key=any(bakery_private.default_pages('Manager'))
    then k.key=any(bakery_private.default_pages(r.role))
  when k.key in ('sales.history','batches.review','products.manage','products.price','inventory.edit','day.close')
    then r.role='Manager'
  when k.key in ('orders.create','orders.complete') then r.role<>'Baker'
  when k.key='orders.prepare' then r.role<>'Salesperson'
  -- These came with their page, so they stay on for anyone given the page.
  else true end
from (values('Manager'),('Baker'),('Salesperson')) as r(role) cross join bakery_private.permission_keys k;

-- permission_overrides holds what the owner set for this person, over the role.
-- permissions is the result, kept current by the trigger below.
alter table public.profiles
  add column permission_overrides jsonb not null default '{}',
  add column permissions text[] not null default '{}';

create function bakery_private.effective_permissions(staff text, overrides jsonb) returns text[]
language sql stable security definer set search_path='' as $$
  with recursive chosen as (
    select k.key, k.requires, coalesce((overrides->>k.key)::boolean, d.allowed, false) as allowed
    from bakery_private.permission_keys k
    left join public.role_permissions d on d.permission=k.key and d.role=staff
  ), granted as (
    select key from chosen where allowed and requires is null
    union all
    select c.key from chosen c join granted g on c.requires=g.key where c.allowed
  )
  select coalesce(array_agg(key order by key),'{}') from granted
$$;
create function bakery_private.apply_permissions() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  new.permissions := bakery_private.effective_permissions(new.role,new.permission_overrides);
  -- Keep the older columns current for devices still running the previous app version.
  new.page_access := array(select page from unnest(new.permissions) as page
    where page=any(bakery_private.default_pages('Manager')));
  new.can_review_batches := 'batches.review'=any(new.permissions);
  return new;
end $$;
revoke all on function bakery_private.effective_permissions(text,jsonb),bakery_private.apply_permissions()
  from public,anon,authenticated;
drop trigger initialize_pages on public.profiles;
drop function bakery_private.initialize_pages();
create trigger apply_permissions before insert or update of role,permission_overrides on public.profiles
for each row execute function bakery_private.apply_permissions();

-- Carry over individual page choices and managers without batch review.
update public.profiles p set permission_overrides = (
  select coalesce(jsonb_object_agg(d.permission, not d.allowed),'{}')
  from public.role_permissions d
  where d.role=p.role and (
    (d.permission=any(bakery_private.default_pages('Manager')) and d.allowed<>(d.permission=any(p.page_access)))
    or (d.permission='batches.review' and p.role='Manager' and not p.can_review_batches))
);

create function bakery_private.can(permission text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select from public.profiles p where p.id=auth.uid()
    and bakery_private.staff_role() is not null
    and (p.role='Owner' or permission=any(p.permissions)))
$$;
revoke all on function bakery_private.can(text) from public,anon;
grant execute on function bakery_private.can(text) to authenticated;
create or replace function bakery_private.has_page(page text) returns boolean
language sql stable security definer set search_path='' as $$ select bakery_private.can(page) $$;

-- Only the owner changes permissions. This is never delegated.
create function public.set_role_permission(staff text, permission text, enabled boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
  if bakery_private.staff_role() is distinct from 'Owner' then raise exception 'Owner required'; end if;
  if enabled is null then raise exception 'Invalid permission'; end if;
  update public.role_permissions d set allowed=enabled
    where d.role=staff and d.permission=set_role_permission.permission;
  if not found then raise exception 'Invalid permission'; end if;
  -- Recalculate everyone in the role. Personal choices stay as they are.
  update public.profiles p set role=p.role where p.role=staff;
end $$;
create function public.set_person_permission(member uuid, permission text, enabled boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
  if bakery_private.staff_role() is distinct from 'Owner' then raise exception 'Owner required'; end if;
  if enabled is null or not exists(select from bakery_private.permission_keys k where k.key=set_person_permission.permission)
    then raise exception 'Invalid permission'; end if;
  update public.profiles p set permission_overrides = case
    when enabled=(select d.allowed from public.role_permissions d
      where d.role=p.role and d.permission=set_person_permission.permission)
      then p.permission_overrides - set_person_permission.permission
    else p.permission_overrides || jsonb_build_object(set_person_permission.permission,enabled) end
  where p.id=member and p.role<>'Owner';
  if not found then raise exception 'Staff member required'; end if;
end $$;
create function public.reset_person_permissions(member uuid)
returns void language plpgsql security definer set search_path='' as $$
begin
  if bakery_private.staff_role() is distinct from 'Owner' then raise exception 'Owner required'; end if;
  update public.profiles set permission_overrides='{}' where id=member and role<>'Owner';
  if not found then raise exception 'Staff member required'; end if;
end $$;
revoke all on function public.set_role_permission(text,text,boolean),
  public.set_person_permission(uuid,text,boolean),public.reset_person_permissions(uuid) from public,anon;
grant execute on function public.set_role_permission(text,text,boolean),
  public.set_person_permission(uuid,text,boolean),public.reset_person_permissions(uuid) to authenticated;

-- Devices on the previous app version still call these two.
create or replace function public.set_page_access(member uuid,page text,enabled boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
  if bakery_private.staff_role() is distinct from 'Owner' then raise exception 'Owner required'; end if;
  if page is null or not (page=any(bakery_private.default_pages('Manager'))) then raise exception 'Invalid page'; end if;
  perform public.set_person_permission(member,page,enabled);
end $$;
create or replace function public.set_batch_permission(member uuid,enabled boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
  perform public.set_person_permission(member,'batches.review',enabled);
end $$;

-- Reads. Checkout alone shows a person their own sales.
alter policy read on public.sales_records using (
  bakery_private.can('financials') or bakery_private.can('sales.history')
  or (bakery_private.can('cashier') and sold_by=auth.uid()));
alter policy read on public.production_batches using (
  bakery_private.staff_role() in ('Owner','Manager','Baker') or bakery_private.can('batches.review')
  or (bakery_private.staff_role()='Salesperson'
    and (status='Confirmed' or (bakery_private.can('production') and submitted_by=auth.uid()))));
alter policy read on public.change_requests using (bakery_private.can('products.manage'));
-- Someone who manages staff sees bakers and salespeople only.
alter policy read on public.profiles using (
  bakery_private.staff_role()='Owner'
  or (id=auth.uid() and active and (must_change_password or bakery_private.staff_role() is not null))
  or (role in ('Baker','Salesperson') and bakery_private.can('staff.manage')));

-- Writes.
alter policy add_row on public.hub_messages
  with check (bakery_private.can('chat.send') and sender_id=auth.uid());
alter policy add_row on public.booked_orders
  with check (bakery_private.can('orders.create') and created_by=auth.uid() and status='Received');
alter policy add_row on public.expenses
  with check (bakery_private.can('expenses.record') and logged_by=auth.uid());
alter policy add_row on public.petty_cash with check (bakery_private.can('petty.record'));
alter policy add_row on public.production_batches
  with check (bakery_private.can('batches.submit') and submitted_by=auth.uid() and status='Pending');
-- Nobody but the owner approves their own batch. They may still decline it.
alter policy edit on public.production_batches
  using (bakery_private.can('batches.review'))
  with check (bakery_private.staff_role()='Owner' or (bakery_private.can('batches.review')
    and (submitted_by is distinct from auth.uid() or status='Rejected')));
alter policy remove on public.production_batches using (bakery_private.can('batches.delete'));
alter policy add_row on public.production_targets with check (bakery_private.can('targets.manage'));
alter policy edit on public.production_targets
  using (bakery_private.can('targets.manage')) with check (bakery_private.can('targets.manage'));
alter policy remove on public.production_targets using (bakery_private.can('targets.manage'));
alter policy add_row on public.product_menu with check (bakery_private.can('products.manage'));
alter policy edit on public.product_menu
  using (bakery_private.can('products.manage')) with check (bakery_private.can('products.manage'));
alter policy remove on public.product_menu using (bakery_private.can('products.manage'));
alter policy edit on public.change_requests
  using (bakery_private.can('products.manage')) with check (bakery_private.can('products.manage'));
alter policy add_row on public.store_inventory with check (bakery_private.can('inventory.add'));
alter policy edit on public.store_inventory
  using (bakery_private.can('inventory.edit')) with check (bakery_private.can('inventory.edit'));
alter policy remove on public.store_inventory using (bakery_private.can('inventory.edit'));
alter policy add_row on public.day_locks
  with check (bakery_private.can('day.close') and locked_by=auth.uid());
alter policy remove on public.day_locks using (bakery_private.can('day.reopen'));
alter policy manage_logo on public.business_branding
  using (bakery_private.can('branding.manage')) with check (bakery_private.can('branding.manage'));

create or replace function bakery_private.guard_price() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  -- No signed-in role means the SQL Editor.
  if bakery_private.staff_role()<>'Owner' then
    if not bakery_private.can('products.price') then raise exception 'You cannot change prices.'; end if;
    -- Same lock as closing the day, so a price cannot slip in alongside it.
    perform pg_advisory_xact_lock(198731);
    if exists(select from public.day_locks where date=bakery_private.today()) then
      raise exception 'The day is closed. Only the owner can change prices now.';
    end if;
  end if;
  return new;
end $$;

create or replace function public.record_stock(op uuid, product text, units integer, expected_price numeric, category_name text, note text, business_day date)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare b record; n int; remaining int:=units; price numeric; result jsonb;
begin
 if not bakery_private.can(case when category_name is null then 'sales.record' else 'waste.record' end)
 then raise exception 'Access denied'; end if;
 if units is null or units<=0 then raise exception 'Invalid quantity'; end if;
 perform bakery_private.open_day(business_day);
 if category_name is null then
   select to_jsonb(s) into result from sales_records s where id=op and sold_by=auth.uid() and product_type=product and qty=units and reversed_at is null;
   if found then return result; end if;
   select unit_price into strict price from production_batches where product_type=product and status='Confirmed'
     order by date desc,created_at desc,id desc limit 1;
   if expected_price is distinct from price then raise exception 'Price changed, refresh stock'; end if;
   insert into sales_records as s(id,product_type,qty,unit_price,total,sold_by,sale_type)
     values(op,product,units,price,units*price,auth.uid(),'Direct Sale') returning to_jsonb(s) into result;
 else
   select to_jsonb(w) into result from waste_records w where id=op and recorded_by=auth.uid() and product_type=product and qty=units;
   if found then return result; end if;
   select base_unit_price into strict price from product_menu where name=product;
   insert into waste_records as w(id,product_type,qty,category,reason,recorded_by,unit_price)
     values(op,product,units,category_name,note,auth.uid(),price) returning to_jsonb(w) into result;
 end if;
 for b in select id,qty from production_batches where product_type=product and status='Confirmed' and qty>0
   order by date,created_at,id for update loop
   n:=least(b.qty,remaining);
   update production_batches set qty=qty-n where id=b.id;
   if category_name is null then insert into bakery_private.allocations values(op,b.id,n); end if;
   remaining:=remaining-n;
   exit when remaining=0;
 end loop;
 if remaining>0 then raise exception 'Insufficient stock'; end if;
 return result;
end $$;

create or replace function public.advance_order(order_key uuid, previous text, business_day date) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare o booked_orders;
begin
 if not bakery_private.can(case when previous='Ready' then 'orders.complete' else 'orders.prepare' end) then raise exception 'Access denied'; end if;
 perform bakery_private.open_day(business_day);
 select * into strict o from booked_orders where id=order_key for update;
 if o.status is distinct from previous then return; end if;
 if previous='Ready' then
   insert into sales_records(product_type,qty,unit_price,total,sold_by,sale_type,order_id)
   values(o.product_type,o.qty,o.unit_price,o.total_price,auth.uid(),'Order Fulfilled',o.id);
 end if;
 update booked_orders set remaining_balance=case when previous='Ready' then 0 else remaining_balance end,status=case previous when 'Received' then 'In Progress' when 'In Progress' then 'Ready' else 'Completed' end where id=o.id;
end $$;

create or replace function public.approve_change(request_id uuid) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare r change_requests;
begin
 if not bakery_private.can('products.manage') then raise exception 'Access denied'; end if;
 select * into strict r from change_requests where id=request_id and status='Pending' for update;
 if r.request_type='Price Change' then
   update product_menu set base_unit_price=r.new_value::numeric where id=r.product_id;
   if not found then raise exception 'Missing product'; end if;
 end if;
 update change_requests set status='Approved' where id=r.id;
end $$;

create or replace function public.reverse_sale(sale_id uuid) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare d date;
begin
 if not bakery_private.can('sales.reverse') then raise exception 'Access denied'; end if;
 select date into strict d from sales_records where id=sale_id and order_id is null;
 perform bakery_private.open_day(d);
 update sales_records set reversed_at=now(),reversed_by=auth.uid() where id=sale_id and reversed_at is null;
 if found then
   update production_batches b set qty=b.qty+a.qty from bakery_private.allocations a where a.sale=sale_id and b.id=a.batch;
 end if;
end $$;

-- Only the owner adds, renames or suspends managers. Nobody else edits their own account here.
create or replace function public.manage_staff(member uuid, display_name text, enabled boolean)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare owner boolean:=bakery_private.staff_role() is not distinct from 'Owner';
begin
 if not bakery_private.can('staff.manage') or display_name is null or length(trim(display_name)) not between 1 and 100
 then raise exception 'Owner and valid name required'; end if;
 update profiles set name=trim(display_name),active=enabled
 where id=member and role<>'Owner' and (owner or (role in ('Baker','Salesperson') and id<>auth.uid()));
 if not found then raise exception 'You cannot edit this staff member'; end if;
end $$;
create or replace function public.prepare_staff(staff_email text,staff_name text,staff_role text)
returns uuid language plpgsql security definer set search_path='' as $$
declare address text:=lower(trim(staff_email)); code uuid:=gen_random_uuid();
 owner boolean:=bakery_private.staff_role() is not distinct from 'Owner';
begin
 if not bakery_private.can('staff.manage') or staff_role is null
   or not (staff_role in ('Baker','Salesperson') or (owner and staff_role='Manager'))
 then raise exception 'Owner and valid staff role required'; end if;
 if exists(select from auth.users where lower(email)=address) then raise exception 'Email already registered'; end if;
 insert into bakery_private.registrations as r(email,name,role,setup_token,expires_at)
 values(address,trim(staff_name),staff_role,code,now()+interval '5 minutes')
 on conflict(email) do update set name=excluded.name, role=excluded.role,
 setup_token=excluded.setup_token, expires_at=excluded.expires_at
 where r.role<>'Owner' and (owner or r.role<>'Manager' or r.expires_at<=now());
 if not found then raise exception 'Address already reserved'; end if;
 return code;
end $$;
notify pgrst,'reload schema';
commit;
