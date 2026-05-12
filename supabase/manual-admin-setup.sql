-- Paste-safe instructor/admin setup for Supabase SQL Editor.
-- Run this whole file at once.

create or replace function public.is_instructor()
returns boolean
language sql
stable
security definer
set search_path = public
as $fn$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'instructor'
  );
$fn$;

alter table public.profiles
  add column if not exists email text;

create index if not exists idx_profiles_email on public.profiles (email);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $fn$
begin
  insert into public.profiles (id, email, first_name, last_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'first_name', null),
    coalesce(new.raw_user_meta_data ->> 'last_name', null),
    case
      when new.raw_user_meta_data ->> 'role' in ('reviewee', 'instructor')
        then new.raw_user_meta_data ->> 'role'
      else 'reviewee'
    end
  )
  on conflict (id) do update
  set
    email = coalesce(excluded.email, public.profiles.email),
    first_name = coalesce(excluded.first_name, public.profiles.first_name),
    last_name = coalesce(excluded.last_name, public.profiles.last_name),
    role = coalesce(excluded.role, public.profiles.role),
    updated_at = now();

  return new;
end;
$fn$;

update public.profiles p
set
  email = coalesce(p.email, u.email),
  first_name = coalesce(p.first_name, u.raw_user_meta_data ->> 'first_name'),
  last_name = coalesce(p.last_name, u.raw_user_meta_data ->> 'last_name'),
  role = case
    when u.raw_user_meta_data ->> 'role' in ('reviewee', 'instructor')
      then u.raw_user_meta_data ->> 'role'
    else p.role
  end,
  updated_at = now()
from auth.users u
where u.id = p.id;

insert into public.programs (code, name, description, is_active)
values
  ('YEAR-1', '1st Year', 'First year review examination category.', true),
  ('YEAR-2', '2nd Year', 'Second year review examination category.', true),
  ('YEAR-3', '3rd Year', 'Third year review examination category.', true)
on conflict (code) do update
set
  name = excluded.name,
  description = excluded.description,
  is_active = true,
  updated_at = now();

update public.exams
set
  program_id = (select id from public.programs where code = 'YEAR-1' limit 1),
  updated_at = now()
where program_id not in (
  select id from public.programs where code in ('YEAR-1', 'YEAR-2', 'YEAR-3')
)
and exists (select 1 from public.programs where code = 'YEAR-1');

update public.programs
set
  is_active = false,
  updated_at = now()
where code not in ('YEAR-1', 'YEAR-2', 'YEAR-3');

drop policy if exists "Instructors can read all exams" on public.exams;
create policy "Instructors can read all exams"
  on public.exams
  for select
  to authenticated
  using (public.is_instructor());

drop policy if exists "Instructors can insert exams" on public.exams;
create policy "Instructors can insert exams"
  on public.exams
  for insert
  to authenticated
  with check (public.is_instructor());

drop policy if exists "Instructors can update exams" on public.exams;
create policy "Instructors can update exams"
  on public.exams
  for update
  to authenticated
  using (public.is_instructor())
  with check (public.is_instructor());

drop policy if exists "Instructors can delete exams" on public.exams;
create policy "Instructors can delete exams"
  on public.exams
  for delete
  to authenticated
  using (public.is_instructor());

drop policy if exists "Instructors can read all questions" on public.questions;
create policy "Instructors can read all questions"
  on public.questions
  for select
  to authenticated
  using (public.is_instructor());

drop policy if exists "Instructors can insert questions" on public.questions;
create policy "Instructors can insert questions"
  on public.questions
  for insert
  to authenticated
  with check (public.is_instructor());

drop policy if exists "Instructors can update questions" on public.questions;
create policy "Instructors can update questions"
  on public.questions
  for update
  to authenticated
  using (public.is_instructor())
  with check (public.is_instructor());

drop policy if exists "Instructors can delete questions" on public.questions;
create policy "Instructors can delete questions"
  on public.questions
  for delete
  to authenticated
  using (public.is_instructor());

drop policy if exists "Instructors can read all profiles" on public.profiles;
create policy "Instructors can read all profiles"
  on public.profiles
  for select
  to authenticated
  using (public.is_instructor());

drop policy if exists "Instructors can update user roles" on public.profiles;
create policy "Instructors can update user roles"
  on public.profiles
  for update
  to authenticated
  using (public.is_instructor())
  with check (public.is_instructor());

drop policy if exists "Instructors can insert profiles" on public.profiles;
create policy "Instructors can insert profiles"
  on public.profiles
  for insert
  to authenticated
  with check (public.is_instructor());

drop policy if exists "Instructors can delete profiles" on public.profiles;
create policy "Instructors can delete profiles"
  on public.profiles
  for delete
  to authenticated
  using (public.is_instructor());

drop policy if exists "Instructors can read all attempts" on public.attempts;
create policy "Instructors can read all attempts"
  on public.attempts
  for select
  to authenticated
  using (public.is_instructor());

drop policy if exists "Instructors can read all attempt answers" on public.attempt_answers;
create policy "Instructors can read all attempt answers"
  on public.attempt_answers
  for select
  to authenticated
  using (public.is_instructor());

create or replace function public.delete_managed_user(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $fn$
begin
  if not public.is_instructor() then
    raise exception 'Only instructors can delete users';
  end if;

  if auth.uid() = target_user_id then
    raise exception 'You cannot delete your own account';
  end if;

  delete from auth.users
  where id = target_user_id;
end;
$fn$;
