-- Quantities are per batch, in each supply's own unit.
alter table public.store_inventory add column version integer not null default 0;
alter table public.production_batches add column materials jsonb not null default '[]';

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
