alter table public.store_settings
  add column if not exists whatsapp_phone text not null default '8801954191730'
  check (whatsapp_phone ~ '^8801[3-9][0-9]{8}$');

create or replace function public.enforce_store_settings_permission()
returns trigger language plpgsql security invoker set search_path=''
as $$
declare changed_key text;
begin
  if auth.uid() is null or public.has_admin_permission('settings.manage') then return new; end if;
  for changed_key in select n.key from jsonb_each(to_jsonb(new)) as n(key,value) where n.value is distinct from (to_jsonb(old) -> n.key)
  loop
    if changed_key='store_name' then
      if not public.has_admin_permission('settings.store_profile') then raise exception 'Permission denied: settings.store_profile required.' using errcode='42501'; end if;
    elsif changed_key='whatsapp_phone' then
      if not public.has_admin_permission('settings.contact_phone') then raise exception 'Permission denied: settings.contact_phone required.' using errcode='42501'; end if;
    elsif changed_key='logo_url' then
      if not public.has_admin_permission('settings.branding') then raise exception 'Permission denied: settings.branding required.' using errcode='42501'; end if;
    elsif changed_key in ('facebook_url','youtube_url','tiktok_url') then
      if not public.has_admin_permission('settings.social_links') then raise exception 'Permission denied: settings.social_links required.' using errcode='42501'; end if;
    elsif changed_key in ('ticker_message','ticker_enabled') then
      if not public.has_admin_permission('settings.ticker') then raise exception 'Permission denied: settings.ticker required.' using errcode='42501'; end if;
    elsif changed_key='updated_at' then null;
    else raise exception 'Permission denied: settings.manage required for field %.',changed_key using errcode='42501'; end if;
  end loop;
  return new;
end; $$;

drop policy if exists "store settings permission update" on public.store_settings;
create policy "store settings permission update" on public.store_settings for update to authenticated
using (public.has_admin_permission('settings.manage') or public.has_admin_permission('settings.store_profile') or public.has_admin_permission('settings.contact_phone') or public.has_admin_permission('settings.branding') or public.has_admin_permission('settings.social_links') or public.has_admin_permission('settings.ticker'))
with check (public.has_admin_permission('settings.manage') or public.has_admin_permission('settings.store_profile') or public.has_admin_permission('settings.contact_phone') or public.has_admin_permission('settings.branding') or public.has_admin_permission('settings.social_links') or public.has_admin_permission('settings.ticker'));

update public.admin_permissions
set permissions = permissions || jsonb_build_object(
  'settings.contact_phone', coalesce((permissions ->> 'settings.contact_phone')::boolean, coalesce((permissions ->> 'settings.manage')::boolean,false))
)
where exists (select 1 from public.profiles p where p.id=admin_permissions.user_id and p.role='admin')