-- DraftRex initial schema
create extension if not exists "pgcrypto";

-- Profiles (1:1 with auth.users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Clients
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  industry text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index clients_user_id_idx on public.clients(user_id);

-- Writing samples (paste-only MVP)
create table public.writing_samples (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text,
  content text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index writing_samples_client_id_idx on public.writing_samples(client_id);

-- Cached voice profile (1 active per client for MVP)
create table public.voice_profiles (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null unique references public.clients(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  profile_json jsonb not null,
  model_used text,
  analyzed_at timestamptz not null default now(),
  sample_count int not null default 0
);
create index voice_profiles_user_id_idx on public.voice_profiles(user_id);

-- Rewrite history
create table public.rewrite_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  input_text text not null,
  output_text text not null,
  created_at timestamptz not null default now()
);
create index rewrite_history_user_id_idx on public.rewrite_history(user_id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- updated_at helper
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger clients_updated_at before update on public.clients
  for each row execute procedure public.set_updated_at();

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.writing_samples enable row level security;
alter table public.voice_profiles enable row level security;
alter table public.rewrite_history enable row level security;

create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);

create policy "clients_all_own" on public.clients for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "samples_all_own" on public.writing_samples for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "voice_all_own" on public.voice_profiles for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "history_all_own" on public.rewrite_history for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
