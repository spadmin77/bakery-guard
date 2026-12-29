# Account setup without confirmation email

Use one dedicated Supabase project per bakery. This release uses Supabase Auth with email and password, no SMTP or server keys in the browser.

## 1. Prepare the database

Back up existing installations. Check the project reference in the SQL editor before running anything.

- **New empty project** — run `supabase/migrations/20261228000100_bakery.sql` once.
- **Existing Bakery Guard project** — skip the base migration. Never reset an existing database. Check Authentication → Users for pending unconfirmed signups. Changing confirmation settings does not fix those accounts. Resolve them before upgrading. If the intended owner already signed up but has no profile, verify their identity and resolve their account with the project administrator before proceeding. Do not delete user records to retry.
- **Both** — run `supabase/migrations/20261230000100_password_setup.sql` once. Existing active accounts keep their passwords. Existing unused staff approvals must be replaced through Add staff. Keep bakery_private outside exposed schemas.

## 2. Configure Authentication after the migration

Under Supabase Authentication, enable email/password signups, turn **Confirm email** off and keep anonymous sign-ins off. Set a minimum password length of 12. Use the deployed HTTPS origin as Site URL. Do not disable email confirmation on the old schema. It relies on verified email addresses.

The email field is now a sign-in identifier. The app does not verify mailbox ownership. Check the spelling and the person's identity before sharing credentials. Password recovery by email would still require working mail delivery.

## 3. Deploy the updated frontend

Use the project ID and matching publishable key as described in README.md. Deploy the source with Vite, build command npm run build, output dist. Redeploy after changing variables. Refresh old browser tabs and installed apps. Never upload the unbuilt source as a static site.

## 4. Set up the first owner only

Skip this step for a registered owner. In Supabase SQL Editor replace the sample email and name. If the address was reserved earlier use that same address.

```sql
select bakery_private.prepare_owner('owner@example.com','Owner') as setup_code;
```

Give the returned code only to the intended owner through a private channel. It expires after 24 hours. Rerun the query for the same address before registration to replace an expired code. The code alone cannot create another owner once registration succeeds.

Choose **Set up owner account**, enter the code, reserved email and a unique password. No confirmation link is needed.

## 5. Check first login

Create staff from Staff → Add staff. The app uses a second, memory-only Auth client with an owner-authorized code valid for five minutes. A failed attempt can be retried for an unused address. No password is stored in the bakery tables. The temporary password itself has no automatic expiry. Share it privately and have staff change it immediately.

Test in a separate browser session. Staff must choose a new password before opening the dashboard. Verify that the temporary password fails afterward and the new password opens the appropriate role. Check that the owner session stays signed in. Suspend unused accounts from Staff.
