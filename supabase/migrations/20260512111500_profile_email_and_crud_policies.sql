-- User management support for the instructor dashboard.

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

alter table public.profiles
  add column if not exists email text;

create index if not exists idx_profiles_email on public.profiles (email);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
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
$$;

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

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles' and policyname = 'Instructors can insert profiles'
  ) then
    create policy "Instructors can insert profiles"
      on public.profiles
      for insert
      to authenticated
      with check (public.is_instructor());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles' and policyname = 'Instructors can delete profiles'
  ) then
    create policy "Instructors can delete profiles"
      on public.profiles
      for delete
      to authenticated
      using (public.is_instructor());
  end if;
end $$;

create or replace function public.delete_managed_user(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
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
$$;
