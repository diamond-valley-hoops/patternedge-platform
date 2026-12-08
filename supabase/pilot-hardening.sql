-- Apply after schema.sql. Run in staging first.
revoke insert, update, delete, truncate, references, trigger on public.organizations, public.memberships, public.coaching_snapshots from anon, authenticated;
revoke select on public.organizations, public.memberships, public.coaching_snapshots from anon;
-- Owners may remove a coach/viewer; never remove the owner through this RPC.
create or replace function public.remove_staff(o uuid,u uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if coalesce(public.org_role(o),'') <> 'owner' then raise exception 'Forbidden'; end if;
 delete from public.memberships where org_id=o and user_id=u and role in ('coach','viewer');
end $$;
revoke all on function public.remove_staff(uuid,uuid) from public;
grant execute on function public.remove_staff(uuid,uuid) to authenticated;
