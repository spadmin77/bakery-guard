# Client installation and upgrades

Use a dedicated Supabase project and a separate hosting project per bakery. Check the project reference before every SQL operation. Use a private client-specific checkout or branch for business settings. Keep the shared repository generic.

## New client

### 1. Prepare the files

Start with the current repository root containing package.json, business.json, public, src and supabase. Keep the hidden .npmrc file. Do not copy another bakery’s .env.local, .vercel directory, build output or account records.

Edit business.json for this client. Here is an example with midnight as the start of the business day.

~~~json
{
  "name": "Example Bakery",
  "currency": "ETB",
  "timeZone": "Africa/Addis_Ababa",
  "cutoffHour": 0,
  "receiptContact": ""
}
~~~

Use a three-letter uppercase currency and an integer cutoff from 0 to 23. The owner can override the business name in Settings. Reports use the server function in step 6. Use public contact information only. A Git-connected host builds the files on the selected branch, so a change saved only on your computer will not appear there.

### 2. Create the database

Create an empty Supabase project for this bakery. Record its name and reference. Leave Authentication → Users empty until step 4. Keep bakery_private outside the exposed API schemas.

**Run one SQL file for a fresh installation.** It includes the database, password setup, business logo, Manager role, batch approval permissions individual page access, seller names and report authorization.

1. Open [new-client.sql](supabase/new-client.sql). On GitHub choose **Raw** and copy the entire file.
2. In the new Supabase project, open **SQL Editor → New query** and paste the file.
3. If you changed the business day in business.json, find **insert into bakery_private.settings(zone,cutoff)** in the pasted SQL. Replace only the values 'Africa/Addis_Ababa' and 0 with your matching time zone and cutoff. Otherwise leave them unchanged.
4. Check the project reference. Run the whole query once with no text selected. Wait for success. Record the installed release or commit.
5. Continue to step 3. Do not run the individual migrations as well. Creating the owner in step 4 remains separate because it requires the verified Auth user UID.

