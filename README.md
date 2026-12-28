# Bakery Guard

A Vite and React app with a Node.js API at /api/guard and persistent PostgreSQL. Use a separate deployment and dedicated PostgreSQL project per bakery. The repository has no live database, deployment credentials, or initial accounts.

## Shared preparation and Vercel deployment

1. Choose a new dedicated PostgreSQL project with TLS, connection pooling, backups, and a database owner with permission to create roles and schemas. Use a fresh cluster because PostgreSQL roles are cluster-wide. Do not point this project at an existing client's database. The migration creates bg_authenticated and bg_anon roles and uses the auth and bakery_private schemas.
2. Configure business.json before building. The defaults are ETB, Africa/Addis_Ababa, and a midnight cutoff. Set receipt contact and support email as needed. Replace public/bakery.svg and run npm run icons with Chrome installed to change the app icon.
3. With Node.js 24 and npm, run `npm ci` and `npm run build`. In a trusted shell set MIGRATION_DATABASE_URL to the **direct** TLS connection string for the new database. Run `npm run migrate` once and clear the variable. This command installs the schema in a transaction and applies the timezone and cutoff. It refuses an unrelated populated public schema. Builds never migrate a database.
4. Import this repository as a new Vercel project using the root directory, Vite preset, Node 24 and `npm ci` for installation. Set the following sensitive variables in Production only, then deploy.

| Variable | Value |
| --- | --- |
| DATABASE_URL | Pooled TLS connection string for the same database and role used for migration. Use a provider endpoint with certificate verification. |
| OWNER_SETUP_CODE | Unique random secret of at least 24 characters, used only to create the first owner. |

Generate a setup secret locally with `node -p "require('node:crypto').randomBytes(32).toString('hex')"`. Never prefix secrets with VITE_ or commit them. Use an independent database and setup code for previews, or leave preview database access disabled.

5. Visit /api/guard on the deployment. Expect a JSON object with required set to true. Open /login and create the first owner. Confirm required is now false. Remove OWNER_SETUP_CODE and redeploy. Verify direct navigation to /dashboard and login, then create staff and run the checks in [UserGuide.md](UserGuide.md) on a separate test deployment before entering real records.

## Node.js or Docker deployment

Use steps 1–3 above for any host. For a normal Node service install with `npm ci`, build with `npm run build` and start with `npm start`. Include development dependencies at build time. For container hosting build the included Dockerfile and run the resulting image. The server binds to 0.0.0.0 on PORT (default 3000). Serve the app and /api/guard on the same domain at the site root. Static file hosting alone cannot run the API.

Set DATABASE_URL and OWNER_SETUP_CODE as described above, plus PUBLIC_ORIGIN set to the external HTTPS origin, for example `https://bakery.example.com`. Terminate HTTPS at the hosting provider or a reverse proxy. Only set TRUST_PROXY_HOPS if the service is accessible exclusively through a known fixed number of trusted proxies which sanitize forwarded headers. Otherwise login attempts share the connecting proxy's rate limit. Check /api/guard, create the owner and remove the setup code as in step 5. Include business.json and server/migrations in release jobs. On upgrade back up the database and run npm run migrate before starting the new code.

## Operations

The function uses a small connection pool per instance. Use a pooled endpoint in a nearby region and monitor database connections and function usage. User sessions are revocable in PostgreSQL and expire after eight hours. Refreshing a tab requires sign-in. Browsers cache static files only through the service worker. All operations require connectivity. Keep a secure copy of the owner credentials because there is no email recovery.

Take a database snapshot before upgrades. Test restoring to a separate project. Add new SQL files in server/migrations in filename order, run npm run migrate against the intended environment, then deploy compatible code. A code rollback alone does not undo schema changes. Rerun migrations and rebuild after changing business settings.

## Verification

Run `npm run verify` for lint, isolated SQL tests, production build and browser transaction tests. Run `npm run test:responsive` for screen sizes, languages and photo checks. Chrome is required, or set BROWSER_CHANNEL to msedge. PGlite and the test HTTP server are test-only. No hosted credentials are needed for the test suite.

The sign-in image public/bread.jpg is the 960-pixel rendition of [Bread 1.jpg by ProjectManhattan](https://commons.wikimedia.org/wiki/File:Bread_1.jpg), released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Replace it with a client-approved landscape JPEG if desired. All catalog data and product images in browser tests belong to temporary fixtures.
