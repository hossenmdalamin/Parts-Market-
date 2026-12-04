-- Granular Main Admin permissions for product fields, order actions and storefront settings.
-- Broad legacy permissions remain supported for backwards compatibility.

create or replace function public.enforce_product_update_permission()
returns trigger
language plpgsql
security invoker
set search_path=''
as $$
declare
  changed_key text;
begin
  if auth.uid() is null or public.has_admin_permission('products.edit') then
    return new;
  end if;

  for changed_key in
    select n.key
    from jsonb_each(to_jsonb(new)) as n(key, value)
    where n.value is distinct from (to_jsonb(old) -> n.key)
  loop
    if changed_key = 'stock' then
      if not public.has_admin_permission('stock.manage') then
        raise exception 'Permission denied: stock.manage required.' using errcode='42501';
      end if;
    elsif changed_key = 'name' then
      if not public.has_admin_permission('products.name_edit') then
        raise exception 'Permission denied: products.name_edit required.' using errcode='42501';
      end if;
    elsif changed_key = 'price' then
      if not public.has_admin_permission('products.price_edit') then
        raise exception 'Permission denied: products.price_edit required.' using errcode='42501';
      end if;
    elsif changed_key in ('description','category','compatibility','seo_title','seo_description') then
      if not public.has_admin_permission('products.description_edit') then
        raise exception 'Permission denied: products.description_edit required.' using errcode='42501';
      end if;
    elsif changed_key in ('image_url','images','image_alt','youtube_video_url','facebook_video_url','tiktok_video_url') then
      if not public.has_admin_permission('products.image_edit') then
        raise exception 'Permission denied: products.image_edit required.' using errcode='42501';
      end if;
    elsif changed_key = 'variants' then
      raise exception 'Permission denied: full product edit permission required for variants.' using errcode='42501';
    else
      raise exception 'Permission denied: products.edit required for field %.', changed_key using errcode='42501';
    end if;
  end loop;
  return new;
end;
$$;

drop trigger if exists enforce_product_update_permission on public.products;
create trigger enforce_product_update_permission
before update on public.products
for each row execute function public.enforce_product_update_permission();

drop policy if exists "admin permission edit products" on public.products;
create policy "admin permission edit products" on public.products for update to authenticated
using (
  public.has_admin_permission('products.edit')
  or public.has_admin_permission('stock.manage')
  or public.has_admin_permission('products.name_edit')
  or public.has_admin_permission('products.price_edit')
  or public.has_admin_permission('products.description_edit')
  or public.has_admin_permission('products.image_edit')
)
with check (
  public.has_admin_permission('products.edit')
  or public.has_admin_permission('stock.manage')
  or public.has_admin_permission('products.name_edit')
  or public.has_admin_permission('products.price_edit')
  or public.has_admin_permission('products.description_edit')
  or public.has_admin_permission('products.image_edit')
);

create or replace function public.enforce_order_update_permission()
returns trigger
language plpgsql
security invoker
set search_path=''
as $$
declare
  changed_key text;
begin
  if auth.uid() is null or public.has_admin_permission('orders.update') then
    return new;
  end if;
  for changed_key in
    select n.key
    from jsonb_each(to_jsonb(new)) as n(key, value)
    where n.value is distinct from (to_jsonb(old) -> n.key)
  loop
    if changed_key = 'status' then
      if not public.has_admin_permission('orders.status_update') then
        raise exception 'Permission denied: orders.status_update required.' using errcode='42501';
      end if;
    elsif changed_key in ('consignment_id','courier_name','tracking_code') then
      if not public.has_admin_permission('orders.steadfast_book') then
        raise exception 'Permission denied: orders.steadfast_book required.' using errcode='42501';
      end if;
    elsif changed_key = 'courier_status' then
      if not (public.has_admin_permission('orders.steadfast_track') or public.has_admin_permission('orders.steadfast_book')) then
        raise exception 'Permission denied: orders.steadfast_track required.' using errcode='42501';
      end if;
    else
      raise exception 'Permission denied: orders.update required for field %.', changed_key using errcode='42501';
    end if;
  end loop;
  return new;
end;
$$;

drop trigger if exists enforce_order_update_permission on public.orders;
create trigger enforce_order_update_permission
before update on public.orders
for each row execute function public.enforce_order_update_permission();

drop policy if exists "admin permission update orders" on public.orders;
create policy "admin permission update orders" on public.orders for update to authenticated
using (
  public.has_admin_permission('orders.update')
  or public.has_admin_permission('orders.status_update')
  or public.has_admin_permission('orders.steadfast_book')
  or public.has_admin_permission('orders.steadfast_track')
)
with check (
  public.has_admin_permission('orders.update')
  or public.has_admin_permission('orders.status_update')
  or public.has_admin_permission('orders.steadfast_book')
  or public.has_admin_permission('orders.steadfast_track')
);

