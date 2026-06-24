create extension if not exists pgcrypto;

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  line_user_id text not null unique,
  display_name text not null,
  picture_url text,
  prefecture text,
  city text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.follow_relationships (
  id uuid primary key default gen_random_uuid(),
  follower_user_id uuid not null references public.users(id) on delete cascade,
  target_user_id uuid not null references public.users(id) on delete cascade,
  relationship_label text not null,
  daily_check_time text not null,
  reminder_delay_minutes integer not null default 30,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint follow_relationships_unique_pair unique (follower_user_id, target_user_id)
);

create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  inviter_user_id uuid not null references public.users(id) on delete cascade,
  invitee_line_user_id text,
  follow_relationship_id uuid references public.follow_relationships(id) on delete set null,
  token text not null unique,
  status text not null default 'pending',
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.check_in_jobs (
  id uuid primary key default gen_random_uuid(),
  follow_relationship_id uuid not null references public.follow_relationships(id) on delete cascade,
  source text not null,
  scheduled_at timestamptz not null,
  sent_at timestamptz,
  status text not null default 'scheduled',
  created_at timestamptz not null default now()
);

create table if not exists public.check_in_responses (
  id uuid primary key default gen_random_uuid(),
  check_in_job_id uuid not null references public.check_in_jobs(id) on delete cascade,
  response_status text not null,
  responded_at timestamptz not null,
  response_channel text not null default 'line_message',
  created_at timestamptz not null default now()
);

create table if not exists public.message_deliveries (
  id uuid primary key default gen_random_uuid(),
  check_in_job_id uuid references public.check_in_jobs(id) on delete cascade,
  delivery_type text not null,
  delivery_status text not null default 'pending',
  delivered_at timestamptz,
  provider_message_id text,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references public.users(id) on delete set null,
  event_type text not null,
  resource_type text not null,
  resource_id text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists follow_relationships_follower_idx
  on public.follow_relationships (follower_user_id);

create index if not exists invitations_inviter_idx
  on public.invitations (inviter_user_id);

create index if not exists check_in_jobs_relationship_idx
  on public.check_in_jobs (follow_relationship_id, scheduled_at desc);

create index if not exists check_in_responses_job_idx
  on public.check_in_responses (check_in_job_id);
