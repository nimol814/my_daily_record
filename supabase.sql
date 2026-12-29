-- Run once in Supabase: SQL Editor > New query > paste > Run
create table if not exists public.records (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id         text not null,
  date       date not null,
  type       text not null check (type in ('income','expense','save','withdraw')),
  amount     numeric(18,2) not null check (amount > 0),
  category   text not null default '',
  note       text not null default '',
  deleted    boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- Security: each person can only see and change their own rows
alter table public.records enable row level security;
drop policy if exists "own records" on public.records;
create policy "own records" on public.records for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete on public.records to authenticated;
