-- Parts Market checkout abuse protection.
-- Apply through Supabase migrations before deploying the matching storefront.
-- Rate-limit keys are stored as hashes; no raw IP address is persisted.

CREATE TABLE IF NOT EXISTS public.checkout_rate_limits (
  key_hash text PRIMARY KEY,
  window_started_at timestamptz NOT NULL,
  request_count integer NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.checkout_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.checkout_rate_limits FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.consume_checkout_rate_limit(
  p_key text,
  p_max_requests integer,
  p_window_seconds integer
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_count integer;
  v_hash text;
BEGIN
  IF coalesce(p_key, '') = '' OR p_max_requests < 1 OR p_window_seconds < 1 THEN
    RETURN false;
  END IF;

  v_hash := pg_catalog.md5(p_key);
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_hash, 0));

  INSERT INTO public.checkout_rate_limits AS current_limit (
    key_hash, window_started_at, request_count, updated_at
  )
  VALUES (v_hash, pg_catalog.now(), 1, pg_catalog.now())
  ON CONFLICT (key_hash) DO UPDATE
  SET
    request_count = CASE
      WHEN current_limit.window_started_at <= pg_catalog.now() - pg_catalog.make_interval(secs => p_window_seconds)
        THEN 1
      ELSE current_limit.request_count + 1
    END,
    window_started_at = CASE
      WHEN current_limit.window_started_at <= pg_catalog.now() - pg_catalog.make_interval(secs => p_window_seconds)
        THEN pg_catalog.now()
      ELSE current_limit.window_started_at
    END,
    updated_at = pg_catalog.now()
  RETURNING request_count INTO v_count;

  RETURN v_count <= p_max_requests;
END;
$function$;

REVOKE ALL ON FUNCTION public.consume_checkout_rate_limit(text, integer, integer) FROM PUBLIC, anon, authenticated;

-- Current storefront RPC (nine named arguments), retaining colour-variant stock logic.
CREATE OR REPLACE FUNCTION public.place_order(
  p_address text,
  p_coupon_code text,
  p_customer_name text,
  p_delivery_area text,
  p_delivery_fee integer,
  p_items jsonb,
  p_note text,
  p_payment_last3 text,
  p_phone text
)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  new_order_id bigint;
  item jsonb;
  prod public.products%rowtype;
  selected_variant jsonb;
  qty integer;
  selected_color text;
  item_price numeric(12,2);
  item_stock integer;
  order_subtotal numeric(12,2) := 0;
  expected_delivery_fee integer;
  coupon_discount integer := 0;
  applied_discount integer := 0;
  normalized_coupon text := nullif(upper(trim(coalesce(p_coupon_code, ''))), '');
  request_headers jsonb := '{}'::jsonb;
  client_ip text;
  phone_orders_24h integer := 0;
