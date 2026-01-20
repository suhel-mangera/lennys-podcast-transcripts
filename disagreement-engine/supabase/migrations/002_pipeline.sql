-- supabase/migrations/002_pipeline.sql
-- Pipeline job queue and sync tracking

-- ============================================
-- PROCESSING JOBS TABLE
-- ============================================
create table public.processing_jobs (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('ingest', 'extract', 'detect', 'analyze', 'index-gemini')),
  episode_id uuid references public.episodes(id) on delete cascade,
  payload jsonb default '{}',
  job_key text generated always as (
    type || ':' || coalesce(episode_id::text, payload->>'topic_slug', payload->>'path')
  ) stored,
  status text not null default 'pending' 
    check (status in ('pending', 'processing', 'completed', 'failed', 'retrying')),
  attempts int not null default 0,
  max_attempts int not null default 3,
  result jsonb,
  error text,
  started_at timestamptz,
  completed_at timestamptz,
  next_retry_at timestamptz,
  created_at timestamptz default now(),
  unique(job_key)
);

create index jobs_status_idx on public.processing_jobs(status);
create index jobs_type_status_idx on public.processing_jobs(type, status);
create index jobs_retry_idx on public.processing_jobs(next_retry_at) where status = 'retrying';
create index jobs_job_key_idx on public.processing_jobs(job_key);

-- ============================================
-- SYNC RUNS TABLE
-- ============================================
create table public.sync_runs (
  id uuid primary key default gen_random_uuid(),
  started_at timestamptz default now(),
  completed_at timestamptz,
  status text not null default 'running' 
    check (status in ('running', 'completed', 'failed')),
  commit_sha text,
  episodes_found int default 0,
  episodes_new int default 0,
  episodes_updated int default 0,
  episodes_processed int default 0,
  errors jsonb default '[]',
  created_at timestamptz default now()
);

-- ============================================
-- HELPER VIEWS
-- ============================================

create or replace view job_status_summary as
select 
  type,
  status,
  count(*) as count
from public.processing_jobs
group by type, status
order by type, status;

create or replace view pipeline_progress as
select
  (select count(*) from public.episodes) as total_episodes,
  (select count(*) from public.episodes where processed = true) as processed_episodes,
  (select count(*) from public.episodes where gemini_indexed = true) as indexed_episodes,
  (select count(*) from public.positions) as total_positions,
  (select count(*) from public.disagreements) as total_disagreements,
  (select count(*) from public.disagreements where status = 'published') as published_disagreements;

create or replace view admin_pending_reviews as
select 
  d.id,
  d.slug,
  d.title,
  d.topic_slug,
  d.status,
  d.created_at,
  array_length(d.side_a_position_ids, 1) as side_a_count,
  array_length(d.side_b_position_ids, 1) as side_b_count
from public.disagreements d
where d.status in ('draft', 'review')
order by d.created_at desc;

create or replace view admin_suggested_topics as
select 
  t.slug,
  t.name,
  t.category,
  t.position_count,
  t.created_at
from public.topics t
where t.is_suggested = true and t.is_approved = false
order by t.position_count desc;
