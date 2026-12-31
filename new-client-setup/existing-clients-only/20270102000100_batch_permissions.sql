-- Apply after 20270101000100_manager.sql. Preserve existing approval access.
begin;
alter table public.profiles add column can_review_batches boolean not null default true;

-- Profile updates by staff only have column privileges for avatar_url.
create function public.set_batch_permission(member uuid, enabled boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
  if bakery_private.staff_role() is distinct from 'Owner' then
    raise exception 'Owner required';
  end if;
  update public.profiles set can_review_batches=enabled
    where id=member and role='Manager';
  if not found then raise exception 'Manager required'; end if;
end $$;
revoke all on function public.set_batch_permission(uuid,boolean) from public, anon;
grant execute on function public.set_batch_permission(uuid,boolean) to authenticated;

-- Check the current profile on every review, including already signed-in sessions.
alter policy edit on public.production_batches
  using (
    bakery_private.staff_role()='Owner' or
    (bakery_private.staff_role()='Manager' and
      (select p.can_review_batches from public.profiles p where p.id=auth.uid()))
  )
  with check (bakery_private.staff_role() in ('Owner','Manager'));

-- Pending and rejected batches never appear in salesperson queries.
alter policy read on public.production_batches using (
  bakery_private.staff_role() in ('Owner','Manager','Baker')
  or (bakery_private.staff_role()='Salesperson' and status='Confirmed')
);
commit;
