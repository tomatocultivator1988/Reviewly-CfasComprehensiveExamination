-- Add year_level support for filtering exams by student year

-- Add year_level to profiles table
alter table public.profiles
add column if not exists year_level integer check (year_level >= 1 and year_level <= 5);

comment on column public.profiles.year_level is 'Academic year level (1-5) for reviewees';

-- Add year_level to exams table (nullable - null means available to all years)
alter table public.exams
add column if not exists year_level integer check (year_level is null or (year_level >= 1 and year_level <= 5));

comment on column public.exams.year_level is 'Target year level for exam. NULL means available to all year levels';

-- Create index for faster filtering
create index if not exists idx_exams_year_level on public.exams (year_level);

-- Update the RLS policy for exams to filter by year_level
drop policy if exists "Authenticated users can read published exams" on public.exams;

create policy "Authenticated users can read published exams"
  on public.exams
  for select
  to authenticated
  using (
    is_published = true
    and (
      -- Instructors can see all exams
      exists (
        select 1 from public.profiles
        where profiles.id = auth.uid()
        and profiles.role = 'instructor'
      )
      or
      -- Reviewees can only see exams for their year level or exams with no year level restriction
      exists (
        select 1 from public.profiles
        where profiles.id = auth.uid()
        and profiles.role = 'reviewee'
        and (
          exams.year_level is null
          or exams.year_level = profiles.year_level
        )
      )
    )
  );

comment on policy "Authenticated users can read published exams" on public.exams is 
  'Instructors see all published exams. Reviewees only see exams matching their year_level or exams with no year restriction';
