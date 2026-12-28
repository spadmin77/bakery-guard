-- New installations ONLY. Abort before any change on an existing installation.
do $$ begin
 if to_regclass('public.profiles') is not null or exists(select from auth.users)
 then raise exception 'Requires an empty project'; end if;
end $$;
create schema bakery_private;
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
revoke all on public.profiles from public, bg_anon, bg_authenticated;
grant select on public.profiles to bg_authenticated;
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
revoke all on public.product_menu from public, bg_anon, bg_authenticated;
grant select on public.product_menu to bg_authenticated;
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
revoke all on public.production_batches from public, bg_anon, bg_authenticated;
grant select on public.production_batches to bg_authenticated;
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
revoke all on public.booked_orders from public, bg_anon, bg_authenticated;
grant select on public.booked_orders to bg_authenticated;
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
revoke all on public.sales_records from public, bg_anon, bg_authenticated;
grant select on public.sales_records to bg_authenticated;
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
revoke all on public.waste_records from public, bg_anon, bg_authenticated;
grant select on public.waste_records to bg_authenticated;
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
revoke all on public.expenses from public, bg_anon, bg_authenticated;
grant select on public.expenses to bg_authenticated;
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
revoke all on public.store_inventory from public, bg_anon, bg_authenticated;
grant select on public.store_inventory to bg_authenticated;
create table public.production_targets (
  id uuid primary key default gen_random_uuid(),
  date date not null default bakery_private.today(),
  product_type text not null references product_menu(name),
  target_qty integer not null check(target_qty>0),
  unique(date,product_type),
  created_at timestamptz not null default now()
);
alter table public.production_targets enable row level security;
revoke all on public.production_targets from public, bg_anon, bg_authenticated;
grant select on public.production_targets to bg_authenticated;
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
revoke all on public.change_requests from public, bg_anon, bg_authenticated;
grant select on public.change_requests to bg_authenticated;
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
revoke all on public.hub_messages from public, bg_anon, bg_authenticated;
grant select on public.hub_messages to bg_authenticated;
create table public.petty_cash (
  id uuid primary key default gen_random_uuid(),
  date date not null default bakery_private.today(),
  type text not null check(type in ('In','Out')),
  amount numeric(14,2) not null check(amount>0),
  description text,
  created_at timestamptz not null default now()
);
alter table public.petty_cash enable row level security;
revoke all on public.petty_cash from public, bg_anon, bg_authenticated;
grant select on public.petty_cash to bg_authenticated;
create table public.day_locks (
  id uuid primary key default gen_random_uuid(),
  date date not null default bakery_private.today() unique,
  locked_by uuid not null references profiles,
  created_at timestamptz not null default now()
);
alter table public.day_locks enable row level security;
revoke all on public.day_locks from public, bg_anon, bg_authenticated;
grant select on public.day_locks to bg_authenticated;

create function bakery_private.staff_role() returns text language sql stable security definer set search_path='' as $$
 select role from public.profiles where id=auth.uid() and active
