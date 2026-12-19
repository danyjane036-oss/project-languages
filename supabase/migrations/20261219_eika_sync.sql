-- Đã áp dụng lên dự án Supabase "eika" (dtiwmskjuxzyxirbwnxg, tài khoản Danyjane) ngày 2026-12-19.
create table public.sync_rows (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tbl text not null,
  rid text not null,
  data jsonb,
  deleted boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, tbl, rid)
);
create index sync_rows_user_updated on public.sync_rows (user_id, updated_at);

create or replace function public.sync_rows_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
create trigger sync_rows_touch before insert or update on public.sync_rows
for each row execute function public.sync_rows_touch();

alter table public.sync_rows enable row level security;
create policy "own rows select" on public.sync_rows for select to authenticated using ((select auth.uid()) = user_id);
create policy "own rows insert" on public.sync_rows for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own rows update" on public.sync_rows for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own rows delete" on public.sync_rows for delete to authenticated using ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public) values ('photos', 'photos', false) on conflict do nothing;
create policy "own photos select" on storage.objects for select to authenticated using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own photos insert" on storage.objects for insert to authenticated with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own photos update" on storage.objects for update to authenticated using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own photos delete" on storage.objects for delete to authenticated using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Chỉ một người dùng: chặn mọi lần đăng ký mới (áp dụng sau khi Elena đã tạo tài khoản).
create schema if not exists private;
create or replace function private.block_new_users() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'Signups are closed';
end $$;
create trigger block_new_users before insert on auth.users
for each row execute function private.block_new_users();