The installer runs as a single transaction. If it fails, stop and inspect the error before retrying. It refuses projects with existing public tables or Auth users. For an existing bakery, follow the [upgrade checklist](#existing-client).

### 3. Configure authentication

After the combined installation succeeds, open Authentication settings. Enable the email/password provider and new user signups. Turn off Confirm email and anonymous sign-ins. Set the password minimum to 6. Leave the phone provider off. Save changes. Set the Site URL to the final HTTPS address once available.

The owner creates staff accounts inside the app. A database trigger requires an authorized registration. Email confirmation and SMS are not used. Phone login maps normalized digits to an internal address ending in @phone.invalid. It cannot verify phone ownership or receive password recovery email. Verify identities before sharing credentials.

### 4. Create the first owner

Run this only when no owner exists. In SQL Editor replace both example values with the verified owner email and display name. Double any apostrophe in a SQL string.

~~~sql
insert into bakery_private.registrations(email,name,role)
select lower('owner@example.com'),'Example Owner','Owner'
where not exists(select from public.profiles where role='Owner')
and not exists(select from bakery_private.registrations where role='Owner');

select email,name from bakery_private.registrations where role='Owner';
~~~

Check the returned email before continuing. In Authentication → Users → Add user → Create new user, enter that email, set a strong private password and select Auto Confirm. Create the user and copy the **User UID**. If an account already exists, verify its identity independently before activation. Never grant ownership based on email alone.

In SQL Editor, replace the placeholder below with that user’s UUID, including the hyphens. Keep the single quotes. The UID differs from the project reference.

~~~sql
select bakery_private.activate_owner('REPLACE_WITH_VERIFIED_USER_UUID'::uuid);
select id,name,role,active from public.profiles where role='Owner';
~~~

Expect one active owner with the verified UID. No activation code, public owner signup or email link is needed.

### 5. Deploy to Vercel

1. In Supabase, copy the project reference and publishable key from the project connection details or API settings. Use the key beginning with sb_publishable_. A legacy anon JWT will fail this build.
2. In Vercel, create a new project and import the intended Git repository and branch. Set the root to the directory containing package.json. Select Vite, Node 24.x, install command **npm ci**, build command **npm run build** and output directory **dist**.
3. In Environment Variables add **VITE_SUPABASE_PROJECT_ID** with the 20-character reference only and **VITE_SUPABASE_PUBLISHABLE_KEY** with the matching public key. Enter raw values without quotes. Remove any stale VITE_SUPABASE_URL. Never enter a service-role key, secret key or database password.
4. Apply these to Production. Use a separate test database for previews or disable previews. Deploy. If you added variables after the first build, redeploy the current commit.
5. Open the HTTPS address, update the Supabase Auth Site URL and refresh /login directly. Confirm the correct bakery name before signing in.

### Other static hosts

Use the same variables and build settings. For a manual build, install Node 24.x, copy .env.example to .env.local in the project root, fill in both values and run the following commands.

~~~sh
npm ci
npm run build
~~~

Upload the contents of dist to the site root. Serve static files normally and rewrite unmatched application routes to /index.html. Use HTTPS. Allow HTTPS and WSS to the selected Supabase project. Refresh /dashboard to verify routing.

Security headers are defined once, in vercel.json. The build copies them to dist/_headers for Netlify and Cloudflare Pages, and puts the content policy in index.html for every host. On any other host, also set **X-Content-Type-Options**, **Referrer-Policy** and the full **Content-Security-Policy** from vercel.json in the server settings. The rule that stops other sites from framing the app works only as a server header.

### 6. Set up direct email reports

The browser calls the [send-report Edge Function](supabase/functions/send-report/index.ts) while signed in. Each client project needs its own function deployment. The SQL installer provides the authorization and rate limit. The frontend host does not deploy the function.

1. Create a Resend account, [verify your sending domain](https://resend.com/domains) and create a sending API key. Use an authorized sender such as reports@your-verified-domain.com.
2. In the correct Supabase project, open **Edge Functions → Secrets**. Set **RESEND_API_KEY** to your sending key, **REPORT_FROM_EMAIL** to the verified sender and **REPORT_TO_EMAIL** to your private support inbox. Never put these secrets in business.json, Git or Vite variables.
3. Deploy the function as **send-report**. In the Supabase dashboard create the function using the editor and paste the entire linked index.ts, or use the CLI from the repository root with the correct project reference.

~~~sh
supabase login
supabase functions deploy send-report --project-ref YOUR_PROJECT_REF
~~~

4. Sign in with an active bakery account, open **Settings → Report Issue** and submit a test with the recipient’s permission. Check the provider delivery log and inbox. The server uses only the configured REPORT_TO_EMAIL destination and ignores any address submitted by the browser. It includes the business name or project URL, employee name, role, category and message. Tell clients about this destination before enabling reports.
5. Allow one minute between attempts. A successful response means the provider accepted the email. If delivery fails, check the sender domain, function secrets, deployed function logs and latest migration.

See [Supabase secrets](https://supabase.com/docs/guides/functions/secrets), [function deployment](https://supabase.com/docs/guides/functions/deploy) and [Resend email API](https://resend.com/docs/api-reference/emails/send-email).

### 7. Hand over the bakery

Sign in with the owner email and password. In Settings, save the business name and upload the logo. Set page and batch review permissions from Permissions. Add staff from Staff → Add staff. Choose email or phone and assign Manager, Baker or Salesperson. Give each person a unique temporary password privately. The internal provisioning authorization lasts five minutes. The temporary password itself does not expire automatically.

Use the [user guide](UserGuide.md) to set up products, supplies and targets. Verify staff password rotation in a second browser, review permissions and check live updates across devices. Use a separate test project for practice transactions. On production observe the first real batch and sale to avoid recording fictitious revenue.

## Existing client

**Never run new-client.sql on an existing bakery.** Use the following list to identify missing upgrades. File 1 is shown for reference only. The current combined installer includes all files below.

| Order | SQL file | Purpose |
| --- | --- | --- |
| 1 | [20261228000100_bakery.sql](supabase/migrations/20261228000100_bakery.sql) | Empty projects only. Creates tables, access policies and stock operations |
| 2 | [20261230000100_password_setup.sql](supabase/migrations/20261230000100_password_setup.sql) | Owner activation and staff password change |
| 3 | [20261231000100_business_branding.sql](supabase/migrations/20261231000100_business_branding.sql) | Shared logo |
| 4 | [20270101000100_manager.sql](supabase/migrations/20270101000100_manager.sql) | Manager role |
| 5 | [20270102000100_batch_permissions.sql](supabase/migrations/20270102000100_batch_permissions.sql) | Per-manager review switch and salesperson stock isolation |
| 6 | [20270103000100_page_access.sql](supabase/migrations/20270103000100_page_access.sql) | Owner-controlled page access for each employee |
| 7 | [20270104000100_business_and_reports.sql](supabase/migrations/20270104000100_business_and_reports.sql) | Editable business name, seller names and report authorization |
| 8 | [20270105000100_limits_and_controls.sql](supabase/migrations/20270105000100_limits_and_controls.sql) | Text size limits, no self-approval by managers and no manager price changes on a closed day |
| 9 | [20270106000100_owner_reopens_day.sql](supabase/migrations/20270106000100_owner_reopens_day.sql) | Only the owner can reopen a closed day |

1. Verify the project reference and site, take a backup, record the running commit and confirm the applied SQL filenames. If uncertain, inspect the project before proceeding. Do not run the first migration, reset the database or delete Auth users.
2. Check for pending unconfirmed users before upgrading older authentication. Confirm their identities with the administrator. The old schema relies on email verification. Change Auth settings only after the password migration succeeds.
3. Apply only missing migrations in the table’s order. If the business name upgrade is already installed, run files 8 and 9. If the last migration was page access, run files 7 to 9. If it was batch permissions, run files 6 to 9. Configure direct reports in step 6 of the new client instructions. Existing active accounts keep their roles. Create no new owner if one is already active.
4. Keep this client’s own business settings and build variables. Deploy the matching frontend, reopen installed apps and verify the owner, manager switch and sales flow. Do not change the business cutoff mid-shift.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Requires an empty project | The installer detected existing public tables or Auth users. Stop. Check the selected project and migration history. Use a new empty project for a new bakery. |
| Build fails or login is blank | Check the deployment log, root directory, Node version, production variables, project reference and publishable key. Redeploy after edits. Verify the browser loaded the current bundle. |
| Refresh returns 404 | Check the site root, dist output and SPA fallback. |
| Owner cannot sign in | Verify the reserved email, confirmed Auth user, matching active profile UID and deployed project. Do not activate an unknown account. |
| Add staff fails | Check the password migration, allowed signups, email confirmation setting, password minimum and duplicate identifiers. Retry only after checking whether the account exists. |
| Page access missing in Permissions | Check that migration 6 ran and the new build is deployed. Sign in as Owner and open Permissions from the navigation. |
| Manager switch unavailable | Verify the combined installation or the Manager and batch permission upgrades succeeded and that the newest frontend is deployed. |
| Another device is stale | Check connectivity, the Supabase Realtime publication for bakery_changes and business_branding, and WebSocket access. Refresh and verify history before repeating a sale. |
