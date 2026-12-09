# Parts Market Admin: Gmail OTP MFA setup

This feature keeps the existing Authenticator App factor and adds Gmail OTP as an alternative second factor. Phone OTP remains visible but disabled until an SMS provider is configured.

## Required server-side settings

In Supabase Dashboard → Edge Functions → Secrets, add:

- `GMAIL_SMTP_USER`: the full Gmail address that will send admin OTP messages.
- `GMAIL_SMTP_APP_PASSWORD`: a Google App Password generated for that same Gmail account. Do not use the normal Google Account password.
- `EMAIL_OTP_PEPPER`: the existing random secret of at least 32 characters. Keep the current value; do not rotate it during this mail-provider change.

The function sends through `smtp.gmail.com` on port `465` using implicit TLS. The sender address is taken from `GMAIL_SMTP_USER`, so no custom domain or separate `EMAIL_FROM` value is required.

### Create a Gmail App Password

1. Turn on 2-Step Verification for the Google account used as `GMAIL_SMTP_USER`.
2. Open [Google Account App Passwords](https://myaccount.google.com/apppasswords).
3. Create an App Password and copy the generated 16-character value into the Supabase secret `GMAIL_SMTP_APP_PASSWORD`.
4. If Google does not show the App Password option, the account's security or administrator policy may not allow App Passwords.

Google may display the App Password with spaces; the Edge Function removes whitespace before SMTP authentication.

Do not put the Gmail password or App Password in `config.js`, browser JavaScript, GitHub source, or chat. Do not commit secrets to the repository.

The previous Resend settings (`RESEND_API_KEY` and `EMAIL_FROM`) are no longer used by this function and can be removed from Supabase Secrets after the Gmail SMTP deployment has been verified.

## Database and Auth Hook

1. The migration is `supabase/migrations/20261209121000_admin_email_otp_mfa.sql`.
2. In Supabase Dashboard → Authentication → Hooks, enable the **Custom Access Token Hook** and select `public.custom_access_token_hook`.
3. The hook adds the signed `pm_email_mfa` claim only after the server verifies an OTP for the current Supabase session. The claim is tied to the current Supabase session and the database checks its 15-minute expiry on every protected request.
4. Deploy `supabase/functions/admin-email-mfa/index.ts` as the `admin-email-mfa` Edge Function with JWT verification enabled.

The Edge Function sends OTP mail through Gmail SMTP. It never returns the OTP to the browser. Codes expire after 5 minutes, are limited to one send per 60 seconds per session, and allow at most five verification attempts.

## Phone OTP

The Phone OTP option is intentionally disabled in the login UI until an SMS provider is configured in Supabase. No SMS is sent and no SMS provider cost is incurred while it remains disabled.
