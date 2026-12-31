-- Apply after permissions. Sell several products in one sale with one receipt.
begin;

-- Lines sold together share a receipt. Single sales and older sales keep null.
alter table public.sales_records add column receipt_id uuid;
create index sales_receipt on public.sales_records(receipt_id) where receipt_id is not null;

-- items: [{"id": uuid, "product": text, "units": integer, "price": numeric}]
-- Any problem with one line cancels the whole sale. Sending the same sale again
-- returns the saved receipt, so a lost reply never sells twice.
create function public.record_sale(op uuid, items jsonb, business_day date)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare item record; ids uuid[]:='{}'; result jsonb;
begin
 if not bakery_private.can('sales.record') then raise exception 'Access denied'; end if;
 if op is null or jsonb_typeof(items) is distinct from 'array' then raise exception 'Invalid sale'; end if;
 if jsonb_array_length(items) not between 1 and 100 then raise exception 'Invalid sale'; end if;
 -- The same lock as every other sale, so two copies of one sale cannot overlap.
 perform pg_advisory_xact_lock(198731);
 if exists(select from sales_records where receipt_id=op) then
   if exists(select from sales_records where receipt_id=op and sold_by<>auth.uid())
   then raise exception 'Access denied'; end if;
 else
   perform bakery_private.open_day(business_day);
   if (select count(distinct value->>'product') from jsonb_array_elements(items))<>jsonb_array_length(items)
   then raise exception 'Invalid sale'; end if;
   for item in select (value->>'id')::uuid as id, value->>'product' as product,
       (value->>'units')::int as units, (value->>'price')::numeric as price
     from jsonb_array_elements(items) with ordinality order by ordinality loop
     if item.id is null or exists(select from sales_records where id=item.id) then raise exception 'Invalid sale'; end if;
     begin
       perform public.record_stock(item.id,item.product,item.units,item.price,null,null,business_day);
     exception
       when no_data_found then raise exception '%: not available', item.product;
       when raise_exception then raise exception '%: %', item.product, sqlerrm;
     end;
     ids:=ids||item.id;
   end loop;
   update sales_records set receipt_id=op where id=any(ids);
 end if;
 select jsonb_build_object('id',op,'date',min(s.date),'total',sum(s.total),
   'items',jsonb_agg(to_jsonb(s) order by array_position(ids,s.id),s.product_type)) into result
 from sales_records s where s.receipt_id=op;
 return result;
end $$;
revoke all on function public.record_sale(uuid,jsonb,date) from public,anon;
grant execute on function public.record_sale(uuid,jsonb,date) to authenticated;
commit;
