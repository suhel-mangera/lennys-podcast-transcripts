-- supabase/migrations/001_initial.sql
-- Core schema for Disagreement Engine

-- Enable required extensions (gen_random_uuid is built into Postgres 13+)

-- ============================================
-- GUESTS TABLE
-- ============================================
create table public.guests (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  title text,
  company text,
  company_context jsonb default '{}',
  twitter text,
  linkedin text,
  image_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index guests_slug_idx on public.guests(slug);

-- ============================================
-- EPISODES TABLE
-- ============================================
create table public.episodes (
  id uuid primary key default gen_random_uuid(),
  guest_id uuid references public.guests(id) on delete cascade,
  title text not null,
  youtube_url text,
  youtube_id text unique,
  description text,
  recorded_date date,
  duration_seconds int,
  view_count int,
  transcript text,
  file_sha text,
  processed boolean default false,
  gemini_indexed boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index episodes_guest_idx on public.episodes(guest_id);
create index episodes_youtube_idx on public.episodes(youtube_id);
create index episodes_processed_idx on public.episodes(processed);

-- ============================================
-- TOPICS TABLE (Flexible Taxonomy)
-- ============================================
create table public.topics (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  category text not null,
  description text,
  is_suggested boolean default false,
  is_approved boolean default true,
  parent_slug text references public.topics(slug),
  aliases text[] default '{}',
  position_count int default 0,
  disagreement_count int default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index topics_category_idx on public.topics(category);
create index topics_suggested_idx on public.topics(is_suggested) where is_suggested = true;
create index topics_approved_idx on public.topics(is_approved);

-- ============================================
-- POSITIONS TABLE
-- ============================================
create table public.positions (
  id uuid primary key default gen_random_uuid(),
  episode_id uuid references public.episodes(id) on delete cascade,
  guest_id uuid references public.guests(id) on delete cascade,
  topic_slug text references public.topics(slug),
  claim text not null,
  reasoning text,
  quote text,
  context_tags text[] default '{}',
  suggested_topics text[] default '{}',
  confidence int check (confidence between 1 and 5),
  transcript_chunk text,
  timestamp_seconds int,
  created_at timestamptz default now()
);

create index positions_episode_idx on public.positions(episode_id);
create index positions_guest_idx on public.positions(guest_id);
create index positions_topic_idx on public.positions(topic_slug);
create index positions_tags_idx on public.positions using gin(context_tags);

-- ============================================
-- DISAGREEMENTS TABLE
-- ============================================
create table public.disagreements (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  topic_slug text references public.topics(slug),
  subtitle text,
  side_a_label text not null,
  side_a_position_ids uuid[] default '{}',
  side_b_label text not null,
  side_b_position_ids uuid[] default '{}',
  why_they_disagree text,
  reconciliation text,
  context_factors jsonb default '{}',
  status text default 'draft' check (status in ('draft', 'review', 'published')),
  featured boolean default false,
  view_count int default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index disagreements_topic_idx on public.disagreements(topic_slug);
create index disagreements_status_idx on public.disagreements(status);
create index disagreements_featured_idx on public.disagreements(featured) where featured = true;

-- ============================================
-- CONTEXT PROFILES (Analytics)
-- ============================================
create table public.context_profiles (
  id uuid primary key default gen_random_uuid(),
  session_id text,
  company_stage text,
  company_size text,
  product_type text,
  market text,
  role text,
  challenge text,
  created_at timestamptz default now()
);

-- ============================================
-- UPDATE TIMESTAMP TRIGGER
-- ============================================
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger guests_updated_at before update on public.guests
  for each row execute function update_updated_at();

create trigger episodes_updated_at before update on public.episodes
  for each row execute function update_updated_at();

create trigger topics_updated_at before update on public.topics
  for each row execute function update_updated_at();

create trigger disagreements_updated_at before update on public.disagreements
  for each row execute function update_updated_at();

-- ============================================
-- SEED TOPICS TAXONOMY
-- ============================================
insert into public.topics (slug, name, category, description) values
  ('product-strategy', 'Product Strategy', 'strategy', 'How to think about product direction and roadmap'),
  ('market-positioning', 'Market Positioning', 'strategy', 'Competitive positioning and market approach'),
  ('vision-mission', 'Vision & Mission', 'strategy', 'Setting and communicating company direction'),
  ('pricing-strategy', 'Pricing Strategy', 'growth', 'Freemium, free trial, pricing models'),
  ('plg-vs-sales', 'PLG vs Sales-Led', 'growth', 'Go-to-market motion decisions'),
  ('customer-acquisition', 'Customer Acquisition', 'growth', 'Early customer and growth tactics'),
  ('expansion-retention', 'Expansion & Retention', 'growth', 'Growing revenue from existing customers'),
  ('feature-prioritization', 'Feature Prioritization', 'product', 'How to decide what to build'),
  ('speed-vs-quality', 'Speed vs Quality', 'product', 'Shipping velocity tradeoffs'),
  ('user-research', 'User Research', 'product', 'How much and what kind'),
  ('technical-debt', 'Technical Debt', 'product', 'When to pay it down'),
  ('hiring-strategy', 'Hiring Strategy', 'org', 'Who to hire and when'),
  ('specialists-vs-generalists', 'Specialists vs Generalists', 'org', 'Team composition decisions'),
  ('remote-vs-office', 'Remote vs Office', 'org', 'Work location policies'),
  ('team-structure', 'Team Structure', 'org', 'How to organize teams'),
  ('planning-process', 'Planning Process', 'execution', 'OKRs, roadmaps, planning cadence'),
  ('decision-making', 'Decision Making', 'execution', 'How decisions get made'),
  ('metrics-kpis', 'Metrics & KPIs', 'execution', 'What to measure and how'),
  ('leadership-style', 'Leadership Style', 'leadership', 'Founder mode vs manager mode'),
  ('culture-building', 'Culture Building', 'leadership', 'How to build and maintain culture'),
  ('transparency', 'Transparency', 'leadership', 'How much to share with team');
