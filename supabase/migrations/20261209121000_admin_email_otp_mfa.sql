-- Admin email OTP as an alternative second factor.
-- Phone MFA remains visible in the UI but unavailable until an SMS provider is configured.

create table if not exists public.admin_email_mfa_challenges (
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid not null,
  code_hash text,
  expires_at timestamptz,
  attempts integer not null default 0 check (attempts >= 0 and attempts <= 5),
  last_sent_at timestamptz,
  verified_until timestamptz,
  created_at timestamptz not null default now(),
  primary key (user_id, session_id)
);

alter table public.admin_email_mfa_challenges enable row level security;
revoke all on table public.admin_email_mfa_challenges from anon, authenticated, public;
grant all on table public.admin_email_mfa_challenges to service_role;

create or replace function public.issue_admin_email_otp(
  p_user_id uuid,
  p_session_id uuid,
  p_code_hash text
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_last_sent timestamptz;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text || ':' || p_session_id::text, 0));
  select last_sent_at into v_last_sent
  from public.admin_email_mfa_challenges
  where user_id = p_user_id and session_id = p_session_id
  for update;

  if v_last_sent is not null and v_last_sent > now() - interval '60 seconds' then
    return false;
  end if;

  insert into public.admin_email_mfa_challenges
    (user_id, session_id, code_hash, expires_at, attempts, last_sent_at, verified_until)
  values
    (p_user_id, p_session_id, p_code_hash, now() + interval '5 minutes', 0, now(), null)
  on conflict (user_id, session_id) do update set
    code_hash = excluded.code_hash,
    expires_at = excluded.expires_at,
    attempts = 0,
    last_sent_at = excluded.last_sent_at,
    verified_until = null;

  return true;
end;
$$;

create or replace function public.verify_admin_email_otp(
  p_user_id uuid,
  p_session_id uuid,
  p_code_hash text
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hash text;
  v_expiry timestamptz;
  v_attempts integer;
begin
  select code_hash, expires_at, attempts
    into v_hash, v_expiry, v_attempts
  from public.admin_email_mfa_challenges
  where user_id = p_user_id and session_id = p_session_id
  for update;

  if not found or v_hash is null or v_expiry is null or v_expiry <= now() or v_attempts >= 5 then
    return false;
  end if;

  if v_hash <> p_code_hash then
    update public.admin_email_mfa_challenges
      set attempts = least(attempts + 1, 5)
      where user_id = p_user_id and session_id = p_session_id;
    return false;
  end if;

  update public.admin_email_mfa_challenges
    set code_hash = null, attempts = 0, verified_until = now() + interval '15 minutes'
    where user_id = p_user_id and session_id = p_session_id;
  return true;
end;
$$;

revoke all on function public.issue_admin_email_otp(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.verify_admin_email_otp(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.issue_admin_email_otp(uuid, uuid, text) to service_role;
grant execute on function public.verify_admin_email_otp(uuid, uuid, text) to service_role;

create or replace function public.custom_access_token_hook(event jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  claims jsonb := coalesce(event -> 'claims', '{}'::jsonb);
  v_user_id uuid := (event ->> 'user_id')::uuid;
  v_session_id uuid := nullif(claims ->> 'session_id', '')::uuid;
  v_verified_until timestamptz;
begin
  if v_session_id is not null then
    select max(c.verified_until)
      into v_verified_until
    from public.admin_email_mfa_challenges c
    where c.user_id = v_user_id
      and c.session_id = v_session_id
      and c.verified_until > now();
  end if;

  claims := jsonb_set(claims, '{pm_email_mfa}', to_jsonb(v_verified_until is not null and v_verified_until > now()), true);
  claims := jsonb_set(claims, '{pm_email_mfa_until}', to_jsonb(coalesce(extract(epoch from v_verified_until)::bigint, 0)), true);
  return jsonb_set(event, '{claims}', claims, true);
end;
$$;

grant usage on schema public to supabase_auth_admin;
grant execute on function public.custom_access_token_hook(jsonb) to supabase_auth_admin;
revoke execute on function public.custom_access_token_hook(jsonb) from public, anon, authenticated;
grant select on public.admin_email_mfa_challenges to supabase_auth_admin;

create or replace function public.has_admin_permission(permission_key text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select case
    when auth.uid() is null then false
    when coalesce(auth.jwt()->>'aal','aal1') <> 'aal2'
      and (coalesce((auth.jwt()->>'pm_email_mfa')::boolean, false) and coalesce(nullif(auth.jwt()->>'pm_email_mfa_until','')::bigint,0) > extract(epoch from now())::bigint) is not true then false
    when exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'main_admin'
    ) then true
    else exists (
      select 1
      from public.profiles p
      join public.admin_permissions ap on ap.user_id = p.id
      where p.id = auth.uid()
        and p.role = 'admin'
        and ap.is_active = true
        and coalesce((ap.permissions ->> permission_key)::boolean, false) = true
    )
  end;
$function$;

drop policy if exists "main admin reads activity logs with mfa" on public.admin_activity_logs;
create policy "main admin reads activity logs with mfa"
on public.admin_activity_logs for select to authenticated
using (
  public.is_main_admin()
  and (
    (select auth.jwt()->>'aal') = 'aal2'
    or (coalesce(((select auth.jwt())->>'pm_email_mfa')::boolean, false) and coalesce(nullif(((select auth.jwt())->>'pm_email_mfa_until'),'')::bigint,0) > extract(epoch from now())::bigint)
  )
);

drop policy if exists "admin permissions read own" on public.admin_permissions;
create policy "admin permissions read own"
on public.admin_permissions for select to authenticated
using (
  (
    (select auth.jwt()->>'aal') = 'aal2'
    or (coalesce(((select auth.jwt())->>'pm_email_mfa')::boolean, false) and coalesce(nullif(((select auth.jwt())->>'pm_email_mfa_until'),'')::bigint,0) > extract(epoch from now())::bigint)
  )
  and (user_id = (select auth.uid()) or public.is_main_admin())
);

drop policy if exists "main admin inserts shared panel order" on public.admin_panel_settings;
create policy "main admin inserts shared panel order"
on public.admin_panel_settings for insert to authenticated
with check (
  public.is_main_admin()
  and (
    (select auth.jwt()->>'aal') = 'aal2'
    or (coalesce(((select auth.jwt())->>'pm_email_mfa')::boolean, false) and coalesce(nullif(((select auth.jwt())->>'pm_email_mfa_until'),'')::bigint,0) > extract(epoch from now())::bigint)
  )
);

drop policy if exists "main admin updates shared panel order" on public.admin_panel_settings;
create policy "main admin updates shared panel order"
on public.admin_panel_settings for update to authenticated
using (
  public.is_main_admin()
  and (
    (select auth.jwt()->>'aal') = 'aal2'
    or (coalesce(((select auth.jwt())->>'pm_email_mfa')::boolean, false) and coalesce(nullif(((select auth.jwt())->>'pm_email_mfa_until'),'')::bigint,0) > extract(epoch from now())::bigint)
  )
)
with check (
  public.is_main_admin()
  and (
    (select auth.jwt()->>'aal') = 'aal2'
    or (coalesce(((select auth.jwt())->>'pm_email_mfa')::boolean, false) and coalesce(nullif(((select auth.jwt())->>'pm_email_mfa_until'),'')::bigint,0) > extract(epoch from now())::bigint)
  )
);
