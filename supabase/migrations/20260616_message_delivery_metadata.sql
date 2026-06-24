alter table if exists public.message_deliveries
  add column if not exists provider text,
  add column if not exists error_message text,
  add column if not exists recipient_line_user_id text;

create index if not exists message_deliveries_check_in_job_idx
  on public.message_deliveries (check_in_job_id, delivery_type, created_at desc);
