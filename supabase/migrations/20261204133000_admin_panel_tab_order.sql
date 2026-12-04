-- Shared Admin Panel navigation order. Only the Main Admin (with MFA/AAL2) may change it.
create table if not exists public.admin_panel_settings (
  id smallint primary key default 1 check (id = 1),
  tab_order text[] not null default array[
    'dashboard','products','categories','orders','customers','reports',
    'growth','coupons','bike-models','settings','login-history','activity-log','admin-management'
  ]::text[],
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  check (cardinality(tab_order) <= 100)
);

alter table public.admin_panel_settings enable row level security;
revoke all on table public.admin_panel_settings from public, anon;
grant select, insert, update on table public.admin_panel_settings to authenticated;

drop policy if exists "admin users read shared panel order" on public.admin_panel_settings;
create policy "admin users read shared panel order"
on public.admin_panel_settings for select to authenticated
using (
  exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role in ('admin','main_admin')
  )
);

drop policy if exists "main admin inserts shared panel order" on public.admin_panel_settings;
create policy "main admin inserts shared panel order"
on public.admin_panel_settings for insert to authenticated
with check (
  public.is_main_admin()
  and (select auth.jwt()->>'aal') = 'aal2'
);

drop policy if exists "main admin updates shared panel order" on public.admin_panel_settings;
create policy "main admin updates shared panel order"
on public.admin_panel_settings for update to authenticated
using (
  public.is_main_admin()
  and (select auth.jwt()->>'aal') = 'aal2'
)
with check (
  public.is_main_admin()
  and (select auth.jwt()->>'aal') = 'aal2'
);

insert into public.admin_panel_settings(id)
values (1)
on conflict (id) do nothing;
