-- Remove product references from abandoned-cart snapshots when that product is deleted.
-- Historical order items, analytics, stock movements and admin activity logs are intentionally retained.
create or replace function public.prune_deleted_product_from_abandoned_carts()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.abandoned_carts ac
  set
    items = (
      select coalesce(jsonb_agg(item.value), '[]'::jsonb)
      from jsonb_array_elements(ac.items) as item(value)
      where item.value->>'id' is distinct from old.id::text
    ),
    item_count = (
      select count(*)::integer
      from jsonb_array_elements(ac.items) as item(value)
      where item.value->>'id' is distinct from old.id::text
    ),
    estimated_total = (
      select coalesce(sum(
        case
          when coalesce(item.value->>'price', '') ~ '^[0-9]+([.][0-9]+)?$'
            then (item.value->>'price')::numeric
          else 0
        end
        *
        case
          when coalesce(item.value->>'qty', '') ~ '^[0-9]+$'
            then greatest(1, least(99, (item.value->>'qty')::integer))
          else 1
        end
      ), 0)::numeric(12,2)
      from jsonb_array_elements(ac.items) as item(value)
      where item.value->>'id' is distinct from old.id::text
    )
  where ac.items @> jsonb_build_array(jsonb_build_object('id', old.id::text));

  return old;
end;
$$;

revoke all on function public.prune_deleted_product_from_abandoned_carts() from public, anon, authenticated;

drop trigger if exists prune_deleted_product_from_abandoned_carts on public.products;
create trigger prune_deleted_product_from_abandoned_carts
after delete on public.products
for each row execute function public.prune_deleted_product_from_abandoned_carts();
