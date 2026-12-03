create table public.daylight_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint daylight_state_state_is_object check (jsonb_typeof(state) = 'object')
);

alter table public.daylight_state enable row level security;

create policy "Users can read their own Daylight state"
  on public.daylight_state for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their own Daylight state"
  on public.daylight_state for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own Daylight state"
  on public.daylight_state for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own Daylight state"
  on public.daylight_state for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.daylight_state to authenticated;

create or replace function public.touch_daylight_state_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger touch_daylight_state_updated_at
  before update on public.daylight_state
  for each row execute function public.touch_daylight_state_updated_at();

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'daylight_state'
     ) then
    alter publication supabase_realtime add table public.daylight_state;
  end if;
end;
$$;
