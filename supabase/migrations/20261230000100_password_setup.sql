-- Apply once after 20261228000100_bakery.sql. No changes to existing passwords.
begin;
alter table public.profiles add column must_change_password boolean not null default false,
  add column password_changed_at timestamptz;
alter table bakery_private.registrations add column setup_token uuid, add column expires_at timestamptz;

-- All business policies and privileged operations use this function.
-- A token issued under the temporary password stays locked after rotation.
create or replace function bakery_private.staff_role() returns text
language sql stable security definer set search_path='' as $$
 select p.role from public.profiles p
 where p.id=auth.uid() and p.active and not p.must_change_password
 and (p.password_changed_at is null or exists (
   select from auth.sessions s where s.id=(auth.jwt()->>'session_id')::uuid
   and s.user_id=p.id and s.created_at>p.password_changed_at))
$$;
alter policy read on public.profiles using (
 bakery_private.staff_role()='Owner' or
 (id=auth.uid() and active and (must_change_password or bakery_private.staff_role() is not null)));
alter policy edit on public.profiles using (
 bakery_private.staff_role()='Owner' or (id=auth.uid() and bakery_private.staff_role() is not null))
 with check (bakery_private.staff_role()='Owner' or (id=auth.uid() and bakery_private.staff_role() is not null));
create or replace function public.business_clock() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('zone',zone,'cutoff',cutoff) from bakery_private.settings
 where bakery_private.staff_role() is not null
$$;

drop function public.allow_staff(text,text,text);
create function public.prepare_staff(staff_email text,staff_name text,staff_role text)
returns uuid language plpgsql security definer set search_path='' as $$
declare address text:=lower(trim(staff_email)); code uuid:=gen_random_uuid();
begin
 if bakery_private.staff_role() is distinct from 'Owner' or staff_role not in ('Baker','Salesperson')
 then raise exception 'Owner and valid staff role required'; end if;
 if exists(select from auth.users where lower(email)=address) then raise exception 'Email already registered'; end if;
 insert into bakery_private.registrations as r(email,name,role,setup_token,expires_at)
 values(address,trim(staff_name),staff_role,code,now()+interval '5 minutes')
 on conflict(email) do update set name=excluded.name, role=excluded.role,
 setup_token=excluded.setup_token, expires_at=excluded.expires_at where r.role<>'Owner';
 if not found then raise exception 'Address reserved for owner'; end if;
 return code;
end $$;
revoke all on function public.prepare_staff(text,text,text) from public,anon,authenticated;
grant execute on function public.prepare_staff(text,text,text) to authenticated;

-- Called only in SQL Editor. Never expose the private schema to the Data API.
create function bakery_private.prepare_owner(owner_email text, owner_name text)
returns uuid language plpgsql security definer set search_path='' as $$
declare address text:=lower(trim(owner_email)); code uuid:=gen_random_uuid();
begin
 lock table bakery_private.registrations in share row exclusive mode;
 if exists(select from public.profiles where role='Owner') or
    exists(select from bakery_private.registrations where role='Owner' and email<>address) or
    exists(select from auth.users where lower(email)=address)
 then raise exception 'Owner already exists, another address is reserved, or this email already has an Auth account'; end if;
 insert into bakery_private.registrations as r(email,name,role,setup_token,expires_at)
 values(address,trim(owner_name),'Owner',code,now()+interval '24 hours')
 on conflict(email) do update set name=excluded.name,setup_token=excluded.setup_token,
 expires_at=excluded.expires_at where r.role='Owner';
 if not found then raise exception 'Address reserved for staff'; end if;
 return code;
end $$;
revoke all on function bakery_private.prepare_owner(text,text) from public,anon,authenticated;

create or replace function bakery_private.register_member() returns trigger
language plpgsql security definer set search_path='' as $$
declare reservation bakery_private.registrations;
begin
 if tg_op='UPDATE' and (old.email_confirmed_at is not null or new.email_confirmed_at is null) then return new; end if;
 select * into reservation from bakery_private.registrations where email=lower(new.email) for update;
 if not found or reservation.setup_token is null or reservation.expires_at is null or reservation.expires_at<=now()
    or reservation.setup_token::text is distinct from (new.raw_user_meta_data->>'bakery_code')
    or coalesce(new.encrypted_password,'')=''
 then raise exception 'Invalid or expired account setup'; end if;
 if new.email_confirmed_at is not null then
   insert into public.profiles(id,name,role,must_change_password)
   values(new.id,reservation.name,reservation.role,reservation.role<>'Owner');
   delete from bakery_private.registrations where email=reservation.email;
 end if;
 return new;
end $$;

-- Only a change to Supabase Auth's password hash can release the lock.
create function bakery_private.password_changed() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 update public.profiles set must_change_password=false,password_changed_at=clock_timestamp()
 where id=new.id and must_change_password;
 return new;
end $$;
revoke all on function bakery_private.password_changed() from public,anon,authenticated;
create trigger bakery_password_changed after update of encrypted_password on auth.users
 for each row when (old.encrypted_password is distinct from new.encrypted_password and
 old.encrypted_password<>'' and new.encrypted_password<>'')
 execute function bakery_private.password_changed();
commit;
