# Parts Market — Zero-cost checkout test environment

This branch is an isolated, no-production-write workspace for checkout regression work.
It does **not** create a Supabase hosted Development Branch and does not copy production
customer, order, or inventory data.

## Automated checks

GitHub Actions runs:

- JavaScript syntax validation for `app.js`
- Browser-to-Supabase RPC argument contract checks
- Checkout SQL safety/business-rule checks (database price, row locks, stock guard,
  delivery fee validation, transaction digits, coupon usage, order and item writes)
- Existing Phase 1 storage/security regression checks

Run locally with Node.js 22:

```sh
node --check app.js
node tests/checkout-contract-check.cjs
node tests/phase-1-static-check.cjs
```

## Important test boundary

These are source/contract regression tests, **not** a live successful checkout test.
A live checkout requires an isolated database with the matching schema and migrations.
The repository currently has standalone SQL scripts rather than a complete
`supabase/migrations` history and `supabase/config.toml`, so a reproducible local
Supabase database cannot yet be reset safely from this repository alone.

Never point a test checkout at the production Supabase URL. Do not submit a real order
or decrement live stock as a test.
