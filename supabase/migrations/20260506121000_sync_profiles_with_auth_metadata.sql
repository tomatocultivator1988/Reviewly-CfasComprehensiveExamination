-- Ensure profile data is sourced from auth metadata at signup
-- and backfill existing users safely.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, first_name, last_name, role)
  values (
    new.id,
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
    first_name = coalesce(excluded.first_name, public.profiles.first_name),
    last_name = coalesce(excluded.last_name, public.profiles.last_name),
    role = coalesce(excluded.role, public.profiles.role),
    updated_at = now();

  return new;
end;
$$;

-- Backfill existing users from auth metadata.
update public.profiles p
set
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
