-- New installations ONLY. Abort before any change on an existing installation.
do $$ begin
 if exists(select 1 from pg_tables where schemaname='public') or exists(select from auth.users)
 then raise exception 'Requires an empty project'; end if;
end $$;
create schema bakery_private;
revoke all on schema bakery_private from public,anon,authenticated;
create table bakery_private.settings(singleton boolean primary key default true check(singleton), zone text not null, cutoff int not null check(cutoff between 0 and 23));
insert into bakery_private.settings(zone,cutoff) values('Africa/Addis_Ababa',0);
create function bakery_private.today() returns date language sql stable security definer set search_path='' as $$
 select ((now() at time zone zone)-make_interval(hours=>cutoff))::date from bakery_private.settings
$$;
create table public.profiles (
  id uuid primary key references auth.users,
  name text not null,
  role text not null check(role in ('Owner','Baker','Salesperson')),
  active boolean not null default true,
  avatar_url text check(length(avatar_url)<350000 and avatar_url like 'data:image/jpeg;base64,%'),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated;
grant select on public.profiles to authenticated;
create table public.product_menu (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  name_am text,
  name_om text,
  min_stock numeric check(min_stock>=0),
  uom text,
  category text,
  base_unit_price numeric(14,2) not null check(base_unit_price>=0),
  status text not null check(status in ('Pending','Confirmed')),
  created_at timestamptz not null default now()
);
alter table public.product_menu enable row level security;
revoke all on public.product_menu from public, anon, authenticated;
grant select on public.product_menu to authenticated;
create table public.production_batches (
  id uuid primary key default gen_random_uuid(),
  date date not null default bakery_private.today(),
  product_type text not null references product_menu(name),
  qty integer not null check(qty>=0),
  produced_qty integer not null check(produced_qty>0 and produced_qty>=qty),
  unit_price numeric(14,2) not null,
  submitted_by uuid not null references profiles,
  status text not null check(status in ('Pending','Confirmed','Rejected')),
  confirmed_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.production_batches enable row level security;
revoke all on public.production_batches from public, anon, authenticated;
grant select on public.production_batches to authenticated;
create table public.booked_orders (
  id uuid primary key default gen_random_uuid(),
  date date not null default bakery_private.today(),
  product_type text not null references product_menu(name),
  customer_name text not null,
  customer_phone text,
  qty integer not null check(qty>0),
  unit_price numeric(14,2) not null check(unit_price>=0),
  total_price numeric(14,2) not null check(total_price=qty*unit_price),
  advance_payment numeric(14,2) not null default 0 check(advance_payment between 0 and total_price),
  remaining_balance numeric(14,2) not null check(remaining_balance=case when status='Completed' then 0 else total_price-advance_payment end),
  additional_note text,
  delivery_date date not null,
  status text not null check(status in ('Received','In Progress','Ready','Completed')),
  created_by uuid not null references profiles,
  created_at timestamptz not null default now()
);
alter table public.booked_orders enable row level security;
revoke all on public.booked_orders from public, anon, authenticated;
grant select on public.booked_orders to authenticated;
create table public.sales_records (
  id uuid primary key default gen_random_uuid(),
  date date not null default bakery_private.today(),
  product_type text not null references product_menu(name),
  qty integer not null check(qty>0),
  unit_price numeric(14,2) not null,
  total numeric(14,2) not null check(total=qty*unit_price),
  sold_by uuid not null references profiles,
  sale_type text not null,
  order_id uuid unique references booked_orders,
  reversed_by uuid references profiles,
  reversed_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.sales_records enable row level security;
revoke all on public.sales_records from public, anon, authenticated;
grant select on public.sales_records to authenticated;
create table public.waste_records (
  unit_price numeric(14,2) not null,
  id uuid primary key default gen_random_uuid(),
  date date not null default bakery_private.today(),
  product_type text not null references product_menu(name),
  qty integer not null check(qty>0),
  category text not null,
  reason text,
  recorded_by uuid not null references profiles,
  created_at timestamptz not null default now()
);
alter table public.waste_records enable row level security;
revoke all on public.waste_records from public, anon, authenticated;
grant select on public.waste_records to authenticated;
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  date date not null default bakery_private.today(),
  amount numeric(14,2) not null check(amount>0),
  category text not null,
  description text,
  logged_by uuid not null references profiles,
  created_at timestamptz not null default now()
);
alter table public.expenses enable row level security;
revoke all on public.expenses from public, anon, authenticated;
grant select on public.expenses to authenticated;
create table public.store_inventory (
  id uuid primary key default gen_random_uuid(),
  item_name text not null,
  tag text,
  uom text,
  price numeric(14,2) check(price>=0),
  qty numeric not null check(qty>=0),
  created_at timestamptz not null default now()
);
alter table public.store_inventory enable row level security;
revoke all on public.store_inventory from public, anon, authenticated;
grant select on public.store_inventory to authenticated;
create table public.production_targets (
  id uuid primary key default gen_random_uuid(),
  date date not null default bakery_private.today(),
  product_type text not null references product_menu(name),
  target_qty integer not null check(target_qty>0),
  unique(date,product_type),
  created_at timestamptz not null default now()
);
alter table public.production_targets enable row level security;
revoke all on public.production_targets from public, anon, authenticated;
grant select on public.production_targets to authenticated;
create table public.change_requests (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references product_menu,
  request_type text,
  new_value text,
  requested_by uuid references profiles,
  status text default 'Pending',
  created_at timestamptz not null default now()
);
alter table public.change_requests enable row level security;
revoke all on public.change_requests from public, anon, authenticated;
grant select on public.change_requests to authenticated;
create table public.hub_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references profiles,
  sender_name text,
  sender_role text,
  sender_avatar_url text,
  message text not null,
  created_at timestamptz not null default now()
);
alter table public.hub_messages enable row level security;
revoke all on public.hub_messages from public, anon, authenticated;
grant select on public.hub_messages to authenticated;
create table public.petty_cash (
  id uuid primary key default gen_random_uuid(),
  date date not null default bakery_private.today(),
  type text not null check(type in ('In','Out')),
  amount numeric(14,2) not null check(amount>0),
  description text,
  created_at timestamptz not null default now()
);
alter table public.petty_cash enable row level security;
revoke all on public.petty_cash from public, anon, authenticated;
grant select on public.petty_cash to authenticated;
create table public.day_locks (
  id uuid primary key default gen_random_uuid(),
  date date not null default bakery_private.today() unique,
  locked_by uuid not null references profiles,
  created_at timestamptz not null default now()
);
alter table public.day_locks enable row level security;
revoke all on public.day_locks from public, anon, authenticated;
grant select on public.day_locks to authenticated;

create function bakery_private.staff_role() returns text language sql stable security definer set search_path='' as $$
 select role from public.profiles where id=auth.uid() and active
$$;
grant usage on schema bakery_private to authenticated;
revoke execute on all functions in schema bakery_private from public;
grant execute on function bakery_private.staff_role(), bakery_private.today() to authenticated;
create policy read on profiles for select to authenticated using (bakery_private.staff_role()='Owner' or (id=auth.uid() and active));
create policy read on product_menu for select to authenticated using (bakery_private.staff_role() is not null);
create policy read on production_batches for select to authenticated using (bakery_private.staff_role() is not null);
create policy read on booked_orders for select to authenticated using (bakery_private.staff_role() is not null);
create policy read on sales_records for select to authenticated using (bakery_private.staff_role() in ('Owner','Salesperson'));
create policy read on waste_records for select to authenticated using (bakery_private.staff_role() is not null);
create policy read on expenses for select to authenticated using (bakery_private.staff_role() in ('Owner','Salesperson'));
create policy read on store_inventory for select to authenticated using (bakery_private.staff_role() in ('Owner','Baker'));
create policy read on production_targets for select to authenticated using (bakery_private.staff_role() is not null);
create policy read on change_requests for select to authenticated using (bakery_private.staff_role()='Owner');
create policy read on hub_messages for select to authenticated using (bakery_private.staff_role() is not null);
create policy read on petty_cash for select to authenticated using (bakery_private.staff_role()='Owner');
create policy read on day_locks for select to authenticated using (bakery_private.staff_role() is not null);
grant update(avatar_url) on profiles to authenticated;
create policy edit on profiles for update to authenticated using (bakery_private.staff_role()='Owner' or (id=auth.uid() and active)) with check (bakery_private.staff_role()='Owner' or (id=auth.uid() and active));
grant insert(id,date,product_type,qty,unit_price,status,submitted_by,confirmed_at) on production_batches to authenticated;
create policy add_row on production_batches for insert to authenticated with check (bakery_private.staff_role() in ('Owner','Baker') and submitted_by=auth.uid() and status='Pending');
grant update(status,confirmed_at) on production_batches to authenticated;
create policy edit on production_batches for update to authenticated using (bakery_private.staff_role()='Owner') with check (bakery_private.staff_role()='Owner');
grant delete on production_batches to authenticated;
create policy remove on production_batches for delete to authenticated using (bakery_private.staff_role()='Owner');
grant insert on product_menu to authenticated;
create policy add_row on product_menu for insert to authenticated with check (bakery_private.staff_role()='Owner' or (bakery_private.staff_role() in ('Owner','Baker') and status='Pending'));
grant update on product_menu to authenticated;
create policy edit on product_menu for update to authenticated using (bakery_private.staff_role()='Owner') with check (bakery_private.staff_role()='Owner');
grant delete on product_menu to authenticated;
create policy remove on product_menu for delete to authenticated using (bakery_private.staff_role()='Owner');
grant insert on production_targets to authenticated;
create policy add_row on production_targets for insert to authenticated with check (bakery_private.staff_role()='Owner');
grant update on production_targets to authenticated;
create policy edit on production_targets for update to authenticated using (bakery_private.staff_role()='Owner') with check (bakery_private.staff_role()='Owner');
grant delete on production_targets to authenticated;
create policy remove on production_targets for delete to authenticated using (bakery_private.staff_role()='Owner');
grant insert(id,item_name,tag,uom,price,qty) on store_inventory to authenticated;
create policy add_row on store_inventory for insert to authenticated with check (bakery_private.staff_role() in ('Owner','Baker'));
grant update(item_name,tag,uom,price,qty) on store_inventory to authenticated;
create policy edit on store_inventory for update to authenticated using (bakery_private.staff_role()='Owner') with check (bakery_private.staff_role()='Owner');
grant delete on store_inventory to authenticated;
create policy remove on store_inventory for delete to authenticated using (bakery_private.staff_role()='Owner');
grant insert on day_locks to authenticated;
create policy add_row on day_locks for insert to authenticated with check (bakery_private.staff_role()='Owner' and locked_by=auth.uid());
grant delete on day_locks to authenticated;
create policy remove on day_locks for delete to authenticated using (bakery_private.staff_role()='Owner');
grant insert on petty_cash to authenticated;
create policy add_row on petty_cash for insert to authenticated with check (bakery_private.staff_role()='Owner');
grant insert on expenses to authenticated;
create policy add_row on expenses for insert to authenticated with check (bakery_private.staff_role() in ('Owner','Salesperson') and logged_by=auth.uid());
grant update(status) on change_requests to authenticated;
create policy edit on change_requests for update to authenticated using (bakery_private.staff_role()='Owner') with check (bakery_private.staff_role()='Owner');
grant insert on hub_messages to authenticated;
create policy add_row on hub_messages for insert to authenticated with check (bakery_private.staff_role() is not null and sender_id=auth.uid());
grant insert on booked_orders to authenticated;
create policy add_row on booked_orders for insert to authenticated with check (bakery_private.staff_role() in ('Owner','Salesperson') and created_by=auth.uid() and status='Received');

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
revoke execute on function public.record_stock(uuid,text,int,numeric,text,text,date),public.reverse_sale(uuid),public.advance_order(uuid,text,date) from public,anon;
grant execute on function public.record_stock(uuid,text,int,numeric,text,text,date),public.reverse_sale(uuid),public.advance_order(uuid,text,date) to authenticated;
revoke execute on function bakery_private.open_day(date),bakery_private.check_write() from public;

create function public.manage_staff(member uuid, display_name text, enabled boolean)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if bakery_private.staff_role() is distinct from 'Owner' or length(trim(display_name)) not between 1 and 100
 then raise exception 'Owner and valid name required'; end if;
 update profiles set name=trim(display_name),active=enabled
 where id=member and role<>'Owner';
 if not found then raise exception 'Only non-owner staff can be edited'; end if;
end $$;
revoke execute on function public.manage_staff(uuid,text,boolean) from public,anon;
grant execute on function public.manage_staff(uuid,text,boolean) to authenticated;

create function bakery_private.stamp_message() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 select id,name,role,avatar_url into strict new.sender_id,new.sender_name,new.sender_role,new.sender_avatar_url
 from profiles where id=auth.uid() and active;
 new.created_at:=now();
 return new;
end $$;
create trigger stamp_message before insert on hub_messages for each row execute function bakery_private.stamp_message();
revoke execute on function bakery_private.stamp_message() from public;

create function public.business_clock() returns jsonb language sql security definer set search_path='' as $$
 select jsonb_build_object('zone',zone,'cutoff',cutoff) from bakery_private.settings
$$;
revoke execute on function public.business_clock() from public,anon;
grant execute on function public.business_clock() to authenticated;

create function public.approve_change(request_id uuid) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare r change_requests;
begin
 if bakery_private.staff_role() is distinct from 'Owner' then raise exception 'Owner required'; end if;
 select * into strict r from change_requests where id=request_id and status='Pending' for update;
 if r.request_type='Price Change' then
   update product_menu set base_unit_price=r.new_value::numeric where id=r.product_id;
   if not found then raise exception 'Missing product'; end if;
 end if;
 update change_requests set status='Approved' where id=r.id;
end $$;
revoke execute on function public.approve_change(uuid) from public,anon;
grant execute on function public.approve_change(uuid) to authenticated;

-- Store small, normalized product thumbnails with the catalog.
alter table product_menu add column photo text
  check (length(photo) <= 240000 and photo like 'data:image/jpeg;base64,%');

-- Quantities are per batch, in each supply's own unit.
alter table public.store_inventory add column version integer not null default 0;
alter table public.production_batches add column materials jsonb not null default '[]';
grant insert(materials) on production_batches to authenticated;

create function bakery_private.inventory_write() returns trigger language plpgsql
set search_path=public,pg_temp as $$
begin
  new.item_name:=trim(new.item_name);
  new.uom:=trim(new.uom);
  if nullif(new.item_name,'') is null or nullif(new.uom,'') is null or
     new.price is null or new.qty::text in ('NaN','Infinity') or new.price::text='NaN'
  then raise exception 'Enter a name, unit, price and quantity'; end if;
  if tg_op='UPDATE' then new.version:=old.version+1; end if;
  return new;
end $$;
create trigger inventory_write before insert or update on public.store_inventory
for each row execute function bakery_private.inventory_write();

create function bakery_private.batch_materials() returns trigger language plpgsql
security definer set search_path=pg_catalog,public,pg_temp as $$
declare line record; supply public.store_inventory%rowtype;
begin
  if tg_op='DELETE' then
    if old.status='Confirmed' and old.materials<>'[]'::jsonb then
      raise exception 'Cannot delete a batch with posted supply usage';
    end if;
    return old;
  end if;
  if jsonb_typeof(new.materials)<>'array' then raise exception 'Invalid materials'; end if;
  if tg_op='UPDATE' and (new.status<>'Confirmed' or old.status=new.status) then return new; end if;
  for line in select id, uom, item_name, sum(qty) as used, min(qty) as smallest, count(*) as entries
    from jsonb_to_recordset(new.materials) as m(id uuid,qty numeric,uom text,item_name text)
    group by id,uom,item_name order by id
  loop
    select * into supply from public.store_inventory where id=line.id for update;
    if not found or supply.tag not in ('Ingredient','Packaging') or supply.uom is distinct from line.uom
      or supply.item_name is distinct from line.item_name then raise exception 'Supply changed. Refresh and review materials.'; end if;
    if line.entries<>1 or line.smallest is null or line.smallest<=0 or line.used>supply.qty
      then raise exception 'Check available quantity for %',supply.item_name; end if;
    if tg_op='UPDATE' then
      update public.store_inventory set qty=qty-line.used where id=line.id;
    end if;
  end loop;
  return new;
end $$;
create trigger materials_check before insert or update of status or delete on public.production_batches
for each row execute function bakery_private.batch_materials();

-- Email reservations can be made only by an owner. Only an administrator
-- can reserve the first owner. Clients cannot supply their profile role.
create table bakery_private.registrations(
 email text primary key check(email=lower(trim(email)) and length(email) between 3 and 254),
 name text not null check(length(trim(name)) between 1 and 100),
 role text not null check(role in ('Owner','Baker','Salesperson'))
);
create function public.allow_staff(staff_email text,staff_name text,staff_role text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if bakery_private.staff_role() is distinct from 'Owner' or staff_role not in ('Baker','Salesperson')
 then raise exception 'Owner and valid staff role required'; end if;
 if exists(select from auth.users where lower(email)=lower(trim(staff_email))) then raise exception 'Email already registered'; end if;
 insert into bakery_private.registrations values(lower(trim(staff_email)),trim(staff_name),staff_role);
end $$;
revoke all on function public.allow_staff(text,text,text) from public,anon,authenticated;
grant execute on function public.allow_staff(text,text,text) to authenticated;

create function bakery_private.register_member() returns trigger
language plpgsql security definer set search_path='' as $$
declare reservation bakery_private.registrations;
begin
 if tg_op='UPDATE' and (old.email_confirmed_at is not null or new.email_confirmed_at is null) then return new; end if;
 select * into reservation from bakery_private.registrations where email=lower(new.email) for update;
 if not found then raise exception 'This address has not been approved'; end if;
 if new.email_confirmed_at is not null then
   insert into public.profiles(id,name,role) values(new.id,reservation.name,reservation.role);
   delete from bakery_private.registrations where email=reservation.email;
 end if;
 return new;
end $$;
create trigger bakery_registration after insert or update of email_confirmed_at on auth.users
for each row execute function bakery_private.register_member();

-- Publish only a change counter. Reads always go through row-level security.
create table public.bakery_changes(id boolean primary key check(id), revision bigint not null);
insert into public.bakery_changes values(true,0);
alter table public.bakery_changes enable row level security;
revoke all on public.bakery_changes from public,anon,authenticated;
grant select on public.bakery_changes to authenticated;
create policy read on public.bakery_changes for select to authenticated using(bakery_private.staff_role() is not null);
create function bakery_private.notify_change() returns trigger language plpgsql security definer set search_path='' as $$
begin
 update public.bakery_changes set revision=revision+1 where id;
 return null;
end $$;
do $$ declare target text;
begin
 foreach target in array array['profiles','product_menu','production_batches','booked_orders','sales_records','waste_records','expenses','store_inventory','production_targets','change_requests','hub_messages','petty_cash','day_locks']
 loop
 execute format('create trigger bakery_notify after insert or update or delete on public.%I for each statement execute function bakery_private.notify_change()',target);
 end loop;
end $$;
alter publication supabase_realtime add table public.bakery_changes;
notify pgrst,'reload schema';
alter table bakery_private.settings enable row level security;
alter table bakery_private.allocations enable row level security;
alter table bakery_private.lock_history enable row level security;
alter table bakery_private.registrations enable row level security;
