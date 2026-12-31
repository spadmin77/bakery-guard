-- FILE 2: reserve the owner's email. Run once, after 1-install-database.sql.
-- Change the two values below. If a name has an apostrophe, double it: 'O''Brien'
insert into bakery_private.registrations(email,name,role)
select lower('owner@example.com'),'Example Owner','Owner'
where not exists(select from public.profiles where role='Owner')
  and not exists(select from bakery_private.registrations where role='Owner');

-- Expect one row with the correct email. If it is wrong, stop and fix it first.
select email,name from bakery_private.registrations where role='Owner';