BEGIN
  IF length(trim(coalesce(p_customer_name, ''))) < 2
     OR length(coalesce(p_phone, '')) <> 11
     OR coalesce(p_phone, '') !~ '^01[3-9][0-9]{8}'
     OR length(trim(coalesce(p_address, ''))) < 8
     OR jsonb_typeof(p_items) IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'Please provide valid customer, Bangladesh mobile number, address, and order details';
  END IF;

  IF jsonb_array_length(p_items) = 0 OR jsonb_array_length(p_items) > 20 THEN
    RAISE EXCEPTION 'An order must contain between 1 and 20 line items';
  END IF;

  IF coalesce(p_payment_last3, '') !~ '^[0-9]{3}$' THEN
    RAISE EXCEPTION 'Enter the last 3 digits of your payment transaction';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_items) AS line(value)
    GROUP BY line.value->>'product_id', lower(coalesce(line.value->>'selected_color', ''))
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicate product option in order';
  END IF;

  -- A phone can submit at most one order per minute and five orders per rolling day.
  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('parts-market:phone:' || p_phone, 0)
  );
  IF NOT public.consume_checkout_rate_limit('phone:' || p_phone, 1, 60) THEN
    RAISE EXCEPTION 'অল্প সময়ের মধ্যে একই নম্বর থেকে অর্ডার করা হয়েছে। ১ মিনিট পরে আবার চেষ্টা করুন।';
  END IF;

  -- Supabase/PostgREST forwards Cloudflare's client IP when available.
  BEGIN
    request_headers := coalesce(
      nullif(pg_catalog.current_setting('request.headers', true), '')::jsonb,
      '{}'::jsonb
    );
  EXCEPTION WHEN others THEN
    request_headers := '{}'::jsonb;
  END;
  client_ip := nullif(request_headers->>'cf-connecting-ip', '');
  IF client_ip IS NOT NULL THEN
    IF NOT public.consume_checkout_rate_limit('ip:' || client_ip, 20, 600) THEN
      RAISE EXCEPTION 'অনেকগুলো অর্ডার অনুরোধ পাঠানো হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।';
    END IF;
  END IF;

  SELECT count(*)::integer
  INTO phone_orders_24h
  FROM public.orders
  WHERE phone = p_phone
    AND created_at >= pg_catalog.now() - interval '24 hours';
  IF phone_orders_24h >= 5 THEN
    RAISE EXCEPTION 'এই মোবাইল নম্বর থেকে ২৪ ঘণ্টায় সর্বোচ্চ ৫টি অর্ডার করা যাবে।';
  END IF;

  expected_delivery_fee := CASE p_delivery_area
    WHEN 'inside_dhaka' THEN 80
    WHEN 'outside_dhaka' THEN 150
    ELSE NULL
  END;
  IF expected_delivery_fee IS NULL
     OR p_delivery_fee IS DISTINCT FROM expected_delivery_fee THEN
    RAISE EXCEPTION 'Invalid delivery area or delivery charge';
  END IF;

  -- Lock each product row and calculate trusted prices/stock from the database.
  FOR item IN SELECT value FROM jsonb_array_elements(p_items) LOOP
    IF coalesce(item->>'quantity', '') !~ '^[0-9]{1,2}$' THEN
      RAISE EXCEPTION 'Invalid quantity';
    END IF;
    qty := (item->>'quantity')::integer;
    selected_color := nullif(trim(coalesce(item->>'selected_color', '')), '');
    IF qty < 1 OR qty > 99 THEN
      RAISE EXCEPTION 'Invalid quantity';
    END IF;

    SELECT * INTO prod
    FROM public.products
    WHERE id = (item->>'product_id')::uuid
      AND active = true
    FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'A selected product is unavailable';
    END IF;

    IF jsonb_typeof(prod.variants) = 'array' AND jsonb_array_length(prod.variants) > 0 THEN
      IF selected_color IS NULL THEN
        RAISE EXCEPTION 'Please select a colour for %', prod.name;
      END IF;
      SELECT value INTO selected_variant
      FROM jsonb_array_elements(prod.variants)
      WHERE lower(value->>'name') = lower(selected_color)
      LIMIT 1;
      IF selected_variant IS NULL THEN
        RAISE EXCEPTION 'Selected colour is unavailable for %', prod.name;
      END IF;
      item_price := (selected_variant->>'price')::numeric;
      item_stock := (selected_variant->>'stock')::integer;
    ELSE
      item_price := prod.price;
      item_stock := prod.stock;
    END IF;

    IF item_stock < qty THEN
      RAISE EXCEPTION 'Insufficient stock for % (%).', prod.name, coalesce(selected_color, 'default');
    END IF;
    order_subtotal := order_subtotal + item_price * qty;
  END LOOP;

  -- Coupon use is reserved atomically within the same transaction.
  IF normalized_coupon IS NOT NULL THEN
    UPDATE public.coupons
    SET used_count = used_count + 1
    WHERE code = normalized_coupon
      AND active = true
      AND (max_uses IS NULL OR used_count < max_uses)
    RETURNING discount_amount INTO coupon_discount;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Coupon is invalid, inactive, or its usage limit has been reached';
    END IF;
    applied_discount := least(coupon_discount, floor(order_subtotal)::integer);
  END IF;

  INSERT INTO public.orders (
    customer_name, phone, address, note, total, delivery_area, delivery_fee,
    payment_last3, status, coupon_code, discount_amount
  )
  VALUES (
    trim(p_customer_name), p_phone, trim(p_address), coalesce(p_note, ''),
    order_subtotal - applied_discount + expected_delivery_fee, p_delivery_area,
    expected_delivery_fee, trim(p_payment_last3), 'pending', normalized_coupon, applied_discount
  )
  RETURNING id INTO new_order_id;

  FOR item IN SELECT value FROM jsonb_array_elements(p_items) LOOP
    qty := (item->>'quantity')::integer;
    selected_color := nullif(trim(coalesce(item->>'selected_color', '')), '');
    SELECT * INTO prod
    FROM public.products
    WHERE id = (item->>'product_id')::uuid;

    IF jsonb_typeof(prod.variants) = 'array' AND jsonb_array_length(prod.variants) > 0 THEN
      SELECT value INTO selected_variant
      FROM jsonb_array_elements(prod.variants)
      WHERE lower(value->>'name') = lower(selected_color)
      LIMIT 1;
      item_price := (selected_variant->>'price')::numeric;
      UPDATE public.products
      SET variants = (
        SELECT jsonb_agg(
          CASE
            WHEN lower(variant->>'name') = lower(selected_color)
              THEN jsonb_set(variant, '{stock}', to_jsonb((variant->>'stock')::integer - qty), true)
            ELSE variant
          END
        )
        FROM jsonb_array_elements(prod.variants) AS variant
      )
      WHERE id = prod.id;
    ELSE
      item_price := prod.price;
      UPDATE public.products
      SET stock = stock - qty
      WHERE id = prod.id;
    END IF;

    INSERT INTO public.order_items (
      order_id, product_id, product_name, unit_price, quantity, selected_color
    )
    VALUES (
      new_order_id, prod.id, prod.name, item_price, qty, selected_color
    );
  END LOOP;

  RETURN new_order_id;
