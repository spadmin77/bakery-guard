# Bakery Guard

The frontend is a static React application. Supabase provides Auth, PostgreSQL, row-level security, database functions and Realtime. The browser uses the publishable key only. Photos are compressed into small JPEGs stored with their records in PostgreSQL. No separate API server is required.

## Install one bakery per project

1. Create a dedicated empty Supabase project. For a fresh installation, run the SQL in `supabase/migrations/20261228000100_bakery.sql` once in the Supabase SQL editor. This migration refuses a populated public schema or existing Auth users. Do not rerun it or reset a live project. Keep the private schema outside the exposed Data API schemas.
2. In Supabase Auth enable email/password registration and require email confirmation. Set Site URL to the deployed origin. Add the exact deployed /login URL to allowed redirect URLs. Use separate Supabase projects for preview and production.
3. Reserve the first owner once in the SQL editor, replacing the example email. If already reserved, skip this step.

```sql
insert into bakery_private.registrations(email,name,role)
select lower('owner@example.com'),'Owner','Owner'
where not exists(select from public.profiles where role='Owner')
and not exists(select from bakery_private.registrations where role='Owner');
```

4. Use a separate hosting deployment and domain for each client. Configure VITE_SUPABASE_PROJECT_ID (the 20-character reference only) and VITE_SUPABASE_PUBLISHABLE_KEY as build variables using the chosen project's Connect panel. Existing deployments can keep VITE_SUPABASE_URL instead of the ID. Remove that URL when switching projects. Always replace both the project reference and the matching publishable key. For development copy .env.example to .env.local and fill both values. Never use a service-role key, secret key or database password in Vite. Do not commit .env.local.
5. Use Node 24 to run `npm ci` and `npm run build`. Publish only dist on any HTTPS static host. Rewrite missing page routes to /index.html. Vercel uses vercel.json. Netlify and Cloudflare Pages can use the included _redirects file. Allow HTTPS and WSS connections to your Supabase project in content security policies. Rebuild after changing project or business settings. For development use `npm run dev`.
6. Use Register an approved email and verify the address. The first owner can approve staff registration under Staff. Each person chooses their own password. Approval alone does not send mail. Follow [the operations guide](UserGuide.md) for stock and sales.

## Configuration and upgrades

The default business settings are ETB, Africa/Addis_Ababa and midnight. Update business.json and the matching bakery_private.settings row together if time zone or cutoff changes. Keep separate backups before any upgrade. Add incremental SQL migrations to existing installations. This is a fresh install and does not copy records or credentials from a previous system. Replace public/bakery.svg and run npm run icons to customize the brand.

## Tests

Run `npm run verify` with Chrome installed, or set BROWSER_CHANNEL to msedge. Tests run the migration against disposable PostgreSQL-compatible PGlite with a small Auth fixture. The browser tests use a separate build and a test-only HTTP fixture on port 5189. They do not create accounts in the hosted project. Check email delivery, a signed-in session and cross-device Realtime on the deployed site before going live.

The sign-in image public/bread.jpg is the 960-pixel rendition of [Bread 1.jpg by ProjectManhattan](https://commons.wikimedia.org/wiki/File:Bread_1.jpg), released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Replace it with a client-approved landscape JPEG if desired. All catalog data and product images in browser tests belong to temporary fixtures.
