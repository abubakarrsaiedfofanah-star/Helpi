# Helpi backend

NestJS API backed by PostgreSQL and Prisma. The API connects people seeking financial support with helpers and NGOs. A request contains a support group and an amount; the app does not ask for the reason or track how assistance is paid.

## Database setup

The schema is PostgreSQL and its SQL is versioned under `prisma/migrations`. The migration lock file belongs at `prisma/migrations/migration_lock.toml`; keep schema changes in timestamped migration folders rather than applying untracked SQL to a live database.

### Use Supabase Postgres

1. In Supabase, open **Connect → ORM → Prisma**. For a persistent backend, use the Session pooler URL (port `5432`) as `DATABASE_URL`. For Vercel Functions, use the Transaction pooler URL (port `6543`, with `pgbouncer=true`) as `DATABASE_URL`, and the Session pooler URL (port `5432`) as `DIRECT_URL` for Prisma migrations and baselining. URL-encode special characters in the database password.
2. Copy `.env.example` to `.env` in this directory and set both URLs. Do not commit `.env` or share the connection strings.
3. Install backend dependencies with `npm install`.
4. Apply all pending SQL migrations, generate the Prisma client, and seed country operations: `npm run db:setup` (`npm.cmd run db:setup` in Windows PowerShell if script execution is restricted).
5. Check migration state with `npm run db:status`, then start the API with `npm run start:dev` and check `http://localhost:3000/api/health`.

`db:setup` runs `prisma validate`, `prisma generate`, `prisma migrate deploy`, and the idempotent country-configuration seed. It does not reset or drop existing data. The checked-in migrations also enable row-level security with no public client policies; the NestJS API must connect with the private Supabase PostgreSQL owner role so it can access tables and apply authorization in the API. Do not put the database password or service credentials in either frontend.

### Create the one administrator account

Regular registration always creates a `MEMBER`. To create the first and only admin, generate a private 20-byte Base32 TOTP seed from the repository root:

```bash
node backend/scripts/generate-admin-totp-seed.mjs
```

Add the result as API-only `ADMIN_BOOTSTRAP_TOTP_SECRET` in Vercel. To scan it, run `node scripts/create-admin-authenticator-qr.mjs` from the `backend` folder, paste the same seed into the prompt, and scan the QR saved locally on your computer; this does not send the seed to the site. This owner's secret is stored encrypted on the admin account, separately from member MFA secrets. Apply database migrations with `npm run db:setup`, then open `https://helpi-eight.vercel.app/admin/setup` and submit a new email, password, and current authenticator code. This creates a new verified `ADMIN` account; it cannot promote an existing member. Setup closes after an admin exists, and the dedicated `/auth/admin/login` route rejects member accounts and requires the owner's 2FA code. Remove `ADMIN_BOOTSTRAP_TOTP_SECRET` from the API environment after setup and redeploy; the admin's encrypted MFA key remains on the account. Never put the TOTP seed in `NEXT_PUBLIC_*` settings or the Supabase client.

If the database already contains an administrator, the setup route is closed. The migration refuses to run when the database already contains multiple admins so you can decide which single account should remain before applying it; it does not delete or demote accounts.

### Setup in the Supabase SQL Editor

If you want to create a brand-new Supabase database by pasting SQL:

1. In a fresh Supabase project, open **SQL Editor** and run [`supabase/parts/helpi_schema_part_1.sql`](supabase/parts/helpi_schema_part_1.sql), then `part_2.sql`, then `part_3.sql`, as three separate queries in that order. Then run [`supabase/single_admin_constraint.sql`](supabase/single_admin_constraint.sql) once. The smaller files avoid query truncation in the SQL Editor. The combined file [`supabase/helpi_complete_schema.sql`](supabase/helpi_complete_schema.sql) is for tools that execute SQL files directly. This setup creates the current Prisma schema, seeds country settings, and enables row-level security. It does not create a demo/admin account.
2. Set `DIRECT_URL` to the Supabase Session Pooler URI (port `5432`). For Vercel Functions, set `DATABASE_URL` to the Transaction Pooler URI (port `6543`) with `pgbouncer=true`; for local development, `DATABASE_URL` can use the same session/direct URI.
3. From `backend`, run `npm install`, then `npm run db:baseline:supabase`. This records the checked-in Prisma migration history for the schema you just created; it does not run or reset the SQL a second time. Run the single-admin SQL addendum before baselining so the one-admin migration is accurately represented in the database.
4. Run `npm run db:status` and `npm run db:setup`. The setup command should report the migrations as applied, regenerate Prisma, and safely seed country configuration.

Generate updated SQL exports after schema changes with `npm run db:export:supabase`. Use normal Prisma migrations for future changes. **Do not run the bootstrap over a database that already has Helpi tables or data.** For an existing project, set `DATABASE_URL` and run `npm run db:setup` instead.

RLS has no policies for Supabase `anon` or `authenticated` roles, so browser/mobile code must not query these tables with a Supabase public key. All access goes through the NestJS API using its private database connection.

### Deploy the API in the same Vercel project

The repository-root `vercel.json` uses Vercel Services to route `/api/*` to this NestJS service while the same deployment serves the admin and Flutter web app. In the existing Vercel project, set the Root Directory to the repository root and Framework Preset to **Services**. Add `DATABASE_URL` (Supabase Transaction Pooler URI with `pgbouncer=true`), `DIRECT_URL` (Supabase Session Pooler URI), `JWT_ACCESS_SECRET`, `MFA_ENCRYPTION_KEY_B64`, and `CORS_ORIGINS=https://helpi-eight.vercel.app` as server environment variables. Keep both database URLs secret; never prefix them with `NEXT_PUBLIC_`. Also configure the email webhook variables before enabling account registration. The API then shares the Vercel domain at `https://helpi-eight.vercel.app/api`; the frontend's `NEXT_PUBLIC_API_URL` should use that URL. If the SQL Editor bootstrap was used, run `npm run db:baseline:supabase` once before relying on future Prisma migrations.

