-- Instructor admin access and CFAS year-level categories.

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

do $$
declare
  v_first_year_id uuid;
begin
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

  select id into v_first_year_id
  from public.programs
  where code = 'YEAR-1'
  limit 1;

  update public.exams
  set program_id = v_first_year_id,
      updated_at = now()
  where v_first_year_id is not null
    and program_id not in (
      select id from public.programs where code in ('YEAR-1', 'YEAR-2', 'YEAR-3')
    );

  update public.programs
  set is_active = false,
      updated_at = now()
  where code not in ('YEAR-1', 'YEAR-2', 'YEAR-3');
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles' and policyname = 'Instructors can read all profiles'
  ) then
    create policy "Instructors can read all profiles"
      on public.profiles
      for select
      to authenticated
      using (public.is_instructor());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles' and policyname = 'Instructors can update user roles'
  ) then
    create policy "Instructors can update user roles"
      on public.profiles
      for update
      to authenticated
      using (public.is_instructor())
      with check (public.is_instructor());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'attempts' and policyname = 'Instructors can read all attempts'
  ) then
    create policy "Instructors can read all attempts"
      on public.attempts
      for select
      to authenticated
      using (public.is_instructor());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'attempt_answers' and policyname = 'Instructors can read all attempt answers'
  ) then
    create policy "Instructors can read all attempt answers"
      on public.attempt_answers
      for select
      to authenticated
      using (public.is_instructor());
  end if;
end $$;
