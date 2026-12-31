-- FILE 3: make that user the owner. Run once, after creating the user
-- in Authentication > Users. Paste their User UID between the quotes.
select bakery_private.activate_owner('REPLACE_WITH_USER_UID'::uuid);

-- Expect one row: Owner, active = true.
select id,name,role,active from public.profiles where role='Owner';
