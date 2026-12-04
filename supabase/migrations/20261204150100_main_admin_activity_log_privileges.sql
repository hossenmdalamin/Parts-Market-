-- Activity Log must be SELECT-only for authenticated clients.
-- RLS restricts those SELECTs to Main Admin + an AAL2 MFA session.
revoke all on table public.admin_activity_logs from public, anon, authenticated;
grant select on table public.admin_activity_logs to authenticated;
