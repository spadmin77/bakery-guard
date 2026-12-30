# Account setup without confirmation email

Use one dedicated Supabase project per bakery. This release uses Supabase Auth with email and password, no SMTP or server keys in the browser.

## 1. Prepare the database

Back up existing installations. Check the project reference in the SQL editor before running anything.

- **New empty project** — run `supabase/migrations/20261228000100_bakery.sql` once.
- **Existing Bakery Guard project** — skip the base migration. Never reset an existing database. Check Authentication → Users for pending unconfirmed signups. Changing confirmation settings does not fix those accounts. Resolve them before upgrading. If the intended owner already signed up but has no profile, verify their identity and resolve their account with the project administrator before proceeding. Do not delete user records to retry.
- **Both** — run `supabase/migrations/20261230000100_password_setup.sql` once. Existing active accounts keep their passwords. Existing unused staff approvals must be replaced through Add staff. Keep bakery_private outside exposed schemas.

- Run `supabase/migrations/20261231000100_business_branding.sql` once to enable shared business logos. Its single logo is visible to signed-out visitors. Only the active owner can update it.

- Run `supabase/migrations/20270101000100_manager.sql` once after branding. If the other migrations are installed, run only this file. Existing accounts retain their roles. Deploy the updated app before adding managers.

- After the Manager migration, run `supabase/migrations/20270102000100_batch_permissions.sql` once. This enables per-manager batch review controls and hides unapproved batches from sales staff.

## 2. Configure Authentication after the migration

Under Supabase Authentication, enable email/password signups, turn **Confirm email** off and keep anonymous sign-ins off. Set a minimum password length of 6. Use the deployed HTTPS origin as Site URL. Do not disable email confirmation on the old schema. It relies on verified email addresses.

The owner signs in with email. For each new employee choose email or phone in Staff. A phone is a login identifier only. We normalize Ethiopian 09/07 mobile numbers to +251 and accept international numbers with a + prefix. Supabase stores the digits as an internal address ending in @phone.invalid. Keep the phone provider off. This flow requires neither SMS nor a working mailbox and cannot verify phone ownership. Phone users cannot receive password recovery email. Existing email accounts retain email login. Use a long unique password even though the minimum is six. The app does not verify mailbox ownership. Check the spelling and the person's identity before sharing credentials. Password recovery by email would still require working mail delivery.

## 3. Deploy the updated frontend

Use the project ID and matching publishable key as described in README.md. Deploy the source with Vite, build command npm run build, output dist. Redeploy after changing variables. Refresh old browser tabs and installed apps. Never upload the unbuilt source as a static site.

## 4. Set up the first owner only

Skip this step if a registered owner already has a profile. No owner registration is available in the app.

1. In SQL Editor, reserve the owner email if it was not already reserved. Replace the example values.

~~~sql
insert into bakery_private.registrations(email,name,role)
select lower('owner@example.com'),'Owner','Owner'
where not exists(select from public.profiles where role='Owner')
and not exists(select from bakery_private.registrations where role='Owner');
~~~

2. In Authentication → Users → Add user → Create new user, use the reserved address, a private password of at least 6 characters and Auto Confirm. Copy the User UID of the account you just created. If the email already exists, stop and verify the account independently before activation. Never grant ownership based on an email match alone.
3. In SQL Editor replace the placeholder with the verified User UID and run this statement. Only a database administrator can activate the first owner.

~~~sql
select bakery_private.activate_owner('REPLACE_WITH_VERIFIED_USER_UUID'::uuid);
~~~

4. Sign in normally with the owner's email and password. No email link or setup code is required.

## 5. Check first login

Create staff from Staff → Add staff. The app uses a second, memory-only Auth client with an owner-authorized code valid for five minutes. A failed attempt can be retried for an unused address. No password is stored in the bakery tables. The temporary password itself has no automatic expiry. Share it privately and have staff change it immediately.

Test in a separate browser session. Staff must choose a new password before opening the dashboard. Verify that the temporary password fails afterward and the new password opens the appropriate role. Check that the owner session stays signed in. Suspend unused accounts from Staff.
