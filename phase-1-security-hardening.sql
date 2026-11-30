-- Parts Market Phase 1: harden SECURITY DEFINER function search paths.
-- Run this once in the Supabase SQL Editor after the existing Parts Market
-- migrations. This does not change table data, RLS policies, or business logic.
--
-- Supabase recommends an empty search_path for SECURITY DEFINER functions.
-- All current Parts Market function bodies use schema-qualified application
-- objects (public.* and auth.*), while PostgreSQL built-ins remain available
-- through the implicit pg_catalog lookup.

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
    END IF;
  END LOOP;
END
$$;

NOTIFY pgrst, 'reload schema';
