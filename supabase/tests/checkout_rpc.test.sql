-- End-to-end checkout RPC tests against the actual local Supabase migration.
-- All fixture rows and order/stock changes are rolled back at the end.
create extension if not exists pgtap with schema extensions;

begin;
select plan(16);

insert into public.products(id,name,price,stock,active,variants)
values
  ('00000000-0000-4000-8000-000000000001','Fixture standard product',100,5,true,'[]'::jsonb),
  ('00000000-0000-4000-8000-000000000002','Fixture variant product',100,0,true,
   '[{"name":"Red","price":125,"stock":4},{"name":"Blue","price":130,"stock":3}]'::jsonb);

insert into public.coupons(code,discount_amount,active,max_uses,used_count)
values ('LOCAL-SAVE20',20,true,1,0);

select lives_ok(
  $$select public.place_order(
    p_address => 'Local test address, Dhaka',
    p_coupon_code => 'LOCAL-SAVE20',
    p_customer_name => 'Local Test Customer',
    p_delivery_area => 'inside_dhaka',
    p_delivery_fee => 80,
    p_items => '[{"product_id":"00000000-0000-4000-8000-000000000002","quantity":2,"selected_color":"Red"}]'::jsonb,
    p_note => 'Disposable local integration test',
    p_payment_last3 => '123',
    p_phone => '01700000000'
  )$$,
  'valid checkout creates a local order'
);

select throws_ok(
  $$select public.place_order(
    'Local test address, Dhaka','', 'Local Test Customer','inside_dhaka',80,
    '[{"product_id":"00000000-0000-4000-8000-000000000002","quantity":1,"selected_color":"Red"}]'::jsonb,
    '','123','01700000000'
  )$$,
  'P0001',
  'অল্প সময়ের মধ্যে একই নম্বর থেকে অর্ডার করা হয়েছে। ১ মিনিট পরে আবার চেষ্টা করুন।',
  'per-phone cooldown rejects a second successful-order attempt'
);

select is(
  (select total from public.orders order by id desc limit 1),
  310.00::numeric,
  'total uses variant price, coupon discount, and delivery fee'
);

select is(
  (select (v->>'stock')::integer
   from public.products p cross join lateral jsonb_array_elements(p.variants) v
   where p.id='00000000-0000-4000-8000-000000000002' and v->>'name'='Red'),
  2,
  'checkout decrements only the selected colour stock'
);

select is(
  (select (v->>'stock')::integer
   from public.products p cross join lateral jsonb_array_elements(p.variants) v
   where p.id='00000000-0000-4000-8000-000000000002' and v->>'name'='Blue'),
  3,
  'checkout leaves other colour stock unchanged'
);

select is(
  (select used_count from public.coupons where code='LOCAL-SAVE20'),
  1,
  'successful checkout increments coupon usage'
);

select is(
  (select count(*)::integer from public.order_items oi
   join public.orders o on o.id=oi.order_id
   where o.customer_name='Local Test Customer'
     and oi.product_id='00000000-0000-4000-8000-000000000002'
     and oi.unit_price=125 and oi.quantity=2 and oi.selected_color='Red'),
  1,
  'order item preserves selected variant, price, and quantity'
);

select throws_ok(
  $$select public.place_order(
    'Local test address, Dhaka','', 'Local Test Customer','inside_dhaka',80,
    '[{"product_id":"00000000-0000-4000-8000-000000000001","quantity":99}]'::jsonb,
    '','123','01700000001'
  )$$,
  'P0001',
  'Insufficient stock for Fixture standard product (default).',
  'overselling is rejected'
);

select throws_ok(
  $$select public.place_order(
    'Local test address, Dhaka','', 'Local Test Customer','inside_dhaka',80,
    '[{"product_id":"00000000-0000-4000-8000-000000000001","quantity":1}]'::jsonb,
    '','12x','01700000000'
  )$$,
  'P0001',
  'Enter the last 3 digits of your payment transaction',
  'invalid payment transaction digits are rejected'
);

select throws_ok(
  $$select public.place_order(
    'Local test address, Dhaka','', 'Local Test Customer','inside_dhaka',1,
    '[{"product_id":"00000000-0000-4000-8000-000000000001","quantity":1}]'::jsonb,
    '','123','01700000002'
  )$$,
  'P0001',
  'Invalid delivery area or delivery charge',
  'client-tampered delivery fee is rejected'
);

select throws_ok(
  $$select public.place_order(
    'Local test address, Dhaka','', 'Local Test Customer','inside_dhaka',80,
    '[{"product_id":"00000000-0000-4000-8000-000000000002","quantity":1}]'::jsonb,
    '','123','01700000003'
  )$$,
  'P0001',
  'Please select a colour for Fixture variant product',
  'variant product requires a colour selection'
);

select throws_ok(
  $$select public.place_order(
    'Local test address, Dhaka','', 'Local Test Customer','inside_dhaka',80,
    '[{"product_id":"00000000-0000-4000-8000-000000000002","quantity":1,"selected_color":"Green"}]'::jsonb,
    '','123','01700000004'
  )$$,
  'P0001',
  'Selected colour is unavailable for Fixture variant product',
  'unknown colour is rejected'
);

select throws_ok(
  $$select public.place_order(
    'Local test address, Dhaka','LOCAL-SAVE20', 'Local Test Customer','inside_dhaka',80,
    '[{"product_id":"00000000-0000-4000-8000-000000000001","quantity":1}]'::jsonb,
    '','123','01700000005'
  )$$,
  'P0001',
  'Coupon is invalid, inactive, or its usage limit has been reached',
  'coupon usage limit is enforced'
);

select is(
  (select count(*)::integer from public.orders),
  1,
  'failed checkouts do not leave extra orders'
);

select is(
  (select stock from public.products where id='00000000-0000-4000-8000-000000000001'),
  5,
  'failed checkout does not change standard product stock'
);

select is(
  (select used_count from public.coupons where code='LOCAL-SAVE20'),
  1,
  'failed checkout does not consume another coupon use'
);

select * from finish();
rollback;
