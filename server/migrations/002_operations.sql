create table bakery_private.allocations(
 sale uuid references sales_records, batch uuid references production_batches,
 qty int not null check(qty>0), primary key(sale,batch)
);
create table bakery_private.lock_history(day date, actor uuid, change text, at_time timestamptz default now());

-- Serialize close/reopen with business writes. Only the current business day can be changed.
create function bakery_private.open_day(d date) returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
 perform pg_advisory_xact_lock(198731);
 if d is distinct from bakery_private.today() or exists(select from day_locks where date=d)
 then raise exception 'Business day is closed or date is incorrect'; end if;
end $$;

create function bakery_private.check_write() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare d date; price numeric;
begin
 d:=case when tg_op='DELETE' then old.date else new.date end;
 if tg_table_name='day_locks' then
   perform pg_advisory_xact_lock(198731);
   if d<>bakery_private.today() then raise exception 'Wrong day'; end if;
   insert into bakery_private.lock_history values(d,auth.uid(),tg_op,now());
 else
   perform bakery_private.open_day(d);
 end if;
 if tg_table_name='production_batches' then
   if tg_op='INSERT' then
     new.produced_qty:=new.qty;
     select base_unit_price into strict new.unit_price from product_menu where name=new.product_type and status='Confirmed';
   elsif tg_op='DELETE' then
     if old.qty<>old.produced_qty then raise exception 'Batch already used'; end if;
   elsif old.status<>new.status then
     if old.status<>'Pending' then raise exception 'Already reviewed'; end if;
     new.confirmed_at:=now();
   end if;
 elsif tg_table_name='booked_orders' then
   select base_unit_price into strict price from product_menu where name=new.product_type and status='Confirmed';
   if new.unit_price<>price then raise exception 'Refresh price'; end if;
 end if;
 if tg_op='DELETE' then return old; end if;
 new.created_at:=now();
 return new;
end $$;
create trigger lock_day before insert or delete on day_locks for each row execute function bakery_private.check_write();
create trigger batch_day before insert or delete or update of status on production_batches for each row execute function bakery_private.check_write();
create trigger expense_day before insert on expenses for each row execute function bakery_private.check_write();
create trigger petty_day before insert on petty_cash for each row execute function bakery_private.check_write();
create trigger order_day before insert on booked_orders for each row execute function bakery_private.check_write();

create function public.record_stock(op uuid, product text, units integer, expected_price numeric, category_name text, note text, business_day date)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare b record; n int; remaining int:=units; price numeric; result jsonb;
begin
 if bakery_private.staff_role() is null or (category_name is null and bakery_private.staff_role()='Baker')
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

create function public.reverse_sale(sale_id uuid) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare d date;
begin
 if bakery_private.staff_role() is distinct from 'Owner' then raise exception 'Access denied'; end if;
 select date into strict d from sales_records where id=sale_id and order_id is null;
 perform bakery_private.open_day(d);
 update sales_records set reversed_at=now(),reversed_by=auth.uid() where id=sale_id and reversed_at is null;
 if found then
   update production_batches b set qty=b.qty+a.qty from bakery_private.allocations a where a.sale=sale_id and b.id=a.batch;
 end if;
end $$;

-- Custom orders are made separately from counter stock. Revenue recognized on fulfillment.
create function public.advance_order(order_key uuid, previous text, business_day date) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare o booked_orders;
begin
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
revoke execute on function public.record_stock(uuid,text,int,numeric,text,text,date),public.reverse_sale(uuid),public.advance_order(uuid,text,date) from public,bg_anon;
grant execute on function public.record_stock(uuid,text,int,numeric,text,text,date),public.reverse_sale(uuid),public.advance_order(uuid,text,date) to bg_authenticated;
revoke execute on function bakery_private.open_day(date),bakery_private.check_write() from public;
