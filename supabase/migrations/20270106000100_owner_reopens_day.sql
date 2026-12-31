-- Apply after limits and controls. Managers can still close the day.
begin;
alter policy remove on public.day_locks
  using (bakery_private.staff_role()='Owner');
commit;
