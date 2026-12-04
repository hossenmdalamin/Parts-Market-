-- Preserve the existing capabilities of already-approved admins during RBAC expansion.
-- New permissions inherit the prior broad permission only when no explicit granular value exists.
update public.admin_permissions
set permissions = permissions || jsonb_build_object(
  'products.name_edit', coalesce((permissions ->> 'products.name_edit')::boolean, coalesce((permissions ->> 'products.edit')::boolean,false)),
  'products.price_edit', coalesce((permissions ->> 'products.price_edit')::boolean, coalesce((permissions ->> 'products.edit')::boolean,false)),
  'products.image_edit', coalesce((permissions ->> 'products.image_edit')::boolean, coalesce((permissions ->> 'products.edit')::boolean,false)),
  'products.description_edit', coalesce((permissions ->> 'products.description_edit')::boolean, coalesce((permissions ->> 'products.edit')::boolean,false)),
  'orders.status_update', coalesce((permissions ->> 'orders.status_update')::boolean, coalesce((permissions ->> 'orders.update')::boolean,false)),
  'orders.steadfast_book', coalesce((permissions ->> 'orders.steadfast_book')::boolean, coalesce((permissions ->> 'orders.update')::boolean,false)),
  'orders.steadfast_track', coalesce((permissions ->> 'orders.steadfast_track')::boolean, coalesce((permissions ->> 'orders.update')::boolean,false)),
  'settings.store_profile', coalesce((permissions ->> 'settings.store_profile')::boolean, coalesce((permissions ->> 'settings.manage')::boolean,false)),
  'settings.branding', coalesce((permissions ->> 'settings.branding')::boolean, coalesce((permissions ->> 'settings.manage')::boolean,false)),
  'settings.social_links', coalesce((permissions ->> 'settings.social_links')::boolean, coalesce((permissions ->> 'settings.manage')::boolean,false)),
  'settings.ticker', coalesce((permissions ->> 'settings.ticker')::boolean, coalesce((permissions ->> 'settings.manage')::boolean,false))
)
where exists (select 1 from public.profiles p where p.id=admin_permissions.user_id and p.role='admin')