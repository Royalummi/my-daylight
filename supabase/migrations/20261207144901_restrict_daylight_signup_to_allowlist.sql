-- New Daylight accounts are private-beta and must be explicitly approved.
-- This allowlist contains only the owner's already-confirmed account initially.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table private.daylight_signup_allowlist (
  email text primary key,
  approved_at timestamptz not null default now(),
  constraint daylight_signup_allowlist_email_normalized
    check (email = lower(btrim(email)) and position('@' in email) > 1)
);

alter table private.daylight_signup_allowlist enable row level security;
revoke all on table private.daylight_signup_allowlist from public, anon, authenticated;
grant usage on schema private to supabase_auth_admin;
grant select on table private.daylight_signup_allowlist to supabase_auth_admin;

create policy "Supabase Auth may check approved Daylight emails"
  on private.daylight_signup_allowlist
  for select to supabase_auth_admin
  using (true);

insert into private.daylight_signup_allowlist (email)
values ('ranjithandsridher@gmail.com');

create or replace function public.daylight_before_user_created(event jsonb)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  requested_email text;
begin
  requested_email := lower(btrim(event #>> '{user,email}'));

  if requested_email is null or not exists (
    select 1
    from private.daylight_signup_allowlist as approved
    where approved.email = requested_email
  ) then
    return jsonb_build_object(
      'error', jsonb_build_object(
        'http_code', 403,
        'message', 'Only email addresses approved by the Daylight owner can create an account.'
      )
    );
  end if;

  return '{}'::jsonb;
end;
$$;

grant usage on schema public to supabase_auth_admin;
grant execute on function public.daylight_before_user_created(jsonb) to supabase_auth_admin;
revoke execute on function public.daylight_before_user_created(jsonb) from public, anon, authenticated;

