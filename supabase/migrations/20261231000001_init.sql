-- Ada Khata schema. Run in Supabase SQL editor or via Supabase CLI (supabase db push).
-- Phone/CNIC are optional (name + gaari number required) — see docs/OPEN_DECISIONS.md.
create extension if not exists pgcrypto;

create table public.trucks (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  gaari_number text not null check (length(trim(gaari_number)) > 0),
  phone text, cnic text,
  status text not null default 'ada' check (status in ('ada','left')),
  note text not null default '',
  arrived_at timestamptz, departed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (id, user_id)  -- enables composite FK from ledger_entries
);

create table public.ledger_entries (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  truck_id uuid not null,
  direction text not null check (direction in ('diye','liye')),
  amount bigint not null check (amount > 0),
  note text not null default '',
  date date not null,
  is_opening boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  -- A ledger entry can only attach to a truck owned by the same user.
  foreign key (truck_id, user_id) references public.trucks(id, user_id) on delete cascade
);

create table public.expenses (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  amount bigint not null check (amount > 0),
  category text not null check (category in ('Khana','Diesel','Mazdoor','Repair','Chai Pani','Bijli','Other')),
  note text not null default '',
  date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index trucks_user_updated_idx on public.trucks(user_id, updated_at, id);
create index ledger_user_updated_idx on public.ledger_entries(user_id, updated_at, id);
create index ledger_truck_idx on public.ledger_entries(truck_id, date);
create index expenses_user_updated_idx on public.expenses(user_id, updated_at, id);

-- Server stamps updated_at: sync conflict rule = last accepted by server wins,
-- immune to device clock skew. Pull cursor is composite (updated_at, id).
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
create trigger trucks_touch before insert or update on public.trucks
  for each row execute function public.touch_updated_at();
create trigger ledger_touch before insert or update on public.ledger_entries
  for each row execute function public.touch_updated_at();
create trigger expenses_touch before insert or update on public.expenses
  for each row execute function public.touch_updated_at();

alter table public.trucks enable row level security;
alter table public.ledger_entries enable row level security;
alter table public.expenses enable row level security;

create policy "own trucks" on public.trucks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own ledger" on public.ledger_entries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own expenses" on public.expenses
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
