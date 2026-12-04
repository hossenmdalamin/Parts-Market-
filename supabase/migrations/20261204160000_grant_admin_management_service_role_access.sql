-- Server-side Admin Management Edge Function uses the service_role client.
-- Keep these grants server-only; do not grant write access to authenticated users.
grant select, insert, update, delete on table public.admin_permissions to service_role;
grant select, insert on table public.admin_activity_logs to service_role;
