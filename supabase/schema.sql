-- Run this entire script in Supabase Dashboard > SQL Editor.
create table if not exists public.daily_savings (
  user_id uuid not null references auth.users(id) on delete cascade,
  challenge_day integer not null check (challenge_day between 1 and 371),
  paid_on date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, challenge_day)
);

alter table public.daily_savings enable row level security;

create policy "Users can read their own savings"
on public.daily_savings for select
to authenticated
using (auth.uid() = user_id);

create policy "Users can add their own savings"
on public.daily_savings for insert
to authenticated
with check (auth.uid() = user_id);

create policy "Users can update their own savings"
on public.daily_savings for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete their own savings"
on public.daily_savings for delete
to authenticated
using (auth.uid() = user_id);

-- Enable realtime updates for this table (ignore duplicate_object if already enabled).
alter publication supabase_realtime add table public.daily_savings;
