create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null,
  email text not null,
  avatar_url text,
  role text not null default 'member' check (role in ('admin','member')),
  created_at timestamptz not null default now()
);
create table public.fa_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  description text not null check (char_length(trim(description)) between 1 and 500),
  severity int not null check (severity between 1 and 10),
  incident_date date not null,
  created_at timestamptz not null default now(),
  submitted_by uuid not null default auth.uid() references public.profiles
);
create index on public.fa_entries (user_id, incident_date desc);

-- security definer: these can read profiles without tripping RLS recursion
create function public.is_member() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.profiles p where p.id = auth.uid()) $$;
create function public.is_admin() returns boolean language sql stable security definer set search_path = '' as
$$ select public.is_member() and exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') $$;

-- creates your profile after login, for any signed-in user
create function public.join_group() returns void language sql security definer set search_path = '' as
$$
  insert into public.profiles (id, full_name, email, avatar_url)
  select u.id, coalesce(u.raw_user_meta_data->>'full_name', u.email), u.email, u.raw_user_meta_data->>'avatar_url'
  from auth.users u
  where u.id = auth.uid()
  on conflict (id) do nothing
$$;

alter table public.profiles enable row level security;
alter table public.fa_entries enable row level security;

-- no insert/update/delete policy on profiles, so nobody can change a role from the app
create policy "members read profiles" on public.profiles for select to authenticated using (public.is_member());
create policy "members read fas" on public.fa_entries for select to authenticated using (public.is_member());
create policy "admins add fas" on public.fa_entries for insert to authenticated with check (public.is_admin() and submitted_by = auth.uid());
create policy "admins edit fas" on public.fa_entries for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins delete fas" on public.fa_entries for delete to authenticated using (public.is_admin());

create view public.leaderboard with (security_invoker = true) as
select s.*, rank() over (order by s.total desc, s.fa_count desc)::int as position
from (
  select p.id, p.full_name, p.avatar_url,
    coalesce(sum(e.severity),0)::int as total,
    count(e.id)::int as fa_count,
    coalesce(round(avg(e.severity),1),0)::float as average,
    coalesce(max(e.severity),0)::int as worst
  from public.profiles p left join public.fa_entries e on e.user_id = p.id
  group by p.id
) s;

revoke all on public.profiles, public.fa_entries, public.leaderboard from anon, authenticated;
grant select on public.profiles, public.leaderboard to authenticated;
grant select, insert, update, delete on public.fa_entries to authenticated;
revoke execute on function public.join_group() from public, anon;
grant execute on function public.join_group() to authenticated;
