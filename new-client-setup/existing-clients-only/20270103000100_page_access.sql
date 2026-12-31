-- Apply after batch permissions. Home and personal settings remain available.
begin;
alter table public.profiles add column page_access text[];

create function bakery_private.default_pages(staff text) returns text[]
language sql immutable set search_path='' as $$
  select case staff
    when 'Baker' then array['production','orders','waste','products','inventory','stock','dailyhub']
    when 'Salesperson' then array['cashier','orders','stock','waste','expenses','dailyhub']
    when 'Manager' then array['orders','products','targets','inventory','stock','production','cashier','expenses','waste','financials','dailyhub']
    else array[]::text[] end
$$;
update public.profiles set page_access=bakery_private.default_pages(role);
alter table public.profiles alter column page_access set not null;
create function bakery_private.initialize_pages() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  new.page_access := bakery_private.default_pages(new.role);
  return new;
end $$;
create trigger initialize_pages before insert on public.profiles
for each row execute function bakery_private.initialize_pages();

create function public.set_page_access(member uuid,page text,enabled boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
  if bakery_private.staff_role() is distinct from 'Owner' then raise exception 'Owner required'; end if;
  if enabled is null or page is null or not (page=any(bakery_private.default_pages('Manager')))
    then raise exception 'Invalid page'; end if;
  update public.profiles set page_access=case
    when not enabled then array_remove(page_access,page)
    when page=any(page_access) then page_access
    else array_append(page_access,page) end
  where id=member and role<>'Owner';
  if not found then raise exception 'Staff member required'; end if;
end $$;
revoke all on function public.set_page_access(uuid,text,boolean) from public,anon;
grant execute on function public.set_page_access(uuid,text,boolean) to authenticated;

create function bakery_private.has_page(page text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select from public.profiles p where p.id=auth.uid()
    and bakery_private.staff_role() is not null
    and (p.role='Owner' or page=any(p.page_access)))
$$;
revoke all on function bakery_private.has_page(text) from public,anon;
grant execute on function bakery_private.has_page(text) to authenticated;

-- Product names, batch balances and targets are shared by operational screens.
-- Financials grants report reads without permission to post expenses or petty cash.
alter policy read on public.hub_messages
  using (bakery_private.has_page('dailyhub'));
alter policy read on public.booked_orders
  using (bakery_private.has_page('orders'));
alter policy read on public.expenses
  using (bakery_private.has_page('expenses') or bakery_private.has_page('financials'));
alter policy read on public.waste_records
  using (bakery_private.has_page('waste') or bakery_private.has_page('financials'));
alter policy read on public.sales_records
  using (bakery_private.has_page('cashier') or bakery_private.has_page('financials'));
alter policy read on public.store_inventory
  using (bakery_private.has_page('inventory'));
alter policy read on public.petty_cash
  using (bakery_private.has_page('financials'));
alter policy read on public.change_requests
  using (bakery_private.staff_role() in ('Owner','Manager') and bakery_private.has_page('products'));
alter policy edit on public.change_requests
  using (bakery_private.staff_role() in ('Owner','Manager') and bakery_private.has_page('products'))
  with check (bakery_private.staff_role() in ('Owner','Manager') and bakery_private.has_page('products'));
alter policy add_row on public.hub_messages
  with check (bakery_private.has_page('dailyhub') and sender_id=auth.uid());
alter policy add_row on public.booked_orders
  with check (bakery_private.has_page('orders') and bakery_private.staff_role()<>'Baker' and created_by=auth.uid() and status='Received');
alter policy add_row on public.expenses
  with check (bakery_private.has_page('expenses') and logged_by=auth.uid());
alter policy add_row on public.production_batches
  with check (bakery_private.has_page('production') and submitted_by=auth.uid() and status='Pending');
alter policy read on public.production_batches
  using ((bakery_private.staff_role() in ('Owner','Manager','Baker') or (bakery_private.staff_role()='Salesperson' and (status='Confirmed' or (bakery_private.has_page('production') and submitted_by=auth.uid())))));
alter policy add_row on public.production_targets
  with check (bakery_private.has_page('targets'));
alter policy add_row on public.store_inventory
  with check (bakery_private.has_page('inventory'));
alter policy add_row on public.product_menu
  with check (bakery_private.has_page('products') and (bakery_private.staff_role() in ('Owner','Manager') or (bakery_private.staff_role()='Baker' and status='Pending')));
alter policy edit on public.production_targets
  using (bakery_private.has_page('targets'))
  with check (bakery_private.has_page('targets'));
alter policy edit on public.store_inventory
  using (bakery_private.has_page('inventory') and bakery_private.staff_role() in ('Owner','Manager'))
  with check (bakery_private.has_page('inventory') and bakery_private.staff_role() in ('Owner','Manager'));
alter policy edit on public.product_menu
  using (bakery_private.has_page('products') and bakery_private.staff_role() in ('Owner','Manager'))
  with check (bakery_private.has_page('products') and bakery_private.staff_role() in ('Owner','Manager'));
alter policy remove on public.production_targets
  using (bakery_private.has_page('targets'));
alter policy remove on public.store_inventory
  using (bakery_private.has_page('inventory') and bakery_private.staff_role() in ('Owner','Manager'));
alter policy remove on public.product_menu
  using (bakery_private.has_page('products') and bakery_private.staff_role() in ('Owner','Manager'));

create or replace function public.record_stock(op uuid, product text, units integer, expected_price numeric, category_name text, note text, business_day date)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare b record; n int; remaining int:=units; price numeric; result jsonb;
begin
 if not bakery_private.has_page(case when category_name is null then 'cashier' else 'waste' end)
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
 if not bakery_private.has_page('orders') then raise exception 'Access denied'; end if;
 if bakery_private.staff_role() is null then raise exception 'Access denied'; end if;
 perform bakery_private.open_day(business_day);
 select * into strict o from booked_orders where id=order_key for update;
 if o.status is distinct from previous then return; end if;
 if previous in ('Received','In Progress') and bakery_private.staff_role()='Salesperson' then raise exception 'Baker required'; end if;
 if previous='Ready' then
   if bakery_private.staff_role()='Baker' then raise exception 'Cashier required'; end if;
   insert into sales_records(product_type,qty,unit_price,total,sold_by,sale_type,order_id)
   values(o.product_type,o.qty,o.unit_price,o.total_price,auth.uid(),'Order Fulfilled',o.id);
 end if;
 update booked_orders set remaining_balance=case when previous='Ready' then 0 else remaining_balance end,status=case previous when 'Received' then 'In Progress' when 'In Progress' then 'Ready' else 'Completed' end where id=o.id;
end $$;

create or replace function public.approve_change(request_id uuid) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare r change_requests;
begin
 if not bakery_private.has_page('products') then raise exception 'Access denied'; end if;
 if coalesce(bakery_private.staff_role(),'') not in ('Owner','Manager') then raise exception 'Manager or owner required'; end if;
 select * into strict r from change_requests where id=request_id and status='Pending' for update;
 if r.request_type='Price Change' then
   update product_menu set base_unit_price=r.new_value::numeric where id=r.product_id;
   if not found then raise exception 'Missing product'; end if;
 end if;
 update change_requests set status='Approved' where id=r.id;
end $$;
commit;
