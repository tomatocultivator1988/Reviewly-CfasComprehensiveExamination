-- Seed baseline data for local/demo usage.
-- Safe to run multiple times.

do $$
declare
  v_program_id uuid;
  v_exam_id uuid;
begin
  insert into public.programs (code, name, description, is_active)
  values (
    'YEAR-1',
    '1st Year',
    'First year review examination category.',
    true
  )
  on conflict (code) do update
  set
    name = excluded.name,
    description = excluded.description,
    is_active = excluded.is_active,
    updated_at = now()
  returning id into v_program_id;

  if v_program_id is null then
    select id into v_program_id
    from public.programs
    where code = 'YEAR-1'
    limit 1;
  end if;

  select id into v_exam_id
  from public.exams
  where program_id = v_program_id
    and title = 'Introductory Assessment'
  limit 1;

  if v_exam_id is null then
    insert into public.exams (
      program_id,
      title,
      description,
      duration_minutes,
      passing_score,
      is_published
    )
    values (
      v_program_id,
      'Introductory Assessment',
      'A short exam covering logic, SQL basics, and web fundamentals.',
      30,
      70,
      true
    )
    returning id into v_exam_id;
  else
    update public.exams
    set
      description = 'A short exam covering logic, SQL basics, and web fundamentals.',
      duration_minutes = 30,
      passing_score = 70,
      is_published = true,
      updated_at = now()
    where id = v_exam_id;
  end if;

  -- Q1
  insert into public.questions (
    exam_id,
    question_text,
    question_type,
    options,
    correct_answer,
    points,
    sort_order
  )
  select
    v_exam_id,
    'Which SQL clause is used to filter rows?',
    'multiple_choice',
    '["ORDER BY", "GROUP BY", "WHERE", "LIMIT"]'::jsonb,
    '"WHERE"'::jsonb,
    1,
    1
  where not exists (
    select 1 from public.questions q
    where q.exam_id = v_exam_id and q.sort_order = 1
  );

  -- Q2
  insert into public.questions (
    exam_id,
    question_text,
    question_type,
    options,
    correct_answer,
    points,
    sort_order
  )
  select
    v_exam_id,
    'HTTP status 200 means the request was successful.',
    'true_false',
    '["true", "false"]'::jsonb,
    'true'::jsonb,
    1,
    2
  where not exists (
    select 1 from public.questions q
    where q.exam_id = v_exam_id and q.sort_order = 2
  );

  -- Q3
  insert into public.questions (
    exam_id,
    question_text,
    question_type,
    options,
    correct_answer,
    points,
    sort_order
  )
  select
    v_exam_id,
    'In relational databases, a primary key must be unique for each row.',
    'true_false',
    '["true", "false"]'::jsonb,
    'true'::jsonb,
    1,
    3
  where not exists (
    select 1 from public.questions q
    where q.exam_id = v_exam_id and q.sort_order = 3
  );

  -- Q4
  insert into public.questions (
    exam_id,
    question_text,
    question_type,
    options,
    correct_answer,
    points,
    sort_order
  )
  select
    v_exam_id,
    'What does CSS stand for?',
    'multiple_choice',
    '["Creative Style Sheets", "Cascading Style Sheets", "Computer Styled Sections", "Colorful Style Syntax"]'::jsonb,
    '"Cascading Style Sheets"'::jsonb,
    1,
    4
  where not exists (
    select 1 from public.questions q
    where q.exam_id = v_exam_id and q.sort_order = 4
  );

  -- Q5
  insert into public.questions (
    exam_id,
    question_text,
    question_type,
    options,
    correct_answer,
    points,
    sort_order
  )
  select
    v_exam_id,
    'Short answer: Name one benefit of using indexes in SQL databases.',
    'short_answer',
    null,
    '["faster query performance", "improved lookup speed", "reduced scan time"]'::jsonb,
    2,
    5
  where not exists (
    select 1 from public.questions q
    where q.exam_id = v_exam_id and q.sort_order = 5
  );
end $$;
