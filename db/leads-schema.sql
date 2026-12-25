-- Enquiries from /rastezh, /start and /kompanii. Written only by the server (service role key);
-- read only by the owner in the Supabase dashboard. RLS is on with no policies, so anon keys see nothing.
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  page text not null check (page in ('/rastezh', '/start', '/kompanii')),
  answers jsonb not null default '{}',
  score text not null check (score in ('green', 'yellow', 'red')),
  recommendation text check (recommendation in ('project', 'monthly', 'consult')),
  name text not null,
  email text,
  work_email text,
  phone text,
  company_or_site text,
  company text,
  job_title text,
  consent_privacy_at timestamptz not null,
  consent_marketing boolean not null default false,
  utm_source text,
  utm_campaign text,
  utm_content text,
  status text not null default 'new',
  environment text not null default 'staging'
);
alter table public.leads enable row level security;

-- Retention (proposal from the brief, 12 months): schedule with pg_cron once confirmed.
-- delete from public.leads where created_at < now() - interval '12 months' and status = 'new';
