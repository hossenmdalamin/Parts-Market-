# Parts Market security hardening

## Current deployment architecture

The live site is a Cloudflare Pages project (parts-market.pages.dev) using the file-based functions/api/Pages Functions routes. The standalone worker.js entry point and its wrangler.jsonc Worker Assets configuration are not proof that the Pages production deployment is running that Worker. Keep Pages Functions and Worker deployment configuration distinct.

## Changes in this hardening update

- Pages Functions middleware applies HSTS, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy, and COOP headers to function responses.
- API function responses are forced to Cache-Control: no-store and Pragma: no-cache.
- Unknown /api/* paths return JSON HTTP 404 instead of falling through to the SPA homepage.
- Facebook and TikTok resolvers no longer return upstream response excerpts, provider error payloads, or exception messages to visitors.
- Facebook URL validation now rejects credentials and non-default ports.
- Static assets receive security headers through the Pages _headers file.
- API rate limiting is enforced by middleware when the Pages environment provides an API_RATE_LIMITER binding. Without that binding, this code intentionally does not pretend that rate limiting is active.
- Checkout RPC hardening validates Bangladesh mobile numbers, limits each phone to one order per minute and five orders per rolling 24 hours, caps each request at 20 line items, and applies an additional 20-per-10-minute IP limit when Supabase exposes Cloudflare `cf-connecting-ip`. Only hashed rate-limit keys are stored.
- Supabase Edge Functions `Steadfast_integration` and `admin-management` allow the canonical `https://parts-market.pages.dev` origin; additional exact origins must be supplied as a comma-separated `PARTS_MARKET_ALLOWED_ORIGINS` Edge Function secret.
- CSP is intentionally sent as `Content-Security-Policy-Report-Only` on Pages and Worker responses first. Review browser console reports and test checkout, Supabase, Turnstile, social embeds, and product images before enforcing it.

## Required Cloudflare Pages configuration

In Cloudflare Dashboard > Workers & Pages > Parts Market > Settings > Functions > Bindings, add a Rate Limiting binding if your Pages project supports it:

- Variable name: API_RATE_LIMITER
- Namespace ID: 1001
- Limit: 30
- Period: 60 seconds

If the Pages dashboard does not offer a Rate Limiting binding for this project, use a Cloudflare WAF rate-limiting rule for /api/* instead. Apply the rule at the Pages hostname/zone where supported. Do not rely on the standalone Worker binding until a Worker deployment and route to the production hostname have been independently confirmed.

Also enable Cloudflare managed WAF rules and DDoS protection, and add a conservative rate-limit/challenge rule for repeated admin login attempts. Monitor false positives before tightening challenges.

## Live Supabase audit findings

The connected Parts Market Supabase project is active and all inspected tables in public and storage have RLS enabled.

The live database has these intentional SECURITY DEFINER RPCs:
- place_order(...): public checkout needs to create orders and update stock under controlled validation.
- track_public_order(...): public order tracking is designed to require both order ID and matching phone number.
- get_coupon_discount(...): public coupon validation returns only the active coupon discount.
- is_admin(), is_admin_user(), is_main_admin(): role checks used by RLS policies.
- record_admin_login(): checks auth.uid() and admin role before inserting login history.

Supabase's security advisor flags exposed SECURITY DEFINER functions. Do not blindly revoke the public checkout/tracking RPC grants or role-check function grants: doing so breaks the storefront or RLS policy evaluation. Keep every function body narrowly scoped, use an empty search_path, and re-review its input validation and output fields when changing it.

## Required Supabase Dashboard configuration

Apply `supabase/migrations/20261209120000_checkout_abuse_protection.sql` to the connected Supabase project before relying on checkout rate limits. Deploy both updated Edge Functions after setting `PARTS_MARKET_ALLOWED_ORIGINS` if the site uses any additional custom domain. Do not add wildcard origins.


The live Supabase Security Advisor currently reports:
- Leaked password protection is disabled. Supabase documents this as a Pro Plan and above feature; if this project remains on Free, do not upgrade only for this setting. Use long unique admin passwords, Main Admin MFA, CAPTCHA and Auth rate limits instead.
- Public/Authenticated execution warnings for SECURITY DEFINER functions listed above.

In Supabase Dashboard > Authentication > Attack Protection / Bot and Abuse Protection:
- Enable CAPTCHA using Cloudflare Turnstile or hCaptcha; keep the secret only in Supabase settings.
- Enable leaked-password protection if the project plan supports it.
- Set appropriate sign-in, sign-up, OTP and password-reset rate limits.
- Disable public sign-ups if customer/admin account creation is not a public feature.
- Enable MFA and enroll every admin account. Test the Main Admin account before enforcing AAL2 on admin data access.

These Auth controls require dashboard configuration and actual admin enrollment; database migrations alone cannot complete them.

## Verification checklist after deployment

- Confirm /api/security-check-not-found returns JSON HTTP 404.
- Confirm resolver errors return JSON with Cache-Control: no-store and do not expose upstream details.
- Confirm security headers on HTML and API responses.
- If API_RATE_LIMITER is bound, send more than 30 requests per minute from one IP and confirm HTTP 429 with Retry-After: 60. If not, verify the Cloudflare WAF rule instead.
- Confirm unauthenticated users cannot read or mutate admin-only tables through Supabase APIs.
- Confirm normal customer accounts cannot access admin data or admin-only RPCs.
- Confirm admin sign-in, product editing, order management, and uploads still work after CAPTCHA/MFA configuration.
- Review Supabase Security Advisor after changes.
