-- Reproducible migration for Parts Market Growth Upgrade.
-- The live database migration has been applied; this file records the same additive schema.
alter table public.products add column if not exists seo_title text, add column if not exists seo_description text, add column if not exists image_alt text;
create table if not exists public.product_bike_compatibility(product_id uuid not null references public.products(id) on delete cascade,bike_model_id bigint not null references public.bike_models(id) on delete cascade,created_at timestamptz not null default now(),primary key(product_id,bike_model_id));
alter table public.product_bike_compatibility enable row level security;
drop policy if exists "Public can read product bike compatibility" on public.product_bike_compatibility;
create policy "Public can read product bike compatibility" on public.product_bike_compatibility for select to anon,authenticated using(true);
drop policy if exists "Admins manage product bike compatibility" on public.product_bike_compatibility;
create policy "Admins manage product bike compatibility" on public.product_bike_compatibility for all to authenticated using(public.is_admin()) with check(public.is_admin());
grant select on public.product_bike_compatibility to anon,authenticated; grant insert,update,delete on public.product_bike_compatibility to authenticated;
create or replace function public.sync_product_bike_compatibility() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='DELETE' then delete from public.product_bike_compatibility where product_id=old.id; return old; end if;
 delete from public.product_bike_compatibility where product_id=new.id;
 if coalesce(trim(new.compatibility),'')<>'' then
  insert into public.product_bike_compatibility(product_id,bike_model_id)
  select new.id,bm.id from public.bike_models bm join unnest(regexp_split_to_array(new.compatibility,'[,/|;]+')) token on lower(trim(token))=lower(trim(bm.name)) on conflict do nothing;
 end if; return new;
end $$;
drop trigger if exists products_sync_bike_compatibility on public.products;
create trigger products_sync_bike_compatibility after insert or update of compatibility or delete on public.products for each row execute function public.sync_product_bike_compatibility();
revoke all on function public.sync_product_bike_compatibility() from public,anon,authenticated;
insert into public.product_bike_compatibility(product_id,bike_model_id) select p.id,bm.id from public.products p join unnest(regexp_split_to_array(coalesce(p.compatibility,''),'[,/|;]+')) token on true join public.bike_models bm on lower(trim(token))=lower(trim(bm.name)) on conflict do nothing;
create table if not exists public.product_stock_movements(id bigint generated always as identity primary key,product_id uuid references public.products(id) on delete set null,product_name text not null,old_stock integer not null,new_stock integer not null,delta integer not null,changed_by uuid references auth.users(id) on delete set null,source text not null default 'admin_or_order',created_at timestamptz not null default now());
create index if not exists product_stock_movements_created_idx on public.product_stock_movements(created_at desc);
create index if not exists product_stock_movements_product_idx on public.product_stock_movements(product_id,created_at desc);
alter table public.product_stock_movements enable row level security;
drop policy if exists "Admins read stock movement history" on public.product_stock_movements;
create policy "Admins read stock movement history" on public.product_stock_movements for select to authenticated using(public.is_admin());
grant select on public.product_stock_movements to authenticated; revoke insert,update,delete on public.product_stock_movements from anon,authenticated;
create or replace function public.log_product_stock_movement() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='UPDATE' and new.stock is distinct from old.stock then
  insert into public.product_stock_movements(product_id,product_name,old_stock,new_stock,delta,changed_by,source)
  values(new.id,new.name,old.stock,new.stock,new.stock-old.stock,auth.uid(),case when auth.uid() is not null and public.is_admin() then 'admin' else 'order_or_system' end);
 elsif tg_op='DELETE' then
  insert into public.product_stock_movements(product_id,product_name,old_stock,new_stock,delta,changed_by,source) values(old.id,old.name,old.stock,0,-old.stock,auth.uid(),'product_deleted');
 end if; return coalesce(new,old);
end $$;
drop trigger if exists products_log_stock_movement on public.products;
create trigger products_log_stock_movement after update of stock or delete on public.products for each row execute function public.log_product_stock_movement();
revoke all on function public.log_product_stock_movement() from public,anon,authenticated;
create table if not exists public.admin_activity_logs(id bigint generated always as identity primary key,actor_id uuid references auth.users(id) on delete set null,actor_email text,action text not null,entity_type text not null,entity_id text,before_data jsonb,after_data jsonb,created_at timestamptz not null default now());
create index if not exists admin_activity_logs_created_idx on public.admin_activity_logs(created_at desc);
alter table public.admin_activity_logs enable row level security;
drop policy if exists "Main admin reads activity logs" on public.admin_activity_logs;
create policy "Main admin reads activity logs" on public.admin_activity_logs for select to authenticated using(public.is_main_admin());
grant select on public.admin_activity_logs to authenticated; revoke insert,update,delete on public.admin_activity_logs from anon,authenticated;
create or replace function public.log_admin_row_activity() returns trigger language plpgsql security definer set search_path='' as $$
declare who_email text; old_json jsonb; new_json jsonb; entity_key text;
begin
 if auth.uid() is null or not public.is_admin() then return coalesce(new,old); end if;
 select email into who_email from auth.users where id=auth.uid();
 if tg_op<>'INSERT' then old_json:=to_jsonb(old); end if;
 if tg_op<>'DELETE' then new_json:=to_jsonb(new); end if;
 entity_key:=coalesce(new_json->>'id',old_json->>'id');
 if tg_op='UPDATE' and old_json=new_json then return new; end if;
 insert into public.admin_activity_logs(actor_id,actor_email,action,entity_type,entity_id,before_data,after_data) values(auth.uid(),who_email,lower(tg_op),tg_table_name,entity_key,old_json,new_json);
 return coalesce(new,old);
