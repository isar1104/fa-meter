alter table public.fa_entries add column image_path text;
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('report','appeal')),
  reporter_id uuid not null default auth.uid() references public.profiles on delete cascade,
  target_id uuid not null references public.profiles on delete cascade,
  entry_id uuid unique references public.fa_entries on delete set null,
  description text not null check (char_length(trim(description)) between 1 and 500),
  severity int check (severity between 1 and 10),
  incident_date date not null default current_date,
  image_path text,
  status text not null default 'open' check (status in ('open','approved','rejected')),
  created_at timestamptz not null default now()
);
create table public.votes (
  report_id uuid references public.reports on delete cascade,
  voter_id uuid default auth.uid() references public.profiles on delete cascade,
  up boolean not null,
  severity int check (severity between 1 and 10),
  primary key (report_id, voter_id)
);
alter table public.reports enable row level security;
alter table public.votes enable row level security;
create policy "read reports" on public.reports for select to authenticated using (public.is_member());
create policy "add reports" on public.reports for insert to authenticated with check (
  public.is_member() and reporter_id = auth.uid() and status = 'open' and (
    (kind = 'report' and entry_id is null and severity is not null) or
    (kind = 'appeal' and target_id = auth.uid() and exists
      (select 1 from public.fa_entries e where e.id = entry_id and e.user_id = auth.uid()))));
create policy "admins delete reports" on public.reports for delete to authenticated using (public.is_admin());

-- you can't vote on a case about yourself, or after it is closed
create function public.can_vote(rid uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select public.is_member() and exists (select 1 from public.reports where id = rid and status = 'open' and target_id <> auth.uid()) $$;
create policy "read votes" on public.votes for select to authenticated using (public.is_member());
create policy "cast vote" on public.votes for insert to authenticated with check (voter_id = auth.uid() and public.can_vote(report_id));
create policy "change vote" on public.votes for update to authenticated using (voter_id = auth.uid()) with check (voter_id = auth.uid() and public.can_vote(report_id));

create function public.resolve_report(rid uuid) returns void language plpgsql security definer set search_path = '' as
$$
declare r public.reports; passed boolean; sev int;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  select * into r from public.reports where id = rid and status = 'open' for update;
  if not found then raise exception 'Already closed'; end if;
  select count(*) filter (where up) > count(*) filter (where not up), round(avg(severity))
    into passed, sev from public.votes where report_id = rid;
  if passed and r.kind = 'report' then
    insert into public.fa_entries (user_id, description, severity, incident_date, image_path, submitted_by)
    values (r.target_id, r.description, coalesce(sev, r.severity), r.incident_date, r.image_path, auth.uid());
  elsif passed then
    delete from public.fa_entries where id = r.entry_id;
  end if;
  update public.reports set status = case when passed then 'approved' else 'rejected' end where id = rid;
end $$;

revoke all on public.reports, public.votes from anon, authenticated;
grant select, insert, delete on public.reports to authenticated;
grant select, insert, update on public.votes to authenticated;
revoke execute on function public.resolve_report(uuid) from public, anon;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fa-images', 'fa-images', false, 5242880, array['image/jpeg','image/png','image/webp','image/gif']);
create policy "members view images" on storage.objects for select to authenticated using (bucket_id = 'fa-images' and public.is_member());
create policy "members upload images" on storage.objects for insert to authenticated
  with check (bucket_id = 'fa-images' and public.is_member() and (storage.foldername(name))[1] = auth.uid()::text);
