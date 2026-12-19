-- Core schema: extensions, user profiles with roles, and the syllabus topic map.

create extension if not exists vector with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- Helpers live outside `public` so PostgREST does not expose them as RPC endpoints.
create schema if not exists private;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------

create type public.user_role as enum ('student', 'teacher', 'admin');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  role public.user_role not null default 'student',
  is_paid boolean not null default false,
  school text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Role checks are security definer so policies on `profiles` can call them without recursing into RLS.
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

create or replace function private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role in ('teacher', 'admin')
  );
$$;

create or replace function private.is_paid()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and is_paid
  );
$$;

revoke all on function private.is_admin(), private.is_staff(), private.is_paid() from public;
grant execute on function private.is_admin(), private.is_staff(), private.is_paid() to authenticated;

alter table public.profiles enable row level security;

-- Rows are created only by the auth trigger; `role` and `is_paid` change only via the secret key (admin tools).
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (full_name, school) on public.profiles to authenticated;

create policy "Users read own profile; staff read all"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or (select private.is_staff()));

create policy "Users update own profile"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Topic map: Subject -> Topic -> SyllabusPoint
-- ---------------------------------------------------------------------------

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  created_at timestamptz not null default now()
);

create table public.topics (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects (id) on delete cascade,
  code text not null,
  name text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (subject_id, code)
);

create index topics_subject_id_idx on public.topics (subject_id, sort_order);

create table public.syllabus_points (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics (id) on delete cascade,
  code text not null,
  statement text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (topic_id, code)
);

create index syllabus_points_topic_id_idx on public.syllabus_points (topic_id, sort_order);

alter table public.subjects enable row level security;
alter table public.topics enable row level security;
alter table public.syllabus_points enable row level security;

revoke insert, update, delete on public.subjects, public.topics, public.syllabus_points from anon;

create policy "Authenticated users read subjects"
  on public.subjects for select to authenticated using (true);
create policy "Admins insert subjects"
  on public.subjects for insert to authenticated with check ((select private.is_admin()));
create policy "Admins update subjects"
  on public.subjects for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins delete subjects"
  on public.subjects for delete to authenticated using ((select private.is_admin()));

create policy "Authenticated users read topics"
  on public.topics for select to authenticated using (true);
create policy "Admins insert topics"
  on public.topics for insert to authenticated with check ((select private.is_admin()));
create policy "Admins update topics"
  on public.topics for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins delete topics"
  on public.topics for delete to authenticated using ((select private.is_admin()));

create policy "Authenticated users read syllabus points"
  on public.syllabus_points for select to authenticated using (true);
create policy "Admins insert syllabus points"
  on public.syllabus_points for insert to authenticated with check ((select private.is_admin()));
create policy "Admins update syllabus points"
  on public.syllabus_points for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins delete syllabus points"
  on public.syllabus_points for delete to authenticated using ((select private.is_admin()));