end $$;
drop trigger if exists products_admin_activity_log on public.products;
create trigger products_admin_activity_log after insert or update or delete on public.products for each row execute function public.log_admin_row_activity();
drop trigger if exists orders_admin_activity_log on public.orders;
create trigger orders_admin_activity_log after insert or update or delete on public.orders for each row execute function public.log_admin_row_activity();
revoke all on function public.log_admin_row_activity() from public,anon,authenticated;
create table if not exists public.abandoned_carts(id uuid primary key default gen_random_uuid(),session_token_hash text not null unique check(session_token_hash ~ '^[a-f0-9]{64}$'),items jsonb not null check(jsonb_typeof(items)='array'),item_count integer not null default 0 check(item_count>=0),estimated_total numeric(12,2) not null default 0 check(estimated_total>=0),recovery_phone text,recovery_consent boolean not null default false,last_seen_at timestamptz not null default now(),created_at timestamptz not null default now(),recovered_at timestamptz,constraint abandoned_cart_phone_consent check(recovery_phone is null or recovery_consent=true));
create index if not exists abandoned_carts_last_seen_idx on public.abandoned_carts(last_seen_at desc);
alter table public.abandoned_carts enable row level security;
drop policy if exists "Admins read abandoned carts" on public.abandoned_carts;
create policy "Admins read abandoned carts" on public.abandoned_carts for select to authenticated using(public.is_admin());
drop policy if exists "Admins update abandoned carts" on public.abandoned_carts;
create policy "Admins update abandoned carts" on public.abandoned_carts for update to authenticated using(public.is_admin()) with check(public.is_admin());
grant select,update on public.abandoned_carts to authenticated; revoke all on public.abandoned_carts from anon,authenticated;
create schema if not exists private; revoke all on schema private from public; grant usage on schema private to anon,authenticated;
create or replace function private.save_abandoned_cart(p_session_token text,p_items jsonb,p_phone text default null,p_recovery_consent boolean default false) returns uuid language plpgsql security definer set search_path='' as $$
declare v_hash text; v_items jsonb; v_total numeric(12,2); v_count integer; v_phone text; v_id uuid;
begin
 if p_session_token is null or length(p_session_token)<32 or length(p_session_token)>200 then raise exception 'Invalid cart session token'; end if;
 if p_items is null or jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)<1 or jsonb_array_length(p_items)>50 then raise exception 'Invalid cart items'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',x.item->>'id','name',left(coalesce(x.item->>'name','Product'),160),'qty',greatest(1,least(99,coalesce(nullif(x.item->>'qty','')::integer,1))),'price',greatest(0,coalesce(nullif(x.item->>'price','')::numeric,0)),'color',left(coalesce(x.item->>'color',''),60))),'[]'::jsonb),coalesce(sum(greatest(0,coalesce(nullif(x.item->>'price','')::numeric,0))*greatest(1,least(99,coalesce(nullif(x.item->>'qty','')::integer,1)))),0),count(*)::integer into v_items,v_total,v_count from jsonb_array_elements(p_items) as x(item);
 if v_count=0 then raise exception 'Cart is empty'; end if;
 v_hash:=encode(extensions.digest(p_session_token,'sha256'),'hex');
 v_phone:=case when p_recovery_consent and p_phone ~ '^01[3-9][0-9]{8}$' then p_phone else null end;
 insert into public.abandoned_carts(session_token_hash,items,item_count,estimated_total,recovery_phone,recovery_consent,last_seen_at,recovered_at) values(v_hash,v_items,v_count,v_total,v_phone,coalesce(p_recovery_consent,false),now(),null)
 on conflict(session_token_hash) do update set items=excluded.items,item_count=excluded.item_count,estimated_total=excluded.estimated_total,recovery_phone=excluded.recovery_phone,recovery_consent=excluded.recovery_consent,last_seen_at=now(),recovered_at=null returning id into v_id;
 return v_id;
end $$;
revoke all on function private.save_abandoned_cart(text,jsonb,text,boolean) from public;
grant execute on function private.save_abandoned_cart(text,jsonb,text,boolean) to anon,authenticated;
create or replace function public.save_abandoned_cart(p_session_token text,p_items jsonb,p_phone text default null,p_recovery_consent boolean default false) returns uuid language sql security invoker set search_path=public,private as $$ select private.save_abandoned_cart(p_session_token,p_items,p_phone,p_recovery_consent); $$;
revoke all on function public.save_abandoned_cart(text,jsonb,text,boolean) from public;
grant execute on function public.save_abandoned_cart(text,jsonb,text,boolean) to anon,authenticated;

create or replace function private.mark_abandoned_cart_recovered(p_session_token text) returns void language plpgsql security definer set search_path='' as $$ begin if p_session_token is null or length(p_session_token)<32 or length(p_session_token)>200 then return; end if; update public.abandoned_carts set recovered_at=now() where session_token_hash=encode(extensions.digest(p_session_token,'sha256'),'hex'); end $$;
revoke all on function private.mark_abandoned_cart_recovered(text) from public;
grant execute on function private.mark_abandoned_cart_recovered(text) to anon,authenticated;
create or replace function public.mark_abandoned_cart_recovered(p_session_token text) returns void language sql security invoker set search_path=public,private as $$ select private.mark_abandoned_cart_recovered(p_session_token); $$;
revoke all on function public.mark_abandoned_cart_recovered(text) from public;
grant execute on function public.mark_abandoned_cart_recovered(text) to anon,authenticated;
