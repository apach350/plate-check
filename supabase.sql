-- Work Hard Play Hard group challenge: run this once in your Supabase project.
-- Supabase dashboard > SQL Editor > New query > paste everything > Run.
--
-- How it is locked down:
--   * The two tables have row level security on and NO policies, so the public key cannot read or write them directly.
--   * The app can only call the four pc_* functions below.
--   * A group is found by its long random code, so only people with the invite link can see it.
--   * Each member row has a secret that only that phone knows, so nobody can overwrite someone else's scores.
--   * Only counts are stored: name, workouts, streak, medal months, PRs, strength gain and (optional) weight change percent.

create table if not exists public.pc_groups (
  code       text primary key check (code ~ '^[A-Z0-9]{8,32}$'),
  name       text not null check (char_length(name) between 1 and 40),
  created_at timestamptz not null default now()
);

create table if not exists public.pc_members (
  code       text not null references public.pc_groups (code) on delete cascade,
  member     text not null check (member ~ '^[a-z0-9]{8,40}$'),
  secret     text not null check (char_length(secret) between 16 and 80),
  name       text not null check (char_length(name) between 1 and 24),
  stats      jsonb not null default '{}'::jsonb check (pg_column_size(stats) < 2000),
  updated_at timestamptz not null default now(),
  primary key (code, member)
);

alter table public.pc_groups  enable row level security;
alter table public.pc_members enable row level security;
revoke all on public.pc_groups, public.pc_members from anon, authenticated;

-- Start a group.
create or replace function public.pc_create_group(p_code text, p_name text)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.pc_groups (code, name) values (p_code, left(btrim(p_name), 40));
end $$;

-- Join a group, or update your own scores. Safe to call again and again.
create or replace function public.pc_join(p_code text, p_member text, p_secret text, p_name text, p_stats jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare cur text; n int;
begin
  if not exists (select 1 from public.pc_groups where code = p_code) then
    raise exception 'no_group';
  end if;
  select secret into cur from public.pc_members where code = p_code and member = p_member;
  if found then
    if cur <> p_secret then raise exception 'bad_secret'; end if;
    update public.pc_members
       set name = left(btrim(p_name), 24), stats = coalesce(p_stats, '{}'::jsonb), updated_at = now()
     where code = p_code and member = p_member;
  else
    select count(*) into n from public.pc_members where code = p_code;
    if n >= 40 then raise exception 'group_full'; end if;
    insert into public.pc_members (code, member, secret, name, stats)
    values (p_code, p_member, p_secret, left(btrim(p_name), 24), coalesce(p_stats, '{}'::jsonb));
  end if;
end $$;

-- Read the leaderboard. Returns null when the code does not exist. Secrets are never returned.
create or replace function public.pc_board(p_code text)
returns jsonb language sql security definer stable set search_path = public as $$
  select jsonb_build_object(
    'name', g.name,
    'members', coalesce((
      select jsonb_agg(jsonb_build_object('id', m.member, 'name', m.name, 'stats', m.stats, 'at', m.updated_at) order by m.updated_at desc)
        from public.pc_members m where m.code = g.code
    ), '[]'::jsonb))
  from public.pc_groups g where g.code = p_code;
$$;

-- Leave a group.
create or replace function public.pc_leave(p_code text, p_member text, p_secret text)
returns void language sql security definer set search_path = public as $$
  delete from public.pc_members where code = p_code and member = p_member and secret = p_secret;
$$;

revoke all on function public.pc_create_group(text, text) from public;
revoke all on function public.pc_join(text, text, text, text, jsonb) from public;
revoke all on function public.pc_board(text) from public;
revoke all on function public.pc_leave(text, text, text) from public;
grant execute on function public.pc_create_group(text, text) to anon, authenticated;
grant execute on function public.pc_join(text, text, text, text, jsonb) to anon, authenticated;
grant execute on function public.pc_board(text) to anon, authenticated;
grant execute on function public.pc_leave(text, text, text) to anon, authenticated;
