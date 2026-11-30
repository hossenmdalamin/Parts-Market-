# Parts Market — Full Local Supabase Development Setup

This branch adds a reproducible local Supabase stack for development and automated tests.
It is intentionally separate from the hosted production project.

## Safety boundary

- The local project ID is `parts-market-local`; it is not linked to the hosted project.
- Do not run `supabase link`, `supabase db push`, or `supabase migration up --linked` for this workflow.
- Never put a production database password, service-role key, or customer data in this branch.
- The baseline migration contains schema and policies only. It does not copy production users, products, orders, coupons, inventory, Storage files, or secrets.
- Local Auth users, database rows, and Storage objects are disposable.
- Do not point the browser at the production Supabase URL while testing.

## Local demo data and browser configuration

The local database is seeded with clearly labelled `[LOCAL DEMO]` products, sample bike brands/models,
categories, and local store settings. These fixtures are created only by `supabase db reset` and are not
copied to the hosted database.

All customer-facing and admin HTML pages load `config-loader.js`. On localhost and private LAN hosts it
loads only the ignored `config.local.js`; it never falls back to the production `config.js`. On the
published domain it continues to load the existing production config.

Create the local browser config from the template:

```sh
cp config.local.example.js config.local.js
supabase status -o env
```

Replace the local anon key placeholder with the `ANON_KEY` from local status. Keep the service-role key
out of browser config. `config.local.js` is git-ignored.

To create a local-only admin account, export the local status variables and supply a new password:

```sh
eval "$(supabase status -o env)"
export PM_LOCAL_ADMIN_EMAIL="local-admin@example.test"
export PM_LOCAL_ADMIN_PASSWORD="use-a-new-local-only-password"
export PM_LOCAL_ADMIN_ROLE="main_admin"
node scripts/create-local-admin.mjs
```

The script creates the user in local Auth and inserts its profile using the local service-role key.
It does not connect to or change production.

## Requirements

- Docker Desktop (Windows/macOS) or Docker Engine (Linux)
- Node.js 22 or newer for the existing JavaScript checks
- Supabase CLI (current stable release)

## Start the local stack

From the repository root, with Docker running and Supabase CLI installed:

```sh
bash scripts/start-local-supabase.sh
```

The script starts the stack, rebuilds only the local database, loads disposable demo data, checks that
the API URL is local/private, and creates the ignored `config.local.js` using only the local anon key.

In a second terminal, serve the website:

```sh
python3 -m http.server 5500
```

Open http://localhost:5500. Stop the services when finished:

```sh
bash scripts/stop-local-supabase.sh
```

The first `supabase start` downloads the local Supabase service images and can take several minutes.
The CLI prints the local API URL, publishable/anon key, service-role key, and Studio URL. On Windows,
run the scripts from WSL or Git Bash with Docker Desktop running.

Local service endpoints:

- API: http://127.0.0.1:54321
- Database: postgresql://postgres:postgres@127.0.0.1:54322/postgres
- Studio: http://127.0.0.1:54323
- Inbucket email inbox: http://127.0.0.1:54324

## Connect the Parts Market browser app safely

The repository's `config.js` is intentionally git-ignored because it contains browser configuration.
Before switching it, make a local backup of your existing `config.js`. Use only the local API URL and local publishable/anon key printed by `supabase status`:

```sh
supabase status
```

Set `window.PM_CONFIG.SUPABASE_URL` to `http://127.0.0.1:54321` and
`window.PM_CONFIG.SUPABASE_ANON_KEY` to the local publishable/anon key.
Never put the local service-role key in `config.js`. Restore your backup when finished.

Serve the repository on a local web server (for example, `npx http-server . -p 5500`)
and open http://localhost:5500. Auth confirmation emails can be inspected in Inbucket.

## Reset and stop

```sh
supabase db reset
supabase stop
```

`supabase db reset` destroys and recreates only the local database, then reapplies committed migrations.
It does not reset or modify the hosted production database.

## Automated checks

GitHub Actions starts a disposable local Supabase stack, applies all migrations and local seed data, then runs:

- pgTAP schema smoke tests and end-to-end checkout RPC tests against the migrated database
- Real local Auth user creation and password sign-in
- Customer profile/order/product RLS isolation and admin access checks
- Anonymous/customer Storage upload denial, admin image upload/delete, and public image read
- Existing checkout contract and Phase 1 static regression checks
- Browser smoke tests for storefront, product detail, order tracking, and admin pages

The workflow runs on relevant pushes to `main`, the local development branches, and pull requests to `main`.
All test users, orders, product edits, uploaded images, and seed fixtures are confined to the disposable local stack.
No hosted Supabase secrets are required. The service-role key is used only inside the CI runner and the local admin
bootstrap script; it is never written to a browser configuration file.
