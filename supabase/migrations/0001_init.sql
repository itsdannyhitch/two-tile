-- Two-Tile schema
-- Run with: supabase db push, or paste into Supabase SQL editor.

-- Extensions must be created BEFORE any object that depends on them.
create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- 1. Question bank
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  ord int unique not null,
  text text not null,
  created_at timestamptz not null default now()
);

create index if not exists questions_text_trgm_idx
  on public.questions using gin (text gin_trgm_ops);

-- 2. Which question runs on which date (UTC). Lazily populated.
create table if not exists public.daily_questions (
  date date primary key,
  question_id uuid not null references public.questions(id),
  created_at timestamptz not null default now()
);

-- 3. Profile per anonymous auth user
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  country_code text,
  current_streak int not null default 0,
  longest_streak int not null default 0,
  last_answered_date date,
  created_at timestamptz not null default now()
);

-- 4. Answers (locked once submitted)
create table if not exists public.answers (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  question_id uuid not null references public.questions(id),
  user_id uuid not null references auth.users(id) on delete cascade,
  answer boolean not null,
  reason text,
  country_code text,
  created_at timestamptz not null default now(),
  unique (date, user_id)
);

create index if not exists answers_date_answer_idx on public.answers(date, answer);
create index if not exists answers_date_country_idx on public.answers(date, country_code);
create index if not exists answers_user_created_idx on public.answers(user_id, created_at desc);

-- 5. Country aggregate stats per day (denormalized for fast globe)
create table if not exists public.country_stats (
  date date not null,
  country_code text not null,
  yes_count int not null default 0,
  no_count int not null default 0,
  primary key (date, country_code)
);

-- 6. Stranger pairing cache
create table if not exists public.pairings (
  date date not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  stranger_answer_id uuid not null references public.answers(id) on delete cascade,
  primary key (date, user_id)
);

-- ---- Triggers / functions ----

-- Increment country_stats and profile streak on every new answer.
create or replace function public.handle_new_answer()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  prev_date date;
  prev_streak int;
  longest int;
begin
  -- Country stats
  if new.country_code is not null then
    insert into public.country_stats (date, country_code, yes_count, no_count)
    values (
      new.date,
      new.country_code,
      case when new.answer then 1 else 0 end,
      case when new.answer then 0 else 1 end
    )
    on conflict (date, country_code) do update
    set yes_count = public.country_stats.yes_count + (case when new.answer then 1 else 0 end),
        no_count  = public.country_stats.no_count  + (case when new.answer then 0 else 1 end);
  end if;

  -- Streak: continue if last_answered_date == new.date - 1, reset otherwise.
  select last_answered_date, current_streak, longest_streak
    into prev_date, prev_streak, longest
  from public.profiles
  where id = new.user_id;

  if prev_date is null or prev_date < new.date - 1 then
    prev_streak := 1;
  elsif prev_date = new.date - 1 then
    prev_streak := coalesce(prev_streak, 0) + 1;
  else
    -- Same day or future date (already answered today): leave alone.
    prev_streak := coalesce(prev_streak, 1);
  end if;

  if longest is null or prev_streak > longest then
    longest := prev_streak;
  end if;

  insert into public.profiles (id, current_streak, longest_streak, last_answered_date, country_code)
  values (new.user_id, prev_streak, longest, new.date, new.country_code)
  on conflict (id) do update
  set current_streak = excluded.current_streak,
      longest_streak = greatest(public.profiles.longest_streak, excluded.longest_streak),
      last_answered_date = excluded.last_answered_date,
      country_code = coalesce(public.profiles.country_code, excluded.country_code);

  return new;
end;
$$;

drop trigger if exists answers_after_insert on public.answers;
create trigger answers_after_insert
  after insert on public.answers
  for each row execute function public.handle_new_answer();

-- ---- RLS ----
alter table public.questions       enable row level security;
alter table public.daily_questions enable row level security;
alter table public.profiles        enable row level security;
alter table public.answers         enable row level security;
alter table public.country_stats   enable row level security;
alter table public.pairings        enable row level security;

-- Public read for the question bank, daily mapping, and country stats
drop policy if exists "questions readable" on public.questions;
create policy "questions readable" on public.questions for select using (true);

drop policy if exists "daily readable" on public.daily_questions;
create policy "daily readable" on public.daily_questions for select using (true);

drop policy if exists "country_stats readable" on public.country_stats;
create policy "country_stats readable" on public.country_stats for select using (true);

-- Profiles: a user can read/update their own row
drop policy if exists "profiles self read" on public.profiles;
create policy "profiles self read" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles self upsert" on public.profiles;
create policy "profiles self upsert" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "profiles self update" on public.profiles;
create policy "profiles self update" on public.profiles
  for update using (auth.uid() = id);

-- Answers: a user can insert their own answer (once per day) and read their own
-- and read aggregated stranger sentences via the API. Writes are usually performed
-- by the service-role API route which bypasses RLS for atomicity.
drop policy if exists "answers self read" on public.answers;
create policy "answers self read" on public.answers
  for select using (auth.uid() = user_id);

drop policy if exists "answers self insert" on public.answers;
create policy "answers self insert" on public.answers
  for insert with check (auth.uid() = user_id);

-- Pairings: a user can read their own pairing.
drop policy if exists "pairings self read" on public.pairings;
create policy "pairings self read" on public.pairings
  for select using (auth.uid() = user_id);
