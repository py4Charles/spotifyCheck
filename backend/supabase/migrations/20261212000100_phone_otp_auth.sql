-- Phone OTP sign-in via mNotify.
--
-- Phone sign-ups do not have auth.users.email, so the email the user enters at
-- sign-in is stored in raw_user_meta_data and mirrored into profiles.email.
-- This keeps the existing email-based invite matching (accept_invites) working.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := coalesce(
    new.email,
    new.raw_user_meta_data ->> 'email',
    ''
  );
  v_display_name text := coalesce(
    nullif(new.raw_user_meta_data ->> 'display_name', ''),
    split_part(coalesce(new.email, new.raw_user_meta_data ->> 'email', ''), '@', 1)
  );
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, v_email, nullif(v_display_name, ''))
  on conflict (id) do update set email = excluded.email;

  return new;
end;
$$;

create or replace function public.create_group(
  p_name text,
  p_currency text,
  p_plan_cost_cents integer,
  p_reminder_days_before integer default 3,
  p_grace_days integer default 5,
  p_timezone text default 'Africa/Accra'
)
returns public.groups
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles;
  v_group public.groups;
  v_email text;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  insert into public.profiles (id, email, display_name)
  values (
    auth.uid(),
    coalesce(auth.jwt() ->> 'email', auth.jwt() -> 'user_metadata' ->> 'email', ''),
    split_part(coalesce(auth.jwt() ->> 'email', auth.jwt() -> 'user_metadata' ->> 'email', ''), '@', 1)
  )
  on conflict (id) do nothing;

  select * into v_profile from public.profiles where id = auth.uid();

  insert into public.groups (
    owner_id,
    name,
    currency,
    plan_cost_cents,
    reminder_days_before,
    grace_days,
    timezone
  )
  values (
    auth.uid(),
    trim(p_name),
    upper(trim(p_currency)),
    p_plan_cost_cents,
    greatest(p_reminder_days_before, 0),
    greatest(p_grace_days, 0),
    trim(p_timezone)
  )
  returning * into v_group;

  v_email := coalesce(
    nullif(v_profile.email, ''),
    auth.jwt() ->> 'email',
    auth.jwt() -> 'user_metadata' ->> 'email',
    ''
  );

  insert into public.group_members (
    group_id,
    user_id,
    email,
    display_name,
    role,
    status,
    joined_at
  )
  values (
    v_group.id,
    auth.uid(),
    lower(v_email),
    coalesce(nullif(v_profile.display_name, ''), split_part(v_email, '@', 1)),
    'owner',
    'active',
    now()
  );

  return v_group;
end;
$$;