END;
$function$;

-- Keep the legacy eight-argument API, but route it through the hardened RPC.
CREATE OR REPLACE FUNCTION public.place_order(
  p_customer_name text,
  p_phone text,
  p_address text,
  p_note text,
  p_items jsonb,
  p_delivery_area text,
  p_delivery_fee integer,
  p_payment_last3 text
)
RETURNS bigint
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT public.place_order(
    p_address,
    NULL::text,
    p_customer_name,
    p_delivery_area,
    p_delivery_fee,
    p_items,
    p_note,
    p_payment_last3,
    p_phone
  );
$function$;

REVOKE ALL ON FUNCTION public.place_order(text, text, text, text, integer, jsonb, text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.place_order(text, text, text, text, jsonb, text, integer, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.place_order(text, text, text, text, integer, jsonb, text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.place_order(text, text, text, text, jsonb, text, integer, text) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';

     OR length(trim(coalesce(p_address, ''))) < 8
     OR jsonb_typeof(p_items) IS DISTINCT FROM 'array'
     OR jsonb_array_length(p_items) = 0
     OR jsonb_array_length(p_items) > 20 THEN
    RAISE EXCEPTION 'Please provide valid customer, Bangladesh mobile number, address, and order details';
  END IF;

  IF coalesce(p_payment_last3, '') !~ '^[0-9]{3}$' THEN
    RAISE EXCEPTION 'Enter the last 3 digits of your payment transaction';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_items) AS line(value)
    GROUP BY line.value->>'product_id', lower(coalesce(line.value->>'selected_color', ''))
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicate product option in order';
  END IF;

  -- A phone can submit at most one order per minute and five orders per rolling day.
  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('parts-market:phone:' || p_phone, 0)
  );
  IF NOT public.consume_checkout_rate_limit('phone:' || p_phone, 1, 60) THEN
    RAISE EXCEPTION 'অল্প সময়ের মধ্যে একই নম্বর থেকে অর্ডার করা হয়েছে। ১ মিনিট পরে আবার চেষ্টা করুন।';
  END IF;

  -- Supabase/PostgREST forwards Cloudflare's client IP when available.
  BEGIN
    request_headers := coalesce(
      nullif(pg_catalog.current_setting('request.headers', true), '')::jsonb,
      '{}'::jsonb
    );
  EXCEPTION WHEN others THEN
    request_headers := '{}'::jsonb;
  END;
  client_ip := nullif(request_headers->>'cf-connecting-ip', '');
  IF client_ip IS NOT NULL THEN
    IF NOT public.consume_checkout_rate_limit('ip:' || client_ip, 20, 600) THEN
      RAISE EXCEPTION 'অনেকগুলো অর্ডার অনুরোধ পাঠানো হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।';
    END IF;
  END IF;

  SELECT count(*)::integer
  INTO phone_orders_24h
  FROM public.orders
  WHERE phone = p_phone
    AND created_at >= pg_catalog.now() - interval '24 hours';
  IF phone_orders_24h >= 5 THEN
    RAISE EXCEPTION 'এই মোবাইল নম্বর থেকে ২৪ ঘণ্টায় সর্বোচ্চ ৫টি অর্ডার করা যাবে।';
  END IF;

  expected_delivery_fee := CASE p_delivery_area
    WHEN 'inside_dhaka' THEN 80
    WHEN 'outside_dhaka' THEN 150
    ELSE NULL
  END;
  IF expected_delivery_fee IS NULL
     OR p_delivery_fee IS DISTINCT FROM expected_delivery_fee THEN
    RAISE EXCEPTION 'Invalid delivery area or delivery charge';
  END IF;

  -- Lock each product row and calculate trusted prices/stock from the database.
  FOR item IN SELECT value FROM jsonb_array_elements(p_items) LOOP
    IF coalesce(item->>'quantity', '') !~ '^[0-9]{1,2}$' THEN
      RAISE EXCEPTION 'Invalid quantity';
    END IF;
    qty := (item->>'quantity')::integer;
    selected_color := nullif(trim(coalesce(item->>'selected_color', '')), '');
    IF qty < 1 OR qty > 99 THEN
      RAISE EXCEPTION 'Invalid quantity';
    END IF;

    SELECT * INTO prod
    FROM public.products
    WHERE id = (item->>'product_id')::uuid
      AND active = true
    FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'A selected product is unavailable';
    END IF;

    IF jsonb_typeof(prod.variants) = 'array' AND jsonb_array_length(prod.variants) > 0 THEN
      IF selected_color IS NULL THEN
        RAISE EXCEPTION 'Please select a colour for %', prod.name;
      END IF;
      SELECT value INTO selected_variant
      FROM jsonb_array_elements(prod.variants)
      WHERE lower(value->>'name') = lower(selected_color)
      LIMIT 1;
      IF selected_variant IS NULL THEN
        RAISE EXCEPTION 'Selected colour is unavailable for %', prod.name;
      END IF;
      item_price := (selected_variant->>'price')::numeric;
      item_stock := (selected_variant->>'stock')::integer;
    ELSE
      item_price := prod.price;
      item_stock := prod.stock;
    END IF;

    IF item_stock < qty THEN
      RAISE EXCEPTION 'Insufficient stock for % (%).', prod.name, coalesce(selected_color, 'default');
    END IF;
    order_subtotal := order_subtotal + item_price * qty;
  END LOOP;

  -- Coupon use is reserved atomically within the same transaction.
  IF normalized_coupon IS NOT NULL THEN
    UPDATE public.coupons
    SET used_count = used_count + 1
    WHERE code = normalized_coupon
      AND active = true
      AND (max_uses IS NULL OR used_count < max_uses)
    RETURNING discount_amount INTO coupon_discount;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Coupon is invalid, inactive, or its usage limit has been reached';
    END IF;
    applied_discount := least(coupon_discount, floor(order_subtotal)::integer);
  END IF;

  INSERT INTO public.orders (
    customer_name, phone, address, note, total, delivery_area, delivery_fee,
    payment_last3, status, coupon_code, discount_amount
  )
  VALUES (
    trim(p_customer_name), p_phone, trim(p_address), coalesce(p_note, ''),
    order_subtotal - applied_discount + expected_delivery_fee, p_delivery_area,
    expected_delivery_fee, trim(p_payment_last3), 'pending', normalized_coupon, applied_discount
  )
  RETURNING id INTO new_order_id;

  FOR item IN SELECT value FROM jsonb_array_elements(p_items) LOOP
    qty := (item->>'quantity')::integer;
    selected_color := nullif(trim(coalesce(item->>'selected_color', '')), '');
    SELECT * INTO prod
    FROM public.products
    WHERE id = (item->>'product_id')::uuid;

    IF jsonb_typeof(prod.variants) = 'array' AND jsonb_array_length(prod.variants) > 0 THEN
      SELECT value INTO selected_variant
      FROM jsonb_array_elements(prod.variants)
      WHERE lower(value->>'name') = lower(selected_color)
      LIMIT 1;
      item_price := (selected_variant->>'price')::numeric;
      UPDATE public.products
      SET variants = (
        SELECT jsonb_agg(
          CASE
            WHEN lower(variant->>'name') = lower(selected_color)
              THEN jsonb_set(variant, '{stock}', to_jsonb((variant->>'stock')::integer - qty), true)
            ELSE variant
          END
        )
        FROM jsonb_array_elements(prod.variants) AS variant
      )
      WHERE id = prod.id;
    ELSE
      item_price := prod.price;
      UPDATE public.products
      SET stock = stock - qty
      WHERE id = prod.id;
    END IF;

    INSERT INTO public.order_items (
      order_id, product_id, product_name, unit_price, quantity, selected_color
    )
    VALUES (
      new_order_id, prod.id, prod.name, item_price, qty, selected_color
    );
  END LOOP;

  RETURN new_order_id;
END;
$function$;

-- Keep the legacy eight-argument API, but route it through the hardened RPC.
CREATE OR REPLACE FUNCTION public.place_order(
  p_customer_name text,
  p_phone text,
  p_address text,
  p_note text,
  p_items jsonb,
  p_delivery_area text,
  p_delivery_fee integer,
  p_payment_last3 text
)
RETURNS bigint
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT public.place_order(
    p_address,
    NULL::text,
    p_customer_name,
    p_delivery_area,
    p_delivery_fee,
    p_items,
    p_note,
    p_payment_last3,
    p_phone
  );
$function$;

REVOKE ALL ON FUNCTION public.place_order(text, text, text, text, integer, jsonb, text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.place_order(text, text, text, text, jsonb, text, integer, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.place_order(text, text, text, text, integer, jsonb, text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.place_order(text, text, text, text, jsonb, text, integer, text) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