create or replace function public.enforce_store_settings_permission()
returns trigger
language plpgsql
security invoker
set search_path=''
as $$
declare
  changed_key text;
begin
  if auth.uid() is null or public.has_admin_permission('settings.manage') then
    return new;
  end if;
  for changed_key in
    select n.key
    from jsonb_each(to_jsonb(new)) as n(key, value)
    where n.value is distinct from (to_jsonb(old) -> n.key)
  loop
    if changed_key = 'store_name' then
      if not public.has_admin_permission('settings.store_profile') then
        raise exception 'Permission denied: settings.store_profile required.' using errcode='42501';
      end if;
    elsif changed_key = 'logo_url' then
      if not public.has_admin_permission('settings.branding') then
        raise exception 'Permission denied: settings.branding required.' using errcode='42501';
      end if;
    elsif changed_key in ('facebook_url','youtube_url','tiktok_url') then
      if not public.has_admin_permission('settings.social_links') then
        raise exception 'Permission denied: settings.social_links required.' using errcode='42501';
      end if;
    elsif changed_key in ('ticker_message','ticker_enabled') then
      if not public.has_admin_permission('settings.ticker') then
        raise exception 'Permission denied: settings.ticker required.' using errcode='42501';
      end if;
    elsif changed_key in ('updated_at','updated_by') then
      null;
    else
      raise exception 'Permission denied: settings.manage required for field %.', changed_key using errcode='42501';
    end if;
  end loop;
  return new;
end;
$$;

drop trigger if exists enforce_store_settings_permission on public.store_settings;
create trigger enforce_store_settings_permission
before update on public.store_settings
for each row execute function public.enforce_store_settings_permission();

drop policy if exists "store settings permission manage" on public.store_settings;
create policy "store settings permission read" on public.store_settings for select to authenticated
using (public.has_admin_permission('settings.manage')
  or public.has_admin_permission('settings.store_profile')
  or public.has_admin_permission('settings.branding')
  or public.has_admin_permission('settings.social_links')
  or public.has_admin_permission('settings.ticker'));
create policy "store settings permission update" on public.store_settings for update to authenticated
using (public.has_admin_permission('settings.manage')
  or public.has_admin_permission('settings.store_profile')
  or public.has_admin_permission('settings.branding')
  or public.has_admin_permission('settings.social_links')
  or public.has_admin_permission('settings.ticker'))
with check (public.has_admin_permission('settings.manage')
  or public.has_admin_permission('settings.store_profile')
  or public.has_admin_permission('settings.branding')
  or public.has_admin_permission('settings.social_links')
  or public.has_admin_permission('settings.ticker'));
create policy "store settings permission insert" on public.store_settings for insert to authenticated
with check (public.has_admin_permission('settings.manage'));
create policy "store settings permission delete" on public.store_settings for delete to authenticated
using (public.has_admin_permission('settings.manage'));

-- Newly granular image permissions can manage product media without granting full product edit.
drop policy if exists "rbac upload product images" on storage.objects;
create policy "rbac upload product images" on storage.objects for insert to authenticated
with check (bucket_id='product-images' and (
  public.has_admin_permission('products.create') or
  public.has_admin_permission('products.edit') or
  public.has_admin_permission('products.image_edit') or
  public.has_admin_permission('settings.manage') or
  public.has_admin_permission('settings.branding')
));
drop policy if exists "rbac update product images" on storage.objects;
create policy "rbac update product images" on storage.objects for update to authenticated
using (bucket_id='product-images' and (
  public.has_admin_permission('products.edit') or
  public.has_admin_permission('products.image_edit') or
  public.has_admin_permission('settings.manage') or
  public.has_admin_permission('settings.branding')
))
with check (bucket_id='product-images' and (
  public.has_admin_permission('products.edit') or
  public.has_admin_permission('products.image_edit') or
  public.has_admin_permission('settings.manage') or
  public.has_admin_permission('settings.branding')
));
drop policy if exists "rbac delete product images" on storage.objects;
create policy "rbac delete product images" on storage.objects for delete to authenticated
using (bucket_id='product-images' and (
  public.has_admin_permission('products.edit') or
  public.has_admin_permission('products.image_edit') or
  public.has_admin_permission('products.delete') or
  public.has_admin_permission('settings.manage') or
  public.has_admin_permission('settings.branding')
));
