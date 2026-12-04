-- Restrict the Admin Activity Log exclusively to Main Admin accounts.
-- The AAL2 condition ensures an authenticated MFA session is required.
drop policy if exists "activity log permission read" on public.admin_activity_logs;
drop policy if exists "Main admin reads activity logs" on public.admin_activity_logs;
drop policy if exists "main admin reads activity logs with mfa" on public.admin_activity_logs;
create policy "main admin reads activity logs with mfa"
on public.admin_activity_logs
for select
to authenticated
using (
  public.is_main_admin()
  and (select auth.jwt()->>'aal') = 'aal2'
);
revoke all on table public.admin_activity_logs from public, anon;
grant select on table public.admin_activity_logs to authenticated;
revoke insert, update, delete on table public.admin_activity_logs from anon, authenticated;

-- Keep an audit trail of admin-made Product and Order changes while excluding
-- customer contact/payment details from the stored order snapshots.
create or replace function public.log_admin_row_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  who_email text;
  old_json jsonb;
  new_json jsonb;
  entity_key text;
  private_order_fields text[] := array[
    'customer_name','name','phone','email','customer_email','address',
    'delivery_address','payment_last3','payment_reference','transaction_id',
    'payment_method','note','customer_note','recovery_phone'
  ];
begin
  if auth.uid() is null or not public.is_admin() then
    return coalesce(new, old);
  end if;

  select u.email into who_email
  from auth.users as u
  where u.id = auth.uid();

  if tg_op <> 'INSERT' then
    old_json := to_jsonb(old);
    if tg_table_name = 'orders' then
      old_json := old_json - private_order_fields;
    end if;
  end if;

  if tg_op <> 'DELETE' then
    new_json := to_jsonb(new);
    if tg_table_name = 'orders' then
      new_json := new_json - private_order_fields;
    end if;
  end if;

  entity_key := coalesce(new_json->>'id', old_json->>'id');

  if tg_op = 'UPDATE' and old_json = new_json then
    return new;
  end if;

  insert into public.admin_activity_logs (
    actor_id, actor_email, action, entity_type, entity_id,
    before_data, after_data
  ) values (
    auth.uid(), who_email, lower(tg_op), tg_table_name, entity_key,
    old_json, new_json
  );

  return coalesce(new, old);
end;
$$;

revoke all on function public.log_admin_row_activity() from public, anon, authenticated;
