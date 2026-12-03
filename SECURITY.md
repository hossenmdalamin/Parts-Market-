# Parts Market security hardening

## Included in this branch

- Cloudflare Worker security headers on static and API responses.
- Edge rate limiting for Worker-routed API endpoints: 30 requests per IP per 60 seconds.
- API errors do not expose stack traces or upstream exception details.
- API responses default to no-store; video resolver endpoints accept GET only.
- Existing Supabase RLS/admin-role checks remain the authorization boundary for admin data.

## Required Cloudflare dashboard configuration

The Worker rate limiter protects requests routed through this Worker. It does **not** rate-limit Supabase Auth requests made directly from the browser.

1. Enable Cloudflare managed WAF rules and DDoS protection for the deployed site.
2. Add a rate-limit rule for the admin login page route. Start with a conservative threshold suitable for legitimate staff traffic; challenge or temporarily block clients exceeding it.
3. If the Supabase project hostname is not proxied through a Cloudflare zone you control, do not expect Cloudflare WAF to protect its Auth API. Configure Supabase Auth rate limits and CAPTCHA instead.
4. Enable the available bot protection tier and monitor false positives before tightening challenges.
5. Do not proxy the Supabase project hostname through Cloudflare unless a supported Supabase custom-domain/proxy configuration has been explicitly configured and tested.

## Required Supabase dashboard configuration

In Supabase Dashboard > Authentication > Settings / Attack Protection (labels may vary):

- Enable CAPTCHA protection for sign-in and sign-up using a supported provider. Keep the CAPTCHA secret in Supabase settings, never frontend code.
- Set a strong password policy and enable leaked-password protection if available on the project plan.
- Configure Auth sign-in/sign-up rate limits to suit real store traffic; account for shared mobile networks.
- Disable public sign-ups if customer/admin account creation is not a public feature. Create admin accounts only through a trusted owner-controlled process.
- Enable MFA for every admin account. Enroll and test the Main Admin first; enforce AAL2 for admin database operations only after all admin accounts have verified MFA factors.
- Review Auth logs and rotate credentials if suspicious activity is detected.

## Deployment notes

- Worker rate limiting is not a substitute for Supabase Auth rate limits, CAPTCHA, MFA, or database RLS.
- The rate-limit binding is configured in wrangler.jsonc. Deploy through the repository's normal Cloudflare Pages/Workers workflow.
- Verify the binding exists in the deployed Worker before relying on rate limiting. Local development without the binding intentionally remains usable.
- Security headers include HSTS. Serve the site exclusively over HTTPS before production deployment.
- Never place Supabase service-role keys in config.js or browser JavaScript. The publishable/anon key is expected to be public; RLS must protect every table and RPC.

## Verification checklist

- Confirm unauthenticated users cannot read or mutate admin-only tables through Supabase APIs.
- Confirm a normal customer account cannot access admin data or execute admin RPCs.
- Confirm admin sign-in/out, session refresh, product editing, order management, and uploads still work.
- Send more than 30 requests per minute to a Worker-routed API endpoint from one IP and confirm HTTP 429 with Retry-After.
- Confirm security headers on HTML and API responses.
- Confirm CAPTCHA and MFA challenges work before enabling strict production enforcement.
