create extension if not exists pgtap with schema extensions;

begin;

select plan(12);

select has_table('public', 'profiles', 'profiles table exists');
select has_table('public', 'products', 'products table exists');
select has_table('public', 'orders', 'orders table exists');
select has_table('public', 'order_items', 'order_items table exists');
select has_table('public', 'coupons', 'coupons table exists');
select has_table('public', 'bike_brands', 'bike brands table exists');
select has_table('public', 'bike_models', 'bike models table exists');
select has_table('public', 'categories', 'categories table exists');
select has_table('public', 'store_settings', 'store settings table exists');
select has_function('public', 'place_order', array['text','text','text','text','integer','jsonb','text','text','text'], 'current checkout RPC exists');
select has_function('public', 'get_coupon_discount', array['text'], 'coupon validation RPC exists');
select ok(
  (select relrowsecurity from pg_class where oid = 'public.products'::regclass),
  'RLS is enabled on products'
);

select * from finish();
rollback;
