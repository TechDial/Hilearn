-- ==========================================
-- HiLearn Study Planner - Supabase Schema Setup
-- ==========================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. Profiles Table (1:1 mapping with auth.users)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  user_name text,
  start_date date not null default current_date,
  end_date date not null,
  daily_subject_limit integer not null default 3,
  study_days integer[] not null default array[1,2,3,4,5],
  review_any_day boolean not null default true,
  language text not null default 'en',
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Subjects Table
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null,
  name text not null,
  color text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. Sessions Table
create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null,
  subject_id uuid references public.subjects on delete cascade not null,
  topic text,
  type text check (type in ('theory', 'questions')),
  date date not null default current_date,
  duration integer,
  stats jsonb, -- { total: number, correct: number }
  notes text,
  tags text[] not null default '{}',
  associated_review_ids uuid[] not null default '{}',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. Reviews Table
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null,
  subject_id uuid references public.subjects on delete cascade not null,
  session_id text not null, -- Links back to sessions (custom string or UUID)
  status text not null check (status in ('pending', 'completed', 'skipped')),
  original_date date not null,
  actual_date date,
  title text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 5. Frequency Rules Table
create table if not exists public.weight_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null,
  subject_id uuid references public.subjects on delete cascade not null,
  frequency text not null,
  start_date date not null,
  end_date date not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 6. Pause Intervals Table
create table if not exists public.pause_intervals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null,
  subject_id uuid references public.subjects on delete cascade not null,
  reason text,
  strategy text not null,
  start_date date not null,
  end_date date not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ==========================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==========================================

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.sessions enable row level security;
alter table public.reviews enable row level security;
alter table public.weight_rules enable row level security;
alter table public.pause_intervals enable row level security;

-- Policies for Profiles
create policy "Users can view their own profile" on public.profiles
  for select using (auth.uid() = id);
create policy "Users can insert their own profile" on public.profiles
  for insert with check (auth.uid() = id);
create policy "Users can update their own profile" on public.profiles
  for update using (auth.uid() = id);

-- Policies for Subjects
create policy "Users can modify their own subjects" on public.subjects
  for all using (auth.uid() = user_id);

-- Policies for Sessions
create policy "Users can modify their own sessions" on public.sessions
  for all using (auth.uid() = user_id);

-- Policies for Reviews
create policy "Users can modify their own reviews" on public.reviews
  for all using (auth.uid() = user_id);

-- Policies for Weight Rules
create policy "Users can modify their own weight_rules" on public.weight_rules
  for all using (auth.uid() = user_id);

-- Policies for Pause Intervals
create policy "Users can modify their own pause_intervals" on public.pause_intervals
  for all using (auth.uid() = user_id);

-- ==========================================
-- AUTOMATIC PROFILE CREATION TRIGGER
-- ==========================================

-- Create profile row automatically when a new user signs up
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, user_name, start_date, end_date, language)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'user_name', 'Student'),
    current_date,
    (current_date + interval '1 year')::date,
    coalesce(new.raw_user_meta_data->>'language', 'en')
  );
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
