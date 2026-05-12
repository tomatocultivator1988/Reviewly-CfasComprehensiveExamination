-- Persist and enforce exam max-attempts in the database model.

alter table public.exams
  add column if not exists max_attempts integer not null default 3
  check (max_attempts > 0);

