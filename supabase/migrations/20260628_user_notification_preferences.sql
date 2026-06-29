alter table if exists public.users
  add column if not exists notify_on_safe_response boolean not null default false;
