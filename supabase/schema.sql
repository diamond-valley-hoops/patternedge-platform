-- Run once in a new Supabase project. No service-role key belongs in the browser.
create table public.organizations(id uuid primary key default gen_random_uuid(), name text not null, owner_id uuid not null references auth.users(id));
create table public.memberships(org_id uuid references public.organizations on delete cascade, user_id uuid references auth.users on delete cascade, role text not null check(role in ('owner','coach','viewer')), primary key(org_id,user_id));
create table public.coaching_snapshots(org_id uuid primary key references public.organizations on delete cascade, payload jsonb not null, revision integer not null default 1, updated_at timestamptz not null default now());
alter table public.organizations enable row level security;
alter table public.memberships enable row level security;
alter table public.coaching_snapshots enable row level security;
create function public.org_role(o uuid) returns text language sql stable security definer set search_path='' as $$ select role from public.memberships where org_id=o and user_id=auth.uid() $$;
revoke all on function public.org_role(uuid) from public; grant execute on function public.org_role(uuid) to authenticated;
create policy org_read on public.organizations for select to authenticated using(public.org_role(id) is not null);
create policy member_read on public.memberships for select to authenticated using(public.org_role(org_id) is not null);
create policy snapshot_read on public.coaching_snapshots for select to authenticated using(public.org_role(org_id) is not null);
create function public.create_org(n text) returns uuid language plpgsql security definer set search_path='' as $$ declare o uuid; begin if auth.uid() is null or length(trim(n)) not between 1 and 120 then raise exception 'Invalid organization'; end if; insert into public.organizations(name,owner_id) values(trim(n),auth.uid()) returning id into o; insert into public.memberships values(o,auth.uid(),'owner'); return o; end $$;
create function public.save_snapshot(o uuid,p jsonb,r integer) returns integer language plpgsql security definer set search_path='' as $$ declare v integer; begin if coalesce(public.org_role(o),'') not in ('owner','coach') then raise exception 'Forbidden'; end if; if jsonb_typeof(p) <> 'object' or pg_column_size(p)>10000000 then raise exception 'Invalid snapshot'; end if; if r=0 then insert into public.coaching_snapshots(org_id,payload) values(o,p) on conflict do nothing returning revision into v; else update public.coaching_snapshots set payload=p,revision=revision+1,updated_at=now() where org_id=o and revision=r returning revision into v; end if; if v is null then raise exception 'Revision conflict: download latest snapshot first'; end if; return v; end $$;
revoke all on function public.create_org(text) from public; revoke all on function public.save_snapshot(uuid,jsonb,integer) from public;
grant execute on function public.create_org(text),public.save_snapshot(uuid,jsonb,integer) to authenticated;