$$;
grant usage on schema bakery_private to bg_authenticated;
revoke execute on all functions in schema bakery_private from public;
grant execute on function bakery_private.staff_role(), bakery_private.today() to bg_authenticated;
create policy read on profiles for select to bg_authenticated using (bakery_private.staff_role()='Owner' or (id=auth.uid() and active));
create policy read on product_menu for select to bg_authenticated using (bakery_private.staff_role() is not null);
create policy read on production_batches for select to bg_authenticated using (bakery_private.staff_role() is not null);
create policy read on booked_orders for select to bg_authenticated using (bakery_private.staff_role() is not null);
create policy read on sales_records for select to bg_authenticated using (bakery_private.staff_role() in ('Owner','Salesperson'));
create policy read on waste_records for select to bg_authenticated using (bakery_private.staff_role() is not null);
create policy read on expenses for select to bg_authenticated using (bakery_private.staff_role() in ('Owner','Salesperson'));
create policy read on store_inventory for select to bg_authenticated using (bakery_private.staff_role() in ('Owner','Baker'));
create policy read on production_targets for select to bg_authenticated using (bakery_private.staff_role() is not null);
create policy read on change_requests for select to bg_authenticated using (bakery_private.staff_role()='Owner');
create policy read on hub_messages for select to bg_authenticated using (bakery_private.staff_role() is not null);
create policy read on petty_cash for select to bg_authenticated using (bakery_private.staff_role()='Owner');
create policy read on day_locks for select to bg_authenticated using (bakery_private.staff_role() is not null);
grant update(avatar_url) on profiles to bg_authenticated;
create policy edit on profiles for update to bg_authenticated using (bakery_private.staff_role()='Owner' or (id=auth.uid() and active)) with check (bakery_private.staff_role()='Owner' or (id=auth.uid() and active));
grant insert on production_batches to bg_authenticated;
create policy add_row on production_batches for insert to bg_authenticated with check (bakery_private.staff_role() in ('Owner','Baker') and submitted_by=auth.uid() and status='Pending');
grant update(status,confirmed_at) on production_batches to bg_authenticated;
create policy edit on production_batches for update to bg_authenticated using (bakery_private.staff_role()='Owner') with check (bakery_private.staff_role()='Owner');
grant delete on production_batches to bg_authenticated;
create policy remove on production_batches for delete to bg_authenticated using (bakery_private.staff_role()='Owner');
grant insert on product_menu to bg_authenticated;
create policy add_row on product_menu for insert to bg_authenticated with check (bakery_private.staff_role()='Owner' or (bakery_private.staff_role() in ('Owner','Baker') and status='Pending'));
grant update on product_menu to bg_authenticated;
create policy edit on product_menu for update to bg_authenticated using (bakery_private.staff_role()='Owner') with check (bakery_private.staff_role()='Owner');
grant delete on product_menu to bg_authenticated;
create policy remove on product_menu for delete to bg_authenticated using (bakery_private.staff_role()='Owner');
grant insert on production_targets to bg_authenticated;
create policy add_row on production_targets for insert to bg_authenticated with check (bakery_private.staff_role()='Owner');
grant update on production_targets to bg_authenticated;
create policy edit on production_targets for update to bg_authenticated using (bakery_private.staff_role()='Owner') with check (bakery_private.staff_role()='Owner');
grant delete on production_targets to bg_authenticated;
create policy remove on production_targets for delete to bg_authenticated using (bakery_private.staff_role()='Owner');
grant insert on store_inventory to bg_authenticated;
create policy add_row on store_inventory for insert to bg_authenticated with check (bakery_private.staff_role() in ('Owner','Baker'));
grant update on store_inventory to bg_authenticated;
create policy edit on store_inventory for update to bg_authenticated using (bakery_private.staff_role() in ('Owner','Baker')) with check (bakery_private.staff_role() in ('Owner','Baker'));
grant delete on store_inventory to bg_authenticated;
create policy remove on store_inventory for delete to bg_authenticated using (bakery_private.staff_role() in ('Owner','Baker'));
grant insert on day_locks to bg_authenticated;
create policy add_row on day_locks for insert to bg_authenticated with check (bakery_private.staff_role()='Owner' and locked_by=auth.uid());
grant delete on day_locks to bg_authenticated;
create policy remove on day_locks for delete to bg_authenticated using (bakery_private.staff_role()='Owner');
grant insert on petty_cash to bg_authenticated;
create policy add_row on petty_cash for insert to bg_authenticated with check (bakery_private.staff_role()='Owner');
grant insert on expenses to bg_authenticated;
create policy add_row on expenses for insert to bg_authenticated with check (bakery_private.staff_role() in ('Owner','Salesperson') and logged_by=auth.uid());
grant update(status) on change_requests to bg_authenticated;
create policy edit on change_requests for update to bg_authenticated using (bakery_private.staff_role()='Owner') with check (bakery_private.staff_role()='Owner');
grant insert on hub_messages to bg_authenticated;
create policy add_row on hub_messages for insert to bg_authenticated with check (bakery_private.staff_role() is not null and sender_id=auth.uid());
grant insert on booked_orders to bg_authenticated;
create policy add_row on booked_orders for insert to bg_authenticated with check (bakery_private.staff_role() in ('Owner','Salesperson') and created_by=auth.uid() and status='Received');
