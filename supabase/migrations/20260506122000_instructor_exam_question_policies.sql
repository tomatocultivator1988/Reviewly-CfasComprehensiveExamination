-- Allow instructors to manage all exams and questions (draft + published).
-- Reviewees keep existing read-only policies for published content.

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
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'exams' and policyname = 'Instructors can read all exams'
  ) then
    create policy "Instructors can read all exams"
      on public.exams
      for select
      to authenticated
      using (public.is_instructor());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'exams' and policyname = 'Instructors can insert exams'
  ) then
    create policy "Instructors can insert exams"
      on public.exams
      for insert
      to authenticated
      with check (public.is_instructor());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'exams' and policyname = 'Instructors can update exams'
  ) then
    create policy "Instructors can update exams"
      on public.exams
      for update
      to authenticated
      using (public.is_instructor())
      with check (public.is_instructor());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'exams' and policyname = 'Instructors can delete exams'
  ) then
    create policy "Instructors can delete exams"
      on public.exams
      for delete
      to authenticated
      using (public.is_instructor());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'questions' and policyname = 'Instructors can read all questions'
  ) then
    create policy "Instructors can read all questions"
      on public.questions
      for select
      to authenticated
      using (public.is_instructor());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'questions' and policyname = 'Instructors can insert questions'
  ) then
    create policy "Instructors can insert questions"
      on public.questions
      for insert
      to authenticated
      with check (public.is_instructor());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'questions' and policyname = 'Instructors can update questions'
  ) then
    create policy "Instructors can update questions"
      on public.questions
      for update
      to authenticated
      using (public.is_instructor())
      with check (public.is_instructor());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'questions' and policyname = 'Instructors can delete questions'
  ) then
    create policy "Instructors can delete questions"
      on public.questions
      for delete
      to authenticated
      using (public.is_instructor());
  end if;
end $$;
