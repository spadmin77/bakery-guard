# Bakery Guard: new client setup

Follow these steps in order for each new bakery. Every bakery gets its own Supabase project and its own website.

## What is in this folder

| File | When to use it |
| --- | --- |
| `1-install-database.sql` | Step 2. Creates the whole database. Also upgrades a bakery that is already running |
| `2-reserve-owner.sql` | Step 4. Reserves the owner's email |
| `3-activate-owner.sql` | Step 4. Turns that user into the owner |
| `4-check-install.sql` | Step 5. Confirms everything is in place |
| `send-report-function.ts` | Step 8, optional. Emails issue reports to you |

## Before you start

Have these ready:

- A Supabase account and a Vercel account
- Access to the GitHub repository `spadmin77/bakery-guard`
- The bakery's name, logo, and the owner's name and email address
- The bakery's currency, time zone, and the hour its business day starts

The standard settings are Ethiopian birr (ETB), Addis Ababa time, and a day that starts at midnight. If those suit the client, you do not need to edit any code.

**If they do not suit the client,** make a private copy of the repository for this client and edit `business.json` in it. Use that copy in step 6. Do not edit the shared repository, because it is public and other clients may be using it.

## Step 1. Create the Supabase project

1. In Supabase, choose **New project** and name it after the bakery.
2. Set a strong database password and save it in your password manager. The app never needs it.
3. Keep the **Data API** turned on. The app uses it.
4. Wait until the project is ready.
5. Write down the **project reference**, the 20-character code in the project's address.

Do not add any users yet. The installer refuses to run if the project holds other tables or users.

## Step 2. Install the database

1. Open **SQL Editor → New query**.
2. Copy everything from `1-install-database.sql` and paste it in.
3. Only if the time zone or start hour is different: find `insert into bakery_private.settings(zone,cutoff)` and change `'Africa/Addis_Ababa'` and `0`. They must match `business.json`.
4. Check that you are in the right project. Make sure no text is selected, then choose **Run**.
5. Wait for the result **New installation complete**.

If it fails, nothing is installed. Read the error before trying again. "Requires an empty project" means this project already has tables or users.

## Step 3. Set up sign-in

In **Authentication**, set the following and save:

| Setting | Value |
| --- | --- |
| Email sign-in | On |
| Allow new users to sign up | On |
| Confirm email | **Off** |
| Anonymous sign-ins | **Off** |
| Phone sign-in | Off |
| Minimum password length | 10 recommended, 6 at least |

Sign-ups must be on so the owner can add staff. The database still rejects anyone the owner has not added.

The app's own screens mention 6 characters. If you set 10, tell the owner and staff to use at least 10.

Check that `bakery_private` is **not** listed under exposed schemas in the Data API settings.

## Step 4. Create the owner

1. Open `2-reserve-owner.sql`. Replace `owner@example.com` and `Example Owner` with the owner's real email and name.
2. Run it in a new query. Check that the email shown is correct.
3. Go to **Authentication → Users → Add user → Create new user**.
4. Enter the same email and a strong password. Tick **Auto Confirm User**, then create the user.
5. Open the new user and copy the **User UID**.
6. Open `3-activate-owner.sql`. Replace `REPLACE_WITH_USER_UID` with that UID. Keep the quotes.
7. Run it. You should see one row with the role **Owner** and active set to **true**.

## Step 5. Check the installation

Run `4-check-install.sql`. Every check should say **OK**. The last two rows show the time zone and start hour, which must match `business.json`.

If any row says **PROBLEM**, stop and fix it before going further.

## Step 6. Publish the website

1. In Supabase, copy the **publishable key** from the project's API keys. It starts with `sb_publishable_`.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Use these settings:

   | Setting | Value |
   | --- | --- |
   | Framework | Vite |
   | Node version | 24.x |
   | Install command | `npm ci` |
   | Build command | `npm run build` |
   | Output directory | `dist` |

4. Add these environment variables for **Production**:

   | Name | Value |
   | --- | --- |
   | `VITE_SUPABASE_PROJECT_ID` | The 20-character project reference |
   | `VITE_SUPABASE_PUBLISHABLE_KEY` | The key starting with `sb_publishable_` |

