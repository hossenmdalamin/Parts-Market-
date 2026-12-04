-- Ensure granular editors can read the rows they are explicitly allowed to modify.
drop policy if exists "admin permission read products" on public.products;
create policy "admin permission read products" on public.products for select to authenticated
using (
  active=true
  or public.has_admin_permission('products.view')
  or public.has_admin_permission('products.edit')
  or public.has_admin_permission('products.delete')
  or public.has_admin_permission('stock.manage')
  or public.has_admin_permission('products.name_edit')
  or public.has_admin_permission('products.price_edit')
  or public.has_admin_permission('products.description_edit')
  or public.has_admin_permission('products.image_edit')
);

drop policy if exists "admin permission read orders" on public.orders;
create policy "admin permission read orders" on public.orders for select to authenticated
using (
  public.has_admin_permission('orders.view')
  or public.has_admin_permission('orders.update')
  or public.has_admin_permission('orders.status_update')
  or public.has_admin_permission('orders.steadfast_book')
  or public.has_admin_permission('orders.steadfast_track')
  or public.has_admin_permission('orders.delete')
  or public.has_admin_permission('reports.view')
  or public.has_admin_permission('customers.view')
);