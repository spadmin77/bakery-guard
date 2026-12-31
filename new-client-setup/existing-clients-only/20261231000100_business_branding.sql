-- Apply once after the account setup migration. Only the business logo is public.
begin;
create table public.business_branding (
  singleton boolean primary key default true check (singleton),
  logo text check (length(logo) <= 300000 and logo ~ '^data:image/png;base64,[A-Za-z0-9+/]+=*$')
);
alter table public.business_branding enable row level security;
revoke all on public.business_branding from public, anon, authenticated;
grant select on public.business_branding to anon, authenticated;
grant update(logo) on public.business_branding to authenticated;
create policy read_logo on public.business_branding for select to anon,authenticated using (true);
create policy manage_logo on public.business_branding for update to authenticated
using (bakery_private.staff_role()='Owner') with check (bakery_private.staff_role()='Owner');
insert into public.business_branding(singleton) values(true);
alter publication supabase_realtime add table public.business_branding;
commit;
