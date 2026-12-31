-- Apply after business and reports. Existing rows are kept as they are.
begin;

-- Limit free text to stop one account from filling storage or slowing other devices.
-- NOT VALID skips old rows. Every new or edited row is checked.
alter table public.hub_messages
  add constraint message_size check (length(message) <= 2000) not valid;
alter table public.booked_orders
  add constraint order_text_size check (
    length(customer_name) <= 200 and length(coalesce(customer_phone,'')) <= 50
    and length(coalesce(additional_note,'')) <= 2000) not valid;
alter table public.waste_records
  add constraint waste_text_size check (
    length(category) <= 100 and length(coalesce(reason,'')) <= 2000) not valid;
alter table public.expenses
  add constraint expense_text_size check (
    length(category) <= 100 and length(coalesce(description,'')) <= 2000) not valid;
alter table public.petty_cash
  add constraint petty_text_size check (length(coalesce(description,'')) <= 2000) not valid;
alter table public.product_menu
  add constraint product_text_size check (
    length(name) <= 200 and length(coalesce(name_am,'')) <= 200
    and length(coalesce(name_om,'')) <= 200 and length(coalesce(uom,'')) <= 50
    and length(coalesce(category,'')) <= 100) not valid;
alter table public.store_inventory
  add constraint supply_text_size check (
    length(item_name) <= 200 and length(coalesce(uom,'')) <= 50
    and length(coalesce(tag,'')) <= 100) not valid;
alter table public.production_batches
  add constraint materials_size check (length(materials::text) <= 50000) not valid;

-- A manager needs another reviewer to approve their own batch. They may still decline it.
alter policy edit on public.production_batches
  with check (
    bakery_private.staff_role()='Owner' or
    (bakery_private.staff_role()='Manager' and
      (submitted_by is distinct from auth.uid() or status='Rejected'))
  );

-- Managers cannot change a price while the business day is closed. This also
-- covers approve_change, because the signed-in role is checked, not the function owner.
create function bakery_private.guard_price() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if bakery_private.staff_role()='Manager' then
    -- Same lock as closing the day, so a price cannot slip in alongside it.
    perform pg_advisory_xact_lock(198731);
    if exists(select from public.day_locks where date=bakery_private.today()) then
      raise exception 'The day is closed. Only the owner can change prices now.';
    end if;
  end if;
  return new;
end $$;
revoke all on function bakery_private.guard_price() from public,anon,authenticated;
create trigger guard_price before update of base_unit_price on public.product_menu
for each row when (old.base_unit_price is distinct from new.base_unit_price)
execute function bakery_private.guard_price();
commit;
