-- Parts Market Phase 1: harden admin role checks and SECURITY DEFINER search paths.
-- Run this once in the Supabase SQL Editor after the existing Parts Market
-- migrations. This does not change table data or RLS policy definitions.
--
-- Supabase recommends an empty search_path for SECURITY DEFINER functions.
-- All current Parts Market function bodies use schema-qualified application
-- objects (public.* and auth.*), while PostgreSQL built-ins remain available
-- through the implicit pg_catalog lookup.

-- Keep the two admin role checks consistent across the main dashboard,
-- category/model managers, and the legacy coupon policy.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role IN ('admin', 'main_admin')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_main_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'main_admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role IN ('admin', 'main_admin')
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;
REVOKE ALL ON FUNCTION public.is_main_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_main_admin() TO authenticated;
REVOKE ALL ON FUNCTION public.is_admin_user() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin_user() TO authenticated;

DO $$
DECLARE
  function_signature text;
  function_signatures text[] := ARRAY[
    'public.is_admin()',
    'public.is_main_admin()',
    'public.is_admin_user()',
    'public.record_admin_login()',
    'public.get_coupon_discount(text)',
    'public.place_order(text,text,text,text,jsonb)',
    'public.place_order(text,text,text,text,jsonb,text,integer)',
    'public.place_order(text,text,text,text,jsonb,text,integer,text)',
    'public.place_order(text,text,text,text,jsonb,text,integer,text,text)',
    'public.place_order(text,text,text,text,integer,jsonb,text,text,text)'
  ];
BEGIN
  FOREACH function_signature IN ARRAY function_signatures LOOP
    IF to_regprocedure(function_signature) IS NOT NULL THEN
      EXECUTE format(
        'ALTER FUNCTION %s SET search_path = %L',
        to_regprocedure(function_signature),
        ''
      );

      IF function_signature = 'public.record_admin_login()' THEN
        EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon', to_regprocedure(function_signature));
        EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', to_regprocedure(function_signature));
      ELSIF function_signature = 'public.get_coupon_discount(text)'
         OR function_signature LIKE 'public.place_order(%' THEN
        EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC', to_regprocedure(function_signature));
        EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO anon, authenticated', to_regprocedure(function_signature));
      END IF;
    END IF;
  END LOOP;
END
$$;

NOTIFY pgrst, 'reload schema';
