create function public.manage_staff(member uuid, display_name text, enabled boolean)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if bakery_private.staff_role() is distinct from 'Owner' or length(trim(display_name)) not between 1 and 100
 then raise exception 'Owner and valid name required'; end if;
 update profiles set name=trim(display_name),active=enabled
 where id=member and role<>'Owner';
 if not found then raise exception 'Only non-owner staff can be edited'; end if;
end $$;
revoke execute on function public.manage_staff(uuid,text,boolean) from public,bg_anon;
grant execute on function public.manage_staff(uuid,text,boolean) to bg_authenticated;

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
revoke execute on function public.business_clock() from public,bg_anon;
grant execute on function public.business_clock() to bg_authenticated;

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
revoke execute on function public.approve_change(uuid) from public,bg_anon;
grant execute on function public.approve_change(uuid) to bg_authenticated;
