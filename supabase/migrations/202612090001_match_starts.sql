create table public.ninja_match_starts (
  id bigint generated always as identity primary key,
  started_at timestamptz not null default now()
);
alter table public.ninja_match_starts enable row level security;
revoke all on public.ninja_match_starts from anon, authenticated;
grant insert on public.ninja_match_starts to service_role;
