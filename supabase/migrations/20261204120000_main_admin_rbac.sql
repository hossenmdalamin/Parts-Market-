-- Parts Market: Main Admin controlled, extensible admin RBAC.
create table if not exists public.admin_permissions (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  permissions jsonb not null default '{}'::jsonb check (jsonb_typeof(permissions)='object'),
  is_active boolean not null default true,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
alter table public.admin_permissions enable row level security;
revoke all on table public.admin_permissions from public, anon;
grant select on table public.admin_permissions to authenticated;

create or replace function public.has_admin_permission(permission_key text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when auth.uid() is null then false
    when coalesce(auth.jwt()->>'aal','aal1') <> 'aal2' then false
    when exists (select 1 from public.profiles p where p.id=auth.uid() and p.role='main_admin') then true
    else exists (
      select 1
      from public.profiles p
      join public.admin_permissions ap on ap.user_id=p.id
      where p.id=auth.uid()
        and p.role='admin'
        and ap.is_active=true
        and coalesce((ap.permissions ->> permission_key)::boolean,false)=true
    )
  end;
$$;
revoke all on function public.has_admin_permission(text) from public, anon;
grant execute on function public.has_admin_permission(text) to authenticated;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path=''
as $$ select public.has_admin_permission('dashboard.view'); $$;
create or replace function public.is_admin_user()
returns boolean language sql stable security definer set search_path=''
as $$ select public.has_admin_permission('dashboard.view'); $$;
revoke all on function public.is_admin() from public, anon;
revoke all on function public.is_admin_user() from public, anon;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_admin_user() to authenticated;
revoke all on function public.is_main_admin() from public, anon;
grant execute on function public.is_main_admin() to authenticated;

-- Existing administrators retain their current capabilities on rollout.
insert into public.admin_permissions(user_id,permissions,is_active)
select p.id,
  '{"dashboard.view":true,"products.view":true,"products.create":true,"products.edit":true,"products.delete":true,"categories.manage":true,"orders.view":true,"orders.update":true,"orders.delete":true,"customers.view":true,"coupons.manage":true,"stock.view":true,"stock.manage":true,"reports.view":true,"reports.export":true,"settings.manage":true,"activity_logs.view":true,"growth.view":true,"bike_models.manage":true,"marketing.recovery":true}'::jsonb,
  true
from public.profiles p
where p.role='admin'
on conflict(user_id) do nothing;

drop policy if exists "admin permissions read own" on public.admin_permissions;
create policy "admin permissions read own" on public.admin_permissions
for select to authenticated using ((select auth.jwt()->>'aal')='aal2' and (user_id=(select auth.uid()) or public.is_main_admin()));

-- Product access is split into read/create/edit/delete and stock operations.
drop policy if exists "admins delete products" on public.products;
drop policy if exists "admins insert products" on public.products;
drop policy if exists "admins update products" on public.products;
drop policy if exists "authenticated can read active products" on public.products;
create policy "admin permission read products" on public.products for select to authenticated
using (active=true or public.has_admin_permission('products.view') or public.has_admin_permission('products.edit') or public.has_admin_permission('products.delete') or public.has_admin_permission('stock.manage'));
create policy "admin permission create products" on public.products for insert to authenticated
with check (public.has_admin_permission('products.create'));
create policy "admin permission edit products" on public.products for update to authenticated
using (public.has_admin_permission('products.edit') or public.has_admin_permission('stock.manage'))
with check (public.has_admin_permission('products.edit') or public.has_admin_permission('stock.manage'));
create policy "admin permission delete products" on public.products for delete to authenticated
using (public.has_admin_permission('products.delete'));


-- A stock-only operator cannot change price, title, images, or other product fields.
create or replace function public.enforce_product_update_permission()
returns trigger
language plpgsql
security invoker
set search_path=''
as $rbac$
begin
  if auth.uid() is null then
    return new;
  end if;
  if public.has_admin_permission('products.edit') then
    return new;
  end if;
  if public.has_admin_permission('stock.manage')
     and (to_jsonb(new) - 'stock') is not distinct from (to_jsonb(old) - 'stock') then
    return new;
  end if;
  raise exception 'Permission denied: product edit permission required.'
    using errcode='42501';
end;
$rbac$;
drop trigger if exists enforce_product_update_permission on public.products;
create trigger enforce_product_update_permission
before update on public.products
for each row execute function public.enforce_product_update_permission();

-- Categories and bike catalog.
drop policy if exists "admins delete categories" on public.categories;
drop policy if exists "admins insert categories" on public.categories;
drop policy if exists "admins update categories" on public.categories;
create policy "category permission manage" on public.categories for all to authenticated
using (public.has_admin_permission('categories.manage'))
with check (public.has_admin_permission('categories.manage'));

drop policy if exists "Admins delete bike models" on public.bike_models;
drop policy if exists "Admins insert bike models" on public.bike_models;
drop policy if exists "Admins update bike models" on public.bike_models;
create policy "bike model permission manage" on public.bike_models for all to authenticated
using (public.has_admin_permission('bike_models.manage'))
with check (public.has_admin_permission('bike_models.manage'));

drop policy if exists "Admins delete bike brands" on public.bike_brands;
drop policy if exists "Admins insert bike brands" on public.bike_brands;
drop policy if exists "Admins update bike brands" on public.bike_brands;
create policy "bike brand permission manage" on public.bike_brands for all to authenticated
using (public.has_admin_permission('bike_models.manage'))
with check (public.has_admin_permission('bike_models.manage'));

-- Orders and order items.
drop policy if exists "admins read all orders" on public.orders;
drop policy if exists "admins update orders" on public.orders;
drop policy if exists "admins delete orders" on public.orders;
create policy "admin permission read orders" on public.orders for select to authenticated
using (public.has_admin_permission('orders.view') or public.has_admin_permission('orders.update') or public.has_admin_permission('orders.delete') or public.has_admin_permission('reports.view') or public.has_admin_permission('customers.view'));
create policy "admin permission update orders" on public.orders for update to authenticated
using (public.has_admin_permission('orders.update'))
with check (public.has_admin_permission('orders.update'));
create policy "admin permission delete orders" on public.orders for delete to authenticated
using (public.has_admin_permission('orders.delete'));

drop policy if exists "admins read order items" on public.order_items;
create policy "admin permission read order items" on public.order_items for select to authenticated
using (public.has_admin_permission('orders.view') or public.has_admin_permission('reports.view'));

-- Coupons.
drop policy if exists "Admin users manage coupons" on public.coupons;
create policy "coupon permission manage" on public.coupons for all to authenticated
using (public.has_admin_permission('coupons.manage'))
with check (public.has_admin_permission('coupons.manage'));

-- Store settings.
drop policy if exists "admins delete store settings" on public.store_settings;
drop policy if exists "admins insert store settings" on public.store_settings;
drop policy if exists "admins update store settings" on public.store_settings;
create policy "store settings permission manage" on public.store_settings for all to authenticated
using (public.has_admin_permission('settings.manage'))
with check (public.has_admin_permission('settings.manage'));

-- Growth, stock, compatibility and recovery.
drop policy if exists "Admins read product analytics" on public.product_analytics;
create policy "analytics permission read" on public.product_analytics for select to authenticated
using (public.has_admin_permission('growth.view') or public.has_admin_permission('reports.view'));

drop policy if exists "Admins manage product bike compatibility" on public.product_bike_compatibility;
create policy "compatibility permission manage" on public.product_bike_compatibility for all to authenticated
using (public.has_admin_permission('products.edit') or public.has_admin_permission('bike_models.manage'))
with check (public.has_admin_permission('products.edit') or public.has_admin_permission('bike_models.manage'));

drop policy if exists "Admins read stock movement history" on public.product_stock_movements;
create policy "stock movement permission read" on public.product_stock_movements for select to authenticated
using (public.has_admin_permission('stock.view') or public.has_admin_permission('stock.manage'));

drop policy if exists "Admins read stock notification requests" on public.stock_notifications;
drop policy if exists "Admins update stock notification requests" on public.stock_notifications;
create policy "stock notifications permission read" on public.stock_notifications for select to authenticated
using (public.has_admin_permission('stock.view') or public.has_admin_permission('stock.manage'));
create policy "stock notifications permission update" on public.stock_notifications for update to authenticated
using (public.has_admin_permission('stock.manage'))
with check (public.has_admin_permission('stock.manage'));

drop policy if exists "Admins read abandoned carts" on public.abandoned_carts;
drop policy if exists "Admins update abandoned carts" on public.abandoned_carts;
create policy "recovery permission read" on public.abandoned_carts for select to authenticated
using (public.has_admin_permission('marketing.recovery'));
create policy "recovery permission update" on public.abandoned_carts for update to authenticated
using (public.has_admin_permission('marketing.recovery'))
with check (public.has_admin_permission('marketing.recovery'));

drop policy if exists "Main admin reads activity logs" on public.admin_activity_logs;
create policy "activity log permission read" on public.admin_activity_logs for select to authenticated
using (public.has_admin_permission('activity_logs.view'));

-- Login history remains Main Admin only and requires an AAL2 session.
drop policy if exists "main admin can read login history" on public.admin_login_history;
create policy "main admin reads login history with MFA" on public.admin_login_history for select to authenticated
using (public.has_admin_permission('login_history.view'));

-- Storage permissions follow the same granular RBAC rules.
drop policy if exists "admins delete product images" on storage.objects;
drop policy if exists "admins update product images" on storage.objects;
drop policy if exists "admins upload product images" on storage.objects;
create policy "rbac upload product images" on storage.objects for insert to authenticated
with check (bucket_id='product-images' and (
  public.has_admin_permission('products.create') or
  public.has_admin_permission('products.edit') or
  public.has_admin_permission('settings.manage')
));
create policy "rbac update product images" on storage.objects for update to authenticated
using (bucket_id='product-images' and (
  public.has_admin_permission('products.edit') or
  public.has_admin_permission('settings.manage')
))
with check (bucket_id='product-images' and (
  public.has_admin_permission('products.edit') or
  public.has_admin_permission('settings.manage')
));
create policy "rbac delete product images" on storage.objects for delete to authenticated
using (bucket_id='product-images' and (
  public.has_admin_permission('products.edit') or
  public.has_admin_permission('products.delete') or
  public.has_admin_permission('settings.manage')
));
