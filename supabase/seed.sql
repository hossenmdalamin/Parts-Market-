-- Disposable local-only storefront fixtures.
-- No production data, customer details, or production image URLs are included.

insert into public.categories (name, parent_name)
values
  ('Brake', null),
  ('Clutch', null),
  ('Accessories', null),
  ('Lighting', null),
  ('Other', null)
on conflict (name) do nothing;

insert into public.bike_brands (name)
values ('Honda'), ('Yamaha'), ('Suzuki'), ('KTM')
on conflict do nothing;

insert into public.bike_models (name, brand)
values
  ('CBR 150R', 'Honda'),
  ('R15 V4', 'Yamaha'),
  ('Gixxer SF', 'Suzuki'),
  ('RC 200', 'KTM')
on conflict do nothing;

insert into public.store_settings (
  id, store_name, ticker_message, ticker_enabled
)
values (1, 'PARTS MARKET — LOCAL DEMO', 'LOCAL DEVELOPMENT STORE — TEST DATA ONLY', true)
on conflict (id) do update set
  store_name = excluded.store_name,
  ticker_message = excluded.ticker_message,
  ticker_enabled = excluded.ticker_enabled;

insert into public.products (
  id, name, price, category, stock, compatibility, description, active,
  colors, images, variants
)
values
(
  '10000000-0000-4000-8000-000000000001',
  '[LOCAL DEMO] CNC Brake Lever', 1250, 'Brake', 12,
  'Honda CBR 150R, Yamaha R15',
  'Disposable local test product. No real order or delivery is available.',
  true, array['Black','Red'], array[]::text[], '[]'::jsonb
),
(
  '10000000-0000-4000-8000-000000000002',
  '[LOCAL DEMO] LED Indicator Pair', 850, 'Lighting', 20,
  'Universal',
  'Disposable local test product for storefront and cart testing.',
  true, array[]::text[], array[]::text[], '[]'::jsonb
),
(
  '10000000-0000-4000-8000-000000000003',
  '[LOCAL DEMO] Adjustable Clutch Lever', 1650, 'Clutch', 8,
  'Yamaha R15 V4',
  'Disposable local test product for product detail testing.',
  true, array[]::text[], array[]::text[],
  '[{"name":"Black","price":1650,"stock":4},{"name":"Gold","price":1750,"stock":4}]'::jsonb
)
on conflict (id) do update set
  name = excluded.name,
  price = excluded.price,
  category = excluded.category,
  stock = excluded.stock,
  compatibility = excluded.compatibility,
  description = excluded.description,
  active = excluded.active,
  colors = excluded.colors,
  images = excluded.images,
  variants = excluded.variants;
