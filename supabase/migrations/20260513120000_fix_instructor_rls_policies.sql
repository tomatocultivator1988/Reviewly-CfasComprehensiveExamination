-- Fix: instructors only seeing their own profile in the app (authenticated role).
-- Table Editor uses postgres role and bypasses RLS; the Next.js app uses RLS.
-- Run via Supabase CLI (`supabase db push`) or paste this file into SQL Editor.

create or replace function public.is_instructor()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'instructor'
  );
$$;

grant execute on function public.is_instructor() to authenticated;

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
