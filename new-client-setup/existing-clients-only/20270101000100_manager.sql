-- Existing accounts keep their roles. Only the owner may provision staff.
begin;
alter table public.profiles drop constraint profiles_role_check,
  add constraint profiles_role_check check(role in ('Owner','Manager','Baker','Salesperson'));
alter table bakery_private.registrations drop constraint registrations_role_check,
  add constraint registrations_role_check check(role in ('Owner','Manager','Baker','Salesperson'));

create or replace function public.prepare_staff(staff_email text,staff_name text,staff_role text)
returns uuid language plpgsql security definer set search_path='' as $$
declare address text:=lower(trim(staff_email)); code uuid:=gen_random_uuid();
begin
 if bakery_private.staff_role() is distinct from 'Owner' or staff_role is null or staff_role not in ('Manager','Baker','Salesperson')
 then raise exception 'Owner and valid staff role required'; end if;
 if exists(select from auth.users where lower(email)=address) then raise exception 'Email already registered'; end if;
 insert into bakery_private.registrations as r(email,name,role,setup_token,expires_at)
 values(address,trim(staff_name),staff_role,code,now()+interval '5 minutes')
 on conflict(email) do update set name=excluded.name, role=excluded.role,
 setup_token=excluded.setup_token, expires_at=excluded.expires_at where r.role<>'Owner';
 if not found then raise exception 'Address reserved for owner'; end if;
 return code;
end $$;

create or replace function public.approve_change(request_id uuid) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare r change_requests;
begin
 if coalesce(bakery_private.staff_role(),'') not in ('Owner','Manager') then raise exception 'Manager or owner required'; end if;
 select * into strict r from change_requests where id=request_id and status='Pending' for update;
 if r.request_type='Price Change' then
   update product_menu set base_unit_price=r.new_value::numeric where id=r.product_id;
   if not found then raise exception 'Missing product'; end if;
 end if;
 update change_requests set status='Approved' where id=r.id;
end $$;

alter policy read on public.sales_records
  using (bakery_private.staff_role() in ('Owner','Manager','Salesperson'));
alter policy read on public.expenses
  using (bakery_private.staff_role() in ('Owner','Manager','Salesperson'));
alter policy read on public.store_inventory
  using (bakery_private.staff_role() in ('Owner','Manager','Baker'));
alter policy read on public.change_requests
  using (bakery_private.staff_role() in ('Owner','Manager'));
alter policy add_row on public.production_batches
  with check (bakery_private.staff_role() in ('Owner','Manager','Baker') and submitted_by=auth.uid() and status='Pending');
alter policy edit on public.production_batches
  using (bakery_private.staff_role() in ('Owner','Manager')) with check (bakery_private.staff_role() in ('Owner','Manager'));
alter policy add_row on public.product_menu
  with check (bakery_private.staff_role() in ('Owner','Manager') or (bakery_private.staff_role() in ('Owner','Manager','Baker') and status='Pending'));
alter policy edit on public.product_menu
  using (bakery_private.staff_role() in ('Owner','Manager')) with check (bakery_private.staff_role() in ('Owner','Manager'));
alter policy remove on public.product_menu
  using (bakery_private.staff_role() in ('Owner','Manager'));
alter policy add_row on public.production_targets
  with check (bakery_private.staff_role() in ('Owner','Manager'));
alter policy edit on public.production_targets
  using (bakery_private.staff_role() in ('Owner','Manager')) with check (bakery_private.staff_role() in ('Owner','Manager'));
alter policy remove on public.production_targets
  using (bakery_private.staff_role() in ('Owner','Manager'));
alter policy add_row on public.store_inventory
  with check (bakery_private.staff_role() in ('Owner','Manager','Baker'));
alter policy edit on public.store_inventory
  using (bakery_private.staff_role() in ('Owner','Manager')) with check (bakery_private.staff_role() in ('Owner','Manager'));
alter policy remove on public.store_inventory
  using (bakery_private.staff_role() in ('Owner','Manager'));
alter policy add_row on public.expenses
  with check (bakery_private.staff_role() in ('Owner','Manager','Salesperson') and logged_by=auth.uid());
alter policy edit on public.change_requests
  using (bakery_private.staff_role() in ('Owner','Manager')) with check (bakery_private.staff_role() in ('Owner','Manager'));
alter policy add_row on public.booked_orders
  with check (bakery_private.staff_role() in ('Owner','Manager','Salesperson') and created_by=auth.uid() and status='Received');

alter policy read on public.petty_cash
  using (bakery_private.staff_role() in ('Owner','Manager'));
alter policy add_row on public.day_locks
  with check (bakery_private.staff_role() in ('Owner','Manager') and locked_by=auth.uid());
alter policy remove on public.day_locks
  using (bakery_private.staff_role() in ('Owner','Manager'));
commit;
