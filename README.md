# Bakery Guard

Bakery Guard tracks ingredients, production, approved stock, sales and custom orders. It uses React, Vite and Supabase Auth, PostgreSQL, row-level security and Realtime. Each bakery gets its own Supabase project, deployment and domain. No separate application server is required.

## Choose your task

| Task | Instructions |
| --- | --- |
| Set up a new client | [Single SQL file](supabase/database.sql) · [Installation and owner activation](ACCOUNT-SETUP.md#new-client) |
| Update an existing client | [Upgrade checklist](ACCOUNT-SETUP.md#existing-client) |
| Train staff | [User guide](UserGuide.md) · [Printable PDF](docs/Bakery-Guard-User-Guide.pdf) |
| Export reports | [Excel and PDF steps](UserGuide.md#export-a-report) |
| Compare permissions | [Owner, Manager, Baker and Salesperson](UserGuide.md#role-permissions-matrix) |
| Troubleshoot a deployment | [Setup checks](ACCOUNT-SETUP.md#troubleshooting) |

## How inventory works

A baker submits a batch with optional material quantities. The owner or a manager with review permission approves it. Approval consumes supplies and releases finished stock together. The salesperson sees only approved units with a positive balance. Direct sales and waste reduce those units. Custom orders are handled separately.

Under **Permissions**, the owner switches every page and feature on or off, by role or for one person. The database enforces each switch. By default, managers can view financial reports and lock the current day, while reopening it, staff administration, business branding, petty cash entries and reversals start as owner-only. Only the owner can change permissions.

## Offline use and reports

Open the deployed HTTPS app and the required screens online before going offline. Cached data and pending entries stay in IndexedDB on the device. When the app reconnects with the same account it retries pending entries in order. A rejected entry stays visible for reconciliation. Do not clear site storage while work is pending. See [offline instructions](UserGuide.md#working-offline).

The owner can update the public business name and logo in Settings. Checkout stores a seller name with each sale. Direct issue reports require a separate [Supabase Edge Function and Resend setup](ACCOUNT-SETUP.md#6-set-up-direct-email-reports).

## Build and host

Use Node.js 24.x and npm in the directory containing package.json. The committed npm configuration and package lock are part of the build. Complete the database steps in the [setup guide](ACCOUNT-SETUP.md) before using a new project.

For local development, copy [.env.example](.env.example) to .env.local once and fill in both values. Never commit .env.local. Development uses the configured database, so choose a test project for experiments.

~~~sh
npm ci
npm run dev
~~~

| Build setting | Value |
| --- | --- |
| VITE_SUPABASE_PROJECT_ID | 20 lowercase letters or digits from the project reference |
| VITE_SUPABASE_PUBLISHABLE_KEY | Matching public key beginning with sb_publishable_ |
| Configuration | [business.json](business.json) for the selected bakery |
| Production build | npm run build |
| Publish directory | dist |
| Route fallback | Serve /index.html for unknown page routes |

Only public values belong in a browser build. Never use a database password, service-role key or secret key. Remove an old VITE_SUPABASE_URL when switching projects. Rebuild after any configuration change.

Vercel uses [vercel.json](vercel.json). Netlify and Cloudflare Pages can use [public/_redirects](public/_redirects). Other HTTPS static hosts need equivalent route fallback and permission for HTTPS and WebSocket connections to the chosen Supabase project. Publish only the production output. Never deploy dist-test.

## Maintain and verify

- **src/** contains pages, session handling, translations and Supabase access. The database enforces permissions. Keep bakery_private outside exposed schemas.
- **New clients** — Run [supabase/database.sql](supabase/database.sql) once in an empty Supabase project before creating Auth users. Then follow the owner activation steps.
- **Existing clients** — Back up, then run the same file. It adds only the missing parts and can be run again safely. Do this before deploying the matching website.
- **Maintainers** — Edit supabase/migrations/, never database.sql. After adding a migration, add its check to scripts/build-install.mjs, run `npm run build:sql` and commit the result. `npm test` checks that the file matches and tests new installs, rollback and upgrades from every earlier version.
- **public/** contains fallback artwork. To replace the bundled icons, edit public/bakery.svg and run npm run icons. The owner can upload the shared business logo from Settings. Compressed photos are stored in PostgreSQL.
- **tests/** contains local fixtures. Run npm run verify with the build variables set, Chrome installed and port 5189 available. Set BROWSER_CHANNEL to msedge to use Edge. The suite runs lint, database and inventory checks, production build, browser workflows, responsive layouts, permissions and navigation. Authentication and Realtime are simulated locally using a test service and disposable PGlite database. Verify hosted Auth and cross-device updates separately.
- The browser fixture tests/bread.jpg is the 960-pixel rendition of [Bread 1.jpg by ProjectManhattan](https://commons.wikimedia.org/wiki/File:Bread_1.jpg), released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
