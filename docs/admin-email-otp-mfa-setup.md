# Parts Market Admin: Gmail OTP MFA setup

This feature keeps the existing Authenticator App factor and adds Gmail OTP as an alternative second factor. Phone OTP remains visible but disabled until an SMS provider is configured.

## Required server-side settings

In Supabase Dashboard → Edge Functions → Secrets, add:

- `RESEND_API_KEY`: API key from your Resend account.
- `EMAIL_FROM`: sender identity on a domain verified in Resend, e.g. `Parts Market <security@your-verified-domain.com>`.
- `EMAIL_OTP_PEPPER`: a random secret of at least 32 characters. Generate it privately and never commit or paste it into chat.

Do not place any of these values in `config.js`, browser JavaScript, or GitHub source.

## Database and Auth Hook

1. Apply `supabase/migrations/20261209120000_admin_email_otp_mfa.sql` to the Parts Market Supabase project.
2. In Supabase Dashboard → Authentication → Hooks, enable the **Custom Access Token Hook** and select `public.custom_access_token_hook`.
3. The hook adds the signed `pm_email_mfa` claim only after the server verifies an OTP for the current Supabase session. The claim is tied to the current Supabase session and the database checks its 15-minute expiry on every protected request.
4. Deploy `supabase/functions/admin-email-mfa/index.ts` as the `admin-email-mfa` Edge Function with JWT verification enabled.

The Edge Function uses the server-side Supabase secret and Resend. It never returns the OTP to the browser. Codes expire after 5 minutes, are limited to one send per 60 seconds per session, and allow at most five verification attempts.

## Phone OTP

The Phone OTP option is intentionally disabled in the login UI until an SMS provider is configured in Supabase. No SMS is sent and no SMS provider cost is incurred while it remains disabled.
