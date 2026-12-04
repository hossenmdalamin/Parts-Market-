create or replace function private.mark_abandoned_cart_recovered(p_session_token text) returns void language plpgsql security definer set search_path='' as $$ begin if p_session_token is null or length(p_session_token)<32 or length(p_session_token)>200 then return; end if; update public.abandoned_carts set recovered_at=now() where session_token_hash=encode(extensions.digest(p_session_token,'sha256'),'hex'); end $$;
revoke all on function private.mark_abandoned_cart_recovered(text) from public;
grant execute on function private.mark_abandoned_cart_recovered(text) to anon,authenticated;
create or replace function public.mark_abandoned_cart_recovered(p_session_token text) returns void language sql security invoker set search_path=public,private as $$ select private.mark_abandoned_cart_recovered(p_session_token); $$;
revoke all on function public.mark_abandoned_cart_recovered(text) from public;
grant execute on function public.mark_abandoned_cart_recovered(text) to anon,authenticated;
