-- Core data model for the examination system.

create table if not exists public.programs (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs (id) on delete cascade,
  title text not null,
  description text,
  duration_minutes integer not null check (duration_minutes > 0),
  passing_score numeric(5,2) not null default 70 check (passing_score >= 0 and passing_score <= 100),
  is_published boolean not null default false,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams (id) on delete cascade,
  question_text text not null,
  question_type text not null default 'multiple_choice'
    check (question_type in ('multiple_choice', 'true_false', 'short_answer')),
  options jsonb,
  correct_answer jsonb not null,
  points numeric(6,2) not null default 1 check (points > 0),
  sort_order integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.attempts (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'in_progress'
    check (status in ('in_progress', 'submitted', 'graded')),
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  score numeric(6,2),
  max_score numeric(6,2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint submitted_at_required_when_submitted
    check (status <> 'submitted' or submitted_at is not null)
);

create table if not exists public.attempt_answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.attempts (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete cascade,
  answer jsonb,
  is_correct boolean,
  points_awarded numeric(6,2) default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (attempt_id, question_id)
);

create index if not exists idx_exams_program_id on public.exams (program_id);
create index if not exists idx_questions_exam_id on public.questions (exam_id);
create index if not exists idx_attempts_exam_id on public.attempts (exam_id);
create index if not exists idx_attempts_user_id on public.attempts (user_id);
create index if not exists idx_attempt_answers_attempt_id on public.attempt_answers (attempt_id);

alter table public.programs enable row level security;
alter table public.exams enable row level security;
alter table public.questions enable row level security;
alter table public.attempts enable row level security;
alter table public.attempt_answers enable row level security;

do $$
begin
  -- Programs/exams/questions: readable by authenticated users.
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'programs' and policyname = 'Authenticated users can read programs'
  ) then
    create policy "Authenticated users can read programs"
      on public.programs
      for select
      to authenticated
      using (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'exams' and policyname = 'Authenticated users can read published exams'
  ) then
    create policy "Authenticated users can read published exams"
      on public.exams
      for select
      to authenticated
      using (is_published = true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'questions' and policyname = 'Authenticated users can read questions for published exams'
  ) then
    create policy "Authenticated users can read questions for published exams"
      on public.questions
      for select
      to authenticated
      using (
        exists (
          select 1
          from public.exams e
          where e.id = questions.exam_id
            and e.is_published = true
        )
      );
  end if;

  -- Attempts: users manage only their own records.
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'attempts' and policyname = 'Users can read own attempts'
  ) then
    create policy "Users can read own attempts"
      on public.attempts
      for select
      to authenticated
      using (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'attempts' and policyname = 'Users can insert own attempts'
  ) then
    create policy "Users can insert own attempts"
      on public.attempts
      for insert
      to authenticated
      with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'attempts' and policyname = 'Users can update own attempts'
  ) then
    create policy "Users can update own attempts"
      on public.attempts
      for update
      to authenticated
      using (auth.uid() = user_id)
      with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'attempt_answers' and policyname = 'Users can read own attempt answers'
  ) then
    create policy "Users can read own attempt answers"
      on public.attempt_answers
      for select
      to authenticated
      using (
        exists (
          select 1
          from public.attempts a
          where a.id = attempt_answers.attempt_id
            and a.user_id = auth.uid()
        )
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'attempt_answers' and policyname = 'Users can insert own attempt answers'
  ) then
    create policy "Users can insert own attempt answers"
      on public.attempt_answers
      for insert
      to authenticated
      with check (
        exists (
          select 1
          from public.attempts a
          where a.id = attempt_answers.attempt_id
            and a.user_id = auth.uid()
        )
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'attempt_answers' and policyname = 'Users can update own attempt answers'
  ) then
    create policy "Users can update own attempt answers"
      on public.attempt_answers
      for update
      to authenticated
      using (
        exists (
          select 1
          from public.attempts a
          where a.id = attempt_answers.attempt_id
            and a.user_id = auth.uid()
        )
      )
      with check (
        exists (
          select 1
          from public.attempts a
          where a.id = attempt_answers.attempt_id
            and a.user_id = auth.uid()
        )
      );
  end if;
end $$;