5. Choose **Deploy**. If you add or change a variable later, redeploy.
6. Copy the finished `https://` address. In Supabase, open **Authentication → URL Configuration** and set it as the **Site URL**.

**Never** put a secret key, a service-role key or the database password in Vercel.

## Step 7. Set up the bakery in the app

1. Open the website and sign in as the owner.
2. In **Settings**, save the business name and upload the logo.
3. In **Staff → Add staff**, add each person with an email or phone number, a role and a temporary password. Give each person their password privately. They must change it at first sign-in.
4. In **Permissions**, choose which pages and features each role can use. Use **By person** for exceptions.
5. In **Products**, add each product with its price, unit and minimum stock.
6. In **Inventory**, add ingredients and packaging. In **Targets**, set daily targets.

**Tell the owner:** there is no "forgot password" screen in the app, so keep the owner password safe. People who sign in with a phone number cannot receive reset emails.

## Step 8. Email issue reports (optional)

This sends reports from **Settings → Report Issue** to your support inbox. The rest of the app works without it.

1. Create a Resend account, verify your sending domain and create a sending API key.
2. In Supabase, open **Edge Functions → Secrets** and add:

   | Name | Value |
   | --- | --- |
   | `RESEND_API_KEY` | Your Resend key |
   | `REPORT_FROM_EMAIL` | An address on your verified domain |
   | `REPORT_TO_EMAIL` | Your support inbox |

3. In **Edge Functions**, create a function named exactly `send-report`. Paste in everything from `send-report-function.ts` and deploy it.
4. Send a test report from the app. Allow one minute between reports.

Tell the client where these reports go. Each one includes the staff member's name and role.

## Step 9. Test before handover

Do this with the owner. **These entries stay in the client's records**, so use the first real batch and sale, or practise in a separate test project.

- [ ] A baker signs in, changes their password and submits a batch
- [ ] The owner or a manager approves it, and it appears in Stock
- [ ] A manager **cannot** approve a batch they submitted themselves
- [ ] A salesperson sells two different products together, gets one receipt, and both stocks go down
- [ ] A manager can lock the day but **cannot** unlock it
- [ ] The owner can unlock the day
- [ ] A change on one device appears on another
- [ ] The website still opens after refreshing any page

## Step 10. Finish

- Check that the Supabase plan includes backups.
- Turn on two-step sign-in for your Supabase, Vercel and GitHub accounts.
- Record the details below in a private place. Do not write passwords in it.

| Item | Value |
| --- | --- |
| Bakery name | |
| Supabase project reference | |
| Website address | |
| Owner email | |
| Date installed | |
| Last SQL part included | Part 11, `20270108000100_cart_sales.sql` |

## If something goes wrong

| Problem | What to check |
| --- | --- |
| "Requires an empty project" | The project has tables or users that are not from Bakery Guard. Check that you picked the right project, or use a new, empty one |
| "Check the reserved email and dashboard-created user ID" | The user's email must match the one in file 2, and Auto Confirm must be ticked |
| "Owner already exists" | File 3 has already worked. Do not run it again |
| The website build fails | Check both Vercel variables. The key must start with `sb_publishable_` |
| "Account inactive" at sign-in | The user is not activated. Run file 3, then file 4 |
| Adding staff fails | Sign-ups must be on, Confirm email must be off, and the password must meet the minimum length |
| A page shows "not found" after refresh | The host must send all addresses to `/index.html`. Vercel does this already |

## Updating clients later

If several client websites use the same repository, a change to its main branch can update all of them at once. When an update changes `1-install-database.sql`, upgrade each client's database **before** publishing the update.

To upgrade a bakery that is already running:

1. Back up its database.
2. Run the whole of `1-install-database.sql` in its SQL Editor. It adds only the missing parts and keeps all records, accounts and settings.
3. Check the result. **Upgrade complete** means parts were added. **Already up to date** means there was nothing to add. If it fails, nothing is changed.

Skip files 2 and 3, because the bakery already has an owner. It is safe to run file 1 again.