### Use local PostgreSQL

For local development, copy `.env.example` to `.env`, keep its local `DATABASE_URL`, start Docker Desktop, and run `docker compose up -d postgres`. Then run `npm install` and `npm run db:setup` before starting the API. Docker Desktop is not installed in the current workspace, so the local `localhost:5432` database cannot be started here; use your Supabase connection or install/start PostgreSQL locally.

The NestJS entry point loads `.env` automatically. Development CORS allows loopback origins on any port; production must use explicit `CORS_ORIGINS` values. Set unique secrets before production and keep `EXPOSE_DEV_TOKENS=false`.

For a custom exchange-rate provider, set `FX_PROVIDER_URL` to an endpoint that accepts `base` and `symbols` query parameters and returns a `rates` object (for example, `{ "rates": { "USD": 1.08 } }`). Without it, the converter uses a daily reference-rate feed with two public mirrors. These estimates are informational and may lag; they are not payment quotes. Request amounts stay in the requester's selected country currency.

For production sign-ups, configure either a custom `EMAIL_WEBHOOK_URL` plus `EMAIL_WEBHOOK_SECRET`, or `RESEND_API_KEY` and `EMAIL_VERIFICATION_BASE_URL`. The Resend integration sends the verification message through Resend's email API. Set `EMAIL_FROM` to a sender on a verified domain when you own one; without a domain, the default `Helpi <onboarding@resend.dev>` is for Resend's limited testing and is not suitable for general public sign-ups. Resend may restrict testing to the account owner address. The verification link opens the `/community/` Flutter web app and expires after 30 minutes.

For a temporary pilot without email delivery, set `EMAIL_VERIFICATION_REQUIRED=false` in the backend environment. New accounts will be activated and signed in immediately, without proving ownership of the supplied email address. Use this only while verification email is unavailable; restore `true` (or remove the variable) after configuring a sender. Local development may set `EXPOSE_DEV_TOKENS=true` to verify accounts without email delivery; never do this in production.

## Connecting the Flutter app

- Android emulator: the default API URL is `http://10.0.2.2:3000/api`.
- Flutter web and desktop: the default API URL is `http://localhost:3000/api`.
- Physical phone: run with `flutter run --dart-define=API_URL=http://YOUR_COMPUTER_LAN_IP:3000/api` while both devices are on the same network. Allow port 3000 through the computer's firewall if needed.
- Start the admin Next.js app on port 3001 with `npm run dev -- -p 3001`; it uses the API at port 3000 by default.

The API listens on `0.0.0.0` so a phone on the local network can reach it. A local database is still required; the API cannot start successfully until Postgres is running and migrations are applied.

The API uses `/api` as its global prefix and publishes an OpenAPI document at `/api/docs` while the server is running.

## Core API areas

- `POST /api/auth/register`, `POST /api/auth/login`, email verification and account MFA.
- `GET /api/cases`, `GET /api/cases/:id`, `GET /api/cases/mine`, `POST /api/cases` and request status updates.
- `GET /api/messages/threads`, thread creation and direct messages between the helper and the request's account owner. When somebody posts for a person without an account, the poster's account is the contact point.
- `POST /api/reports` for community conduct and safeguarding reports.
- `GET /api/country-operations/public/:code` for public language and currency settings.
- Admin-only routes under `/api/admin` for community counts, published requests, accounts, organizations, open safety reports and audit activity.

### Chat media and calls

Chat supports image and video attachments (videos up to 100 MB by default) using the private S3-compatible bucket settings above. Apply the `202612060001_chat_attachments` Prisma migration before deploying the API. Calls use authenticated Socket.IO signaling and WebRTC; the mobile client includes a public STUN server for basic peer-to-peer connections. For dependable calls across carrier networks, firewalls, and restrictive NAT, configure a TURN relay and provide short-lived TURN credentials to the client. Do not bake permanent TURN credentials into the Android app. Camera and microphone permissions are requested when the user starts a call.

## Admin API

Every `/api/admin` route requires an active, email-verified account with the `ADMIN` role. The portal uses the same MFA-aware sign-in as the app.

| Method and path | Purpose |
| --- | --- |
| `GET /admin/dashboard` | Counts for accounts, requests, reports, organizations and request groups |
| `GET /admin/users?q=&status=&page=&pageSize=` | Search accounts with bounded pagination |
| `PATCH /admin/users/:id/status` | Activate, suspend or disable an account; protects the last active administrator |
| `GET /admin/requests` | Published request group, amount, public name and location |
| `GET /admin/organizations` | NGO and community organization directory |
| `GET /admin/safety-reports` | Open and in-review community reports |
| `PATCH /admin/safety-reports/:id/status` | Mark a report in review, resolved or dismissed |
| `GET /admin/audit` | Recent administrator action history |

Account and report status changes are written to the audit log in the same database transaction. Admin request views do not include financial verification queues or payment activity.

## Configuration notes

- Set `CORS_ORIGINS` to the exact trusted frontend and admin origins.
- Use HTTPS, long random secrets, private database backups and a managed secrets store outside local development.
- Configure email delivery for account verification and recovery.
- Add distributed rate limiting before running multiple API instances.
- Use database migrations for schema changes; do not use `db push` in production.
