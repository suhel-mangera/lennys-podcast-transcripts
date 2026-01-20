# Disagreement Engine - Complete Implementation Specification

> A tool that surfaces, categorizes, and contextualizes contradictory advice from Lenny's Podcast guests, helping users understand WHEN and WHY different approaches work.

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Architecture](#2-architecture)
3. [Tech Stack](#3-tech-stack)
4. [Project Structure](#4-project-structure)
5. [Database Schema](#5-database-schema)
6. [Pipeline Architecture](#6-pipeline-architecture)
7. [Google File Search Integration](#7-google-file-search-integration)
8. [Frontend Implementation](#8-frontend-implementation)
9. [Admin Dashboard](#9-admin-dashboard)
10. [Deployment & Automation](#10-deployment--automation)
11. [Development Workflow](#11-development-workflow)
12. [Cost Estimates](#12-cost-estimates)

---

## 1. Project Overview

### 1.1 Problem Statement

Tech advice is context-dependent, but it's presented as universal truth. When 284 world-class operators give conflicting advice, most people don't know which to follow. The disagreements ARE the insight.

### 1.2 Solution

A system that:
- Extracts positions/advice from all Lenny's Podcast transcripts
- Identifies where world-class experts contradict each other
- Provides context-aware recommendations based on user's situation
- Helps users understand WHEN and WHY different approaches work

### 1.3 Data Source

- GitHub repo: `https://github.com/ChatPRD/lennys-podcast-transcripts`
- 284 transcripts with YAML frontmatter metadata
- Updates weekly with new episodes

### 1.4 Key Features

1. **Disagreement Catalog**: Browse disagreements by topic
2. **Context Matching**: Get personalized recommendations based on your situation
3. **Position Extraction**: Structured extraction of guest positions/advice
4. **Semantic Search**: Find all positions on any topic via Google File Search

---

## 2. Architecture

```
┌─────────────────────────────────────────────────────────────┐
│  Frontend: SvelteKit + TypeScript                           │
│  ├─ Hosted on Vercel                                        │
│  ├─ Tailwind CSS for styling                                │
│  ├─ Auto-generated TypeScript types from Supabase           │
│  ├─ Error boundaries + loading skeletons                    │
│  └─ Server-side rendering for SEO                           │
├─────────────────────────────────────────────────────────────┤
│  Backend: Supabase                                          │
│  ├─ PostgreSQL database                                     │
│  ├─ Row Level Security (future)                             │
│  └─ Edge Functions for API routes                           │
├─────────────────────────────────────────────────────────────┤
│  Semantic Search: Google File Search (ONLY)                 │
│  ├─ All transcripts indexed in FileSearchStore              │
│  ├─ Automatic chunking and embedding                        │
│  ├─ $0.15 per 1M tokens (one-time indexing)                 │
│  └─ Query for topic discovery                               │
├─────────────────────────────────────────────────────────────┤
│  AI Layer: Gemini Flash 3                                   │
│  ├─ Position extraction with structured outputs             │
│  ├─ Disagreement detection with Zod validation              │
│  ├─ File Search queries, semantic retrieval                 │
│  └─ Context matching and analysis generation                │
├─────────────────────────────────────────────────────────────┤
│  Pipeline: TypeScript + Bun                                 │
│  ├─ CLI for local development                               │
│  ├─ Prompts loaded from versioned files                     │
│  ├─ Parallel processing with concurrency control            │
│  ├─ Job queue with retry logic                              │
│  └─ GitHub Actions for weekly automation                    │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. Tech Stack

### 3.1 Core Technologies

| Layer | Technology | Rationale |
|-------|------------|-----------|
| Frontend | SvelteKit | Fast, elegant DX, great with Cursor |
| Styling | Tailwind CSS | Utility-first, rapid prototyping |
| Database | Supabase (PostgreSQL) | Managed, generous free tier |
| Hosting | Vercel | Zero-config SvelteKit deployment |
| Runtime | Bun | Fast TypeScript execution for pipeline |
| AI (All) | Gemini Flash 3 | Cost-effective, structured outputs, File Search |
| Semantic Search | Google File Search | Managed RAG, automatic chunking |
| Validation | Zod | Runtime type validation for LLM outputs |

### 3.2 Key Dependencies

```json
{
  "dependencies": {
    "@supabase/supabase-js": "^2.x",
    "@google/genai": "^0.x",
    "@octokit/rest": "^20.x",
    "p-limit": "^5.x",
    "yaml": "^2.x",
    "marked": "^12.x",
    "commander": "^12.x",
    "zod": "^3.x"
  },
  "devDependencies": {
    "typescript": "^5.x",
    "@types/bun": "latest",
    "supabase": "^1.x"
  }
}
```

### 3.3 Type Generation

```bash
# Generate TypeScript types from Supabase schema
bunx supabase gen types typescript --project-id your-project-id > apps/web/src/lib/types/database.ts
```

---

## 4. Project Structure

```
disagreement-engine/
├── apps/
│   └── web/                          # SvelteKit application
│       ├── src/
│       │   ├── routes/
│       │   │   ├── +page.svelte              # Homepage
│       │   │   ├── +layout.svelte            # Global layout with error boundary
│       │   │   ├── +error.svelte             # Global error page
│       │   │   ├── topic/
│       │   │   │   └── [slug]/
│       │   │   │       └── +page.svelte      # Topic listing
│       │   │   ├── d/
│       │   │   │   └── [slug]/
│       │   │   │       ├── +page.svelte      # Disagreement detail
│       │   │   │       └── +page.server.ts   # Data loading
│       │   │   ├── context/
│       │   │   │   └── +page.svelte          # Context input flow
│       │   │   ├── admin/
│       │   │   │   ├── +page.svelte          # Admin dashboard
│       │   │   │   ├── +page.server.ts       # Admin data loading
│       │   │   │   ├── disagreements/
│       │   │   │   │   └── [id]/
│       │   │   │   │       ├── +page.svelte  # Edit disagreement
│       │   │   │   │       └── +page.server.ts
│       │   │   │   └── topics/
│       │   │   │       └── +page.svelte      # Manage topics
│       │   │   └── api/
│       │   │       ├── match/
│       │   │       │   └── +server.ts        # Context matching API (rate limited)
│       │   │       └── admin/
│       │   │           ├── publish/
│       │   │           │   └── +server.ts    # Publish disagreement
│       │   │           └── topics/
│       │   │               └── +server.ts    # Manage topics API
│       │   ├── lib/
│       │   │   ├── components/
│       │   │   │   ├── DisagreementCard.svelte
│       │   │   │   ├── GuestPosition.svelte
│       │   │   │   ├── ContextMatcher.svelte
│       │   │   │   ├── TopicNav.svelte
│       │   │   │   ├── ShareButton.svelte
│       │   │   │   ├── LoadingSkeleton.svelte  # Loading states
│       │   │   │   └── ErrorBoundary.svelte    # Error handling
│       │   │   ├── stores/
│       │   │   │   └── context.ts            # User context store
│       │   │   ├── server/
│       │   │   │   ├── db.ts                 # Supabase client
│       │   │   │   └── ratelimit.ts          # Rate limiting utility
│       │   │   └── types/
│       │   │       └── database.ts           # Auto-generated from Supabase
│       │   └── app.css                       # Tailwind imports
│       ├── static/
│       │   └── favicon.png
│       ├── svelte.config.js
│       ├── tailwind.config.js
│       ├── vite.config.ts
│       └── package.json
│
├── pipeline/                         # Data extraction pipeline
│   ├── src/
│   │   ├── cli.ts                            # CLI entry point
│   │   ├── sync.ts                           # GitHub sync logic
│   │   ├── lib/
│   │   │   ├── runner.ts                     # Job runner
│   │   │   ├── logger.ts                     # Logging utility
│   │   │   ├── gemini.ts                     # Google File Search + Gemini client
│   │   │   ├── prompts.ts                    # Prompt loader utility
│   │   │   ├── schemas.ts                    # Zod schemas for LLM outputs
│   │   │   └── types.ts                      # Pipeline types
│   │   └── processors/
│   │       ├── ingest.ts                     # Transcript ingestion
│   │       ├── extract.ts                    # Position extraction (Gemini + structured)
│   │       ├── detect.ts                     # Disagreement detection
│   │       ├── analyze.ts                    # Analysis generation
│   │       └── index-gemini.ts               # File Search indexing
│   ├── prompts/                              # Versioned prompt files
│   │   ├── extract-positions.md              # Extraction prompt (v1)
│   │   ├── detect-disagreements.md           # Detection prompt (v1)
│   │   ├── generate-analysis.md              # Analysis prompt (v1)
│   │   └── context-matching.md               # Context matching prompt (v1)
│   └── package.json
│
├── supabase/
│   ├── migrations/
│   │   ├── 001_initial.sql                   # Core schema
│   │   ├── 002_pipeline.sql                  # Job queue schema
│   │   └── 003_functions.sql                 # RPC functions
│   ├── functions/                            # Edge functions (optional)
│   └── config.toml
│
├── .github/
│   └── workflows/
│       └── weekly-sync.yml                   # Weekly automation
│
├── .env.example
├── .gitignore
├── package.json                      # Root package.json (workspaces)
├── turbo.json                        # Monorepo config (optional)
└── README.md
```

---

## 5. Database Schema

### 5.1 Core Schema (001_initial.sql)

```sql
-- supabase/migrations/001_initial.sql

-- Enable required extensions
create extension if not exists "uuid-ossp";

-- ============================================
-- GUESTS TABLE
-- ============================================
create table public.guests (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  slug text unique not null,
  title text,
  company text,
  company_context jsonb default '{}',  -- {stage, size, market} at episode time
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
  id uuid primary key default uuid_generate_v4(),
  guest_id uuid references public.guests(id) on delete cascade,
  title text not null,
  youtube_url text,
  youtube_id text unique,
  description text,
  recorded_date date,
  duration_seconds int,
  view_count int,
  transcript text,
  file_sha text,  -- Git SHA for change detection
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
-- Topics can be seeded or created dynamically by LLM
create table public.topics (
  id uuid primary key default uuid_generate_v4(),
  slug text unique not null,
  name text not null,
  category text not null,  -- 'strategy', 'growth', 'product', 'org', 'execution', 'leadership', 'other'
  description text,
  is_suggested boolean default false,  -- true if LLM-suggested (needs review)
  is_approved boolean default true,    -- false until admin approves suggested topics
  parent_slug text references public.topics(slug),  -- for topic hierarchy
  aliases text[] default '{}',         -- alternative names for matching
  position_count int default 0,
  disagreement_count int default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index topics_category_idx on public.topics(category);
create index topics_suggested_idx on public.topics(is_suggested) where is_suggested = true;
create index topics_approved_idx on public.topics(is_approved);

-- ============================================
-- POSITIONS TABLE (Extracted advice/claims)
-- ============================================
create table public.positions (
  id uuid primary key default uuid_generate_v4(),
  episode_id uuid references public.episodes(id) on delete cascade,
  guest_id uuid references public.guests(id) on delete cascade,
  topic_slug text references public.topics(slug),
  
  -- Core content
  claim text not null,           -- The core position/advice
  reasoning text,                -- Why they believe this
  quote text,                    -- Verbatim quote for display
  
  -- Flexible tagging (LLM can suggest any tags)
  context_tags text[] default '{}',  -- ['series-a', 'b2b', 'saas']
  suggested_topics text[] default '{}',  -- LLM-suggested topic slugs (before normalization)
  confidence int check (confidence between 1 and 5),
  
  -- Metadata
  transcript_chunk text,
  timestamp_seconds int,
  created_at timestamptz default now()
);

create index positions_episode_idx on public.positions(episode_id);
create index positions_guest_idx on public.positions(guest_id);
create index positions_topic_idx on public.positions(topic_slug);
create index positions_tags_idx on public.positions using gin(context_tags);

-- ============================================
-- DISAGREEMENTS TABLE (Core product)
-- ============================================
create table public.disagreements (
  id uuid primary key default uuid_generate_v4(),
  slug text unique not null,
  
  -- Content
  title text not null,           -- "Should you hire specialists early?"
  topic_slug text references public.topics(slug),
  subtitle text,
  
  -- Positions (arrays of position IDs per side)
  side_a_label text not null,    -- "For Specialists"
  side_a_position_ids uuid[] default '{}',
  side_b_label text not null,    -- "For Generalists"
  side_b_position_ids uuid[] default '{}',
  
  -- Analysis (markdown)
  why_they_disagree text,
  reconciliation text,           -- When each side is right
  context_factors jsonb default '{}',  -- Key decision variables
  
  -- Metadata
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
-- CONTEXT PROFILES (For analytics)
-- ============================================
create table public.context_profiles (
  id uuid primary key default uuid_generate_v4(),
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
-- HELPER FUNCTIONS
-- ============================================

-- Update timestamp trigger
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

create trigger disagreements_updated_at before update on public.disagreements
  for each row execute function update_updated_at();

-- ============================================
-- SEED TOPICS TAXONOMY
-- ============================================
insert into public.topics (slug, name, category, description) values
  -- Strategy & Vision
  ('product-strategy', 'Product Strategy', 'strategy', 'How to think about product direction and roadmap'),
  ('market-positioning', 'Market Positioning', 'strategy', 'Competitive positioning and market approach'),
  ('vision-mission', 'Vision & Mission', 'strategy', 'Setting and communicating company direction'),
  
  -- Growth & GTM
  ('pricing-strategy', 'Pricing Strategy', 'growth', 'Freemium, free trial, pricing models'),
  ('plg-vs-sales', 'PLG vs Sales-Led', 'growth', 'Go-to-market motion decisions'),
  ('customer-acquisition', 'Customer Acquisition', 'growth', 'Early customer and growth tactics'),
  ('expansion-retention', 'Expansion & Retention', 'growth', 'Growing revenue from existing customers'),
  
  -- Product Development
  ('feature-prioritization', 'Feature Prioritization', 'product', 'How to decide what to build'),
  ('speed-vs-quality', 'Speed vs Quality', 'product', 'Shipping velocity tradeoffs'),
  ('user-research', 'User Research', 'product', 'How much and what kind'),
  ('technical-debt', 'Technical Debt', 'product', 'When to pay it down'),
  
  -- Organization & People
  ('hiring-strategy', 'Hiring Strategy', 'org', 'Who to hire and when'),
  ('specialists-vs-generalists', 'Specialists vs Generalists', 'org', 'Team composition decisions'),
  ('remote-vs-office', 'Remote vs Office', 'org', 'Work location policies'),
  ('team-structure', 'Team Structure', 'org', 'How to organize teams'),
  
  -- Execution & Process
  ('planning-process', 'Planning Process', 'execution', 'OKRs, roadmaps, planning cadence'),
  ('decision-making', 'Decision Making', 'execution', 'How decisions get made'),
  ('metrics-kpis', 'Metrics & KPIs', 'execution', 'What to measure and how'),
  
  -- Leadership & Culture
  ('leadership-style', 'Leadership Style', 'leadership', 'Founder mode vs manager mode'),
  ('culture-building', 'Culture Building', 'leadership', 'How to build and maintain culture'),
  ('transparency', 'Transparency', 'leadership', 'How much to share with team');
```

### 5.2 Pipeline Schema (002_pipeline.sql)

```sql
-- supabase/migrations/002_pipeline.sql

-- ============================================
-- PROCESSING JOBS TABLE (Job Queue)
-- ============================================
create table public.processing_jobs (
  id uuid primary key default uuid_generate_v4(),
  
  -- Job definition
  type text not null check (type in ('ingest', 'extract', 'detect', 'analyze', 'index-gemini')),
  episode_id uuid references public.episodes(id) on delete cascade,
  payload jsonb default '{}',
  
  -- Unique job key: combines type + episode_id OR type + topic_slug for detect jobs
  -- This solves the issue where detect jobs don't have episode_id
  job_key text generated always as (
    type || ':' || coalesce(episode_id::text, payload->>'topic_slug', payload->>'path')
  ) stored,
  
  -- State
  status text not null default 'pending' 
    check (status in ('pending', 'processing', 'completed', 'failed', 'retrying')),
  attempts int not null default 0,
  max_attempts int not null default 3,
  
  -- Results
  result jsonb,
  error text,
  
  -- Timing
  started_at timestamptz,
  completed_at timestamptz,
  next_retry_at timestamptz,
  created_at timestamptz default now(),
  
  -- Prevent duplicate jobs using computed job_key
  unique(job_key)
);

create index jobs_status_idx on public.processing_jobs(status);
create index jobs_type_status_idx on public.processing_jobs(type, status);
create index jobs_retry_idx on public.processing_jobs(next_retry_at) 
  where status = 'retrying';
create index jobs_job_key_idx on public.processing_jobs(job_key);

-- ============================================
-- SYNC RUNS TABLE (Track weekly syncs)
-- ============================================
create table public.sync_runs (
  id uuid primary key default uuid_generate_v4(),
  started_at timestamptz default now(),
  completed_at timestamptz,
  status text not null default 'running' 
    check (status in ('running', 'completed', 'failed')),
  
  -- Stats
  commit_sha text,
  episodes_found int default 0,
  episodes_new int default 0,
  episodes_updated int default 0,
  episodes_processed int default 0,
  
  -- Errors
  errors jsonb default '[]',
  
  created_at timestamptz default now()
);

-- ============================================
-- HELPER VIEWS
-- ============================================

-- Job status summary
create or replace view job_status_summary as
select 
  type,
  status,
  count(*) as count
from public.processing_jobs
group by type, status
order by type, status;

-- Pipeline progress
create or replace view pipeline_progress as
select
  (select count(*) from public.episodes) as total_episodes,
  (select count(*) from public.episodes where processed = true) as processed_episodes,
  (select count(*) from public.episodes where gemini_indexed = true) as indexed_episodes,
  (select count(*) from public.positions) as total_positions,
  (select count(*) from public.disagreements) as total_disagreements,
  (select count(*) from public.disagreements where status = 'published') as published_disagreements;

-- Admin view: Pending reviews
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

-- Admin view: Suggested topics needing approval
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
```

### 5.3 RPC Functions (003_functions.sql)

```sql
-- supabase/migrations/003_functions.sql

-- ============================================
-- TOPIC MANAGEMENT FUNCTIONS
-- ============================================

-- Increment topic position count
create or replace function increment_topic_position_count(
  topic_slug_param text, 
  amount_param int default 1
)
returns void as $$
begin
  update public.topics 
  set position_count = position_count + amount_param,
      updated_at = now()
  where slug = topic_slug_param;
end;
$$ language plpgsql;

-- Update topic disagreement count (recalculates from disagreements table)
create or replace function update_topic_disagreement_count(topic_slug_param text)
returns void as $$
begin
  update public.topics 
  set disagreement_count = (
    select count(*) 
    from public.disagreements 
    where topic_slug = topic_slug_param
  ),
  updated_at = now()
  where slug = topic_slug_param;
end;
$$ language plpgsql;

-- Create or get topic (for flexible tagging)
-- Returns existing topic or creates a suggested one
create or replace function get_or_create_topic(
  slug_param text,
  name_param text default null,
  category_param text default 'other'
)
returns text as $$
declare
  existing_slug text;
  clean_slug text;
begin
  -- Normalize the slug
  clean_slug := lower(regexp_replace(slug_param, '[^a-z0-9-]', '-', 'g'));
  clean_slug := regexp_replace(clean_slug, '-+', '-', 'g');
  clean_slug := trim(both '-' from clean_slug);
  
  -- Check if topic exists
  select slug into existing_slug
  from public.topics
  where slug = clean_slug
     or clean_slug = any(aliases);
  
  if existing_slug is not null then
    return existing_slug;
  end if;
  
  -- Create as suggested topic (needs admin approval)
  insert into public.topics (slug, name, category, is_suggested, is_approved)
  values (
    clean_slug,
    coalesce(name_param, initcap(replace(clean_slug, '-', ' '))),
    category_param,
    true,
    false
  )
  on conflict (slug) do nothing;
  
  return clean_slug;
end;
$$ language plpgsql;

-- Merge topics (admin function)
create or replace function merge_topics(
  source_slug text,
  target_slug text
)
returns void as $$
begin
  -- Update all positions to use target topic
  update public.positions
  set topic_slug = target_slug
  where topic_slug = source_slug;
  
  -- Update disagreements
  update public.disagreements
  set topic_slug = target_slug
  where topic_slug = source_slug;
  
  -- Add source as alias to target
  update public.topics
  set aliases = array_append(aliases, source_slug)
  where slug = target_slug;
  
  -- Delete source topic
  delete from public.topics where slug = source_slug;
  
  -- Recalculate counts
  perform update_topic_disagreement_count(target_slug);
end;
$$ language plpgsql;

-- Approve suggested topic
create or replace function approve_topic(topic_slug_param text)
returns void as $$
begin
  update public.topics
  set is_approved = true,
      is_suggested = false,
      updated_at = now()
  where slug = topic_slug_param;
end;
$$ language plpgsql;

-- ============================================
-- ADMIN FUNCTIONS
-- ============================================

-- Publish disagreement
create or replace function publish_disagreement(disagreement_id_param uuid)
returns void as $$
begin
  update public.disagreements
  set status = 'published',
      updated_at = now()
  where id = disagreement_id_param;
end;
$$ language plpgsql;

-- Set disagreement to review
create or replace function set_disagreement_review(disagreement_id_param uuid)
returns void as $$
begin
  update public.disagreements
  set status = 'review',
      updated_at = now()
  where id = disagreement_id_param;
end;
$$ language plpgsql;

-- Unpublish disagreement
create or replace function unpublish_disagreement(disagreement_id_param uuid)
returns void as $$
begin
  update public.disagreements
  set status = 'draft',
      updated_at = now()
  where id = disagreement_id_param;
end;
$$ language plpgsql;

-- Feature/unfeature disagreement
create or replace function toggle_featured(disagreement_id_param uuid)
returns boolean as $$
declare
  new_featured boolean;
begin
  update public.disagreements
  set featured = not featured,
      updated_at = now()
  where id = disagreement_id_param
  returning featured into new_featured;
  
  return new_featured;
end;
$$ language plpgsql;
```

---

## 6. Pipeline Architecture

### 6.1 Core Types

```typescript
// pipeline/src/lib/types.ts

export type JobType = 'ingest' | 'extract' | 'detect' | 'analyze' | 'index-gemini';

export type JobStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'retrying';

export interface ProcessingJob {
  id: string;
  type: JobType;
  episode_id?: string;
  job_key: string;  // Computed unique key
  payload: Record<string, any>;
  status: JobStatus;
  attempts: number;
  max_attempts: number;
  result?: Record<string, any>;
  error?: string;
  started_at?: string;
  completed_at?: string;
  next_retry_at?: string;
  created_at: string;
}

export interface PipelineConfig {
  batchSize: number;          // Parallel job limit
  maxRetries: number;         // Max retry attempts
  retryDelayMs: number;       // Base delay for exponential backoff
  dryRun: boolean;            // Preview mode
  limit?: number;             // Process only N items
  promptsDir: string;         // Directory for prompt files
}

export interface PipelineContext {
  supabase: SupabaseClient;
  gemini: GeminiClient;
  config: PipelineConfig;
  logger: Logger;
}

export interface JobProcessor<T = any> {
  type: JobType;
  process: (job: ProcessingJob, ctx: PipelineContext) => Promise<T>;
  onSuccess?: (job: ProcessingJob, result: T, ctx: PipelineContext) => Promise<void>;
  onError?: (job: ProcessingJob, error: Error, ctx: PipelineContext) => Promise<void>;
}

export interface RunResult {
  processed: number;
  succeeded: number;
  failed: number;
  results?: PromiseSettledResult<void>[];
}
```

### 6.2 Zod Schemas for LLM Output Validation

```typescript
// pipeline/src/lib/schemas.ts

import { z } from 'zod';

// ============================================
// POSITION EXTRACTION SCHEMA
// ============================================

export const ExtractedPositionSchema = z.object({
  topic: z.string().describe('Topic slug or suggested new topic'),
  suggested_topic_name: z.string().optional().describe('Human-readable name if suggesting new topic'),
  claim: z.string().min(10).max(500).describe('Core position in one sentence'),
  reasoning: z.string().min(10).max(1000).describe('Why they hold this view'),
  quote: z.string().max(300).describe('Verbatim quote under 50 words'),
  context_tags: z.array(z.string()).describe('Applicability conditions'),
  confidence: z.number().int().min(1).max(5).describe('Conviction level 1-5')
});

export const ExtractionResponseSchema = z.object({
  positions: z.array(ExtractedPositionSchema),
  suggested_topics: z.array(z.object({
    slug: z.string(),
    name: z.string(),
    category: z.enum(['strategy', 'growth', 'product', 'org', 'execution', 'leadership', 'other'])
  })).optional()
});

export type ExtractedPosition = z.infer<typeof ExtractedPositionSchema>;
export type ExtractionResponse = z.infer<typeof ExtractionResponseSchema>;

// ============================================
// DISAGREEMENT DETECTION SCHEMA
// ============================================

export const DetectedDisagreementSchema = z.object({
  title: z.string().min(10).max(200).describe('Question framing the disagreement'),
  topic_slug: z.string(),
  side_a_label: z.string().max(50).describe('Short label for side A'),
  side_a_position_ids: z.array(z.string().uuid()),
  side_b_label: z.string().max(50).describe('Short label for side B'),
  side_b_position_ids: z.array(z.string().uuid()),
  why_they_disagree: z.string().min(100).describe('2-3 paragraphs explaining the tension'),
  reconciliation: z.string().min(100).describe('When each side is right'),
  context_factors: z.record(z.string()).describe('Key decision variables')
});

export const DetectionResponseSchema = z.object({
  disagreements: z.array(DetectedDisagreementSchema),
  no_disagreements_reason: z.string().optional()
});

export type DetectedDisagreement = z.infer<typeof DetectedDisagreementSchema>;
export type DetectionResponse = z.infer<typeof DetectionResponseSchema>;

// ============================================
// CONTEXT MATCHING SCHEMA
// ============================================

export const ContextMatchResponseSchema = z.object({
  recommendation: z.string().min(50).max(500),
  leaning: z.enum(['side_a', 'side_b', 'balanced']),
  confidence: z.number().min(0).max(1),
  key_factors: z.array(z.string()).max(3)
});

export type ContextMatchResponse = z.infer<typeof ContextMatchResponseSchema>;

// ============================================
// VALIDATION HELPER
// ============================================

export function validateLLMOutput<T>(
  schema: z.ZodSchema<T>,
  data: unknown,
  logger?: Logger
): T {
  const result = schema.safeParse(data);
  
  if (!result.success) {
    const errors = result.error.issues.map(i => `${i.path.join('.')}: ${i.message}`);
    logger?.warn('LLM output validation failed', { errors });
    throw new Error(`Invalid LLM output: ${errors.join(', ')}`);
  }
  
  return result.data;
}
```

### 6.3 Prompt Loader Utility

```typescript
// pipeline/src/lib/prompts.ts

import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

export class PromptLoader {
  private promptsDir: string;
  private cache: Map<string, string> = new Map();

  constructor(promptsDir: string) {
    this.promptsDir = promptsDir;
  }

  /**
   * Load a prompt template from file
   * Supports versioning: extract-positions.v2.md will be preferred over extract-positions.md
   */
  load(name: string, version?: string): string {
    const cacheKey = `${name}:${version || 'latest'}`;
    
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    // Try versioned file first
    const versionedPath = version 
      ? join(this.promptsDir, `${name}.v${version}.md`)
      : null;
    
    const defaultPath = join(this.promptsDir, `${name}.md`);

    let promptPath: string;
    if (versionedPath && existsSync(versionedPath)) {
      promptPath = versionedPath;
    } else if (existsSync(defaultPath)) {
      promptPath = defaultPath;
    } else {
      throw new Error(`Prompt not found: ${name} (looked in ${this.promptsDir})`);
    }

    const content = readFileSync(promptPath, 'utf-8');
    this.cache.set(cacheKey, content);
    
    return content;
  }

  /**
   * Load and interpolate a prompt with variables
   */
  render(name: string, variables: Record<string, string>, version?: string): string {
    let prompt = this.load(name, version);
    
    for (const [key, value] of Object.entries(variables)) {
      prompt = prompt.replace(new RegExp(`\\{${key}\\}`, 'g'), value);
    }
    
    return prompt;
  }

  /**
   * Clear the cache (useful for hot-reloading in dev)
   */
  clearCache(): void {
    this.cache.clear();
  }
}

// Singleton instance
let promptLoader: PromptLoader | null = null;

export function getPromptLoader(promptsDir?: string): PromptLoader {
  if (!promptLoader && promptsDir) {
    promptLoader = new PromptLoader(promptsDir);
  }
  if (!promptLoader) {
    throw new Error('PromptLoader not initialized. Call with promptsDir first.');
  }
  return promptLoader;
}
```

### 6.4 Logger Utility

```typescript
// pipeline/src/lib/logger.ts

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export class Logger {
  private context: Record<string, any>;
  private mode: string;

  constructor(mode: string = 'live', context: Record<string, any> = {}) {
    this.mode = mode;
    this.context = context;
  }

  child(additionalContext: Record<string, any>): Logger {
    return new Logger(this.mode, { ...this.context, ...additionalContext });
  }

  private log(level: LogLevel, message: string, data?: any) {
    const timestamp = new Date().toISOString();
    const prefix = this.mode === 'dry-run' ? '[DRY-RUN] ' : '';
    const contextStr = Object.keys(this.context).length 
      ? ` ${JSON.stringify(this.context)}` 
      : '';
    
    const logLine = `${timestamp} [${level.toUpperCase()}]${contextStr} ${prefix}${message}`;
    
    if (data) {
      console[level](logLine, data);
    } else {
      console[level](logLine);
    }
  }

  debug(message: string, data?: any) { this.log('debug', message, data); }
  info(message: string, data?: any) { this.log('info', message, data); }
  warn(message: string, data?: any) { this.log('warn', message, data); }
  error(message: string, data?: any) { this.log('error', message, data); }
}
```

### 6.5 Pipeline Runner (Parallel Processing with Retries)

```typescript
// pipeline/src/lib/runner.ts

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import pLimit from 'p-limit';
import { 
  ProcessingJob, 
  PipelineConfig, 
  PipelineContext, 
  JobProcessor, 
  JobStatus,
  RunResult 
} from './types';
import { Logger } from './logger';

export class PipelineRunner {
  private supabase: SupabaseClient;
  private config: PipelineConfig;
  private logger: Logger;
  private processors: Map<string, JobProcessor> = new Map();

  constructor(config: PipelineConfig) {
    this.supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_KEY!
    );
    this.config = config;
    this.logger = new Logger(config.dryRun ? 'dry-run' : 'live');
  }

  registerProcessor(processor: JobProcessor): void {
    this.processors.set(processor.type, processor);
    this.logger.info(`Registered processor: ${processor.type}`);
  }

  async runPendingJobs(type?: string): Promise<RunResult> {
    const limit = pLimit(this.config.batchSize);

    // Build query for pending/retrying jobs
    let query = this.supabase
      .from('processing_jobs')
      .select('*')
      .in('status', ['pending', 'retrying'])
      .or(`next_retry_at.is.null,next_retry_at.lte.${new Date().toISOString()}`)
      .order('created_at', { ascending: true });

    if (type) {
      query = query.eq('type', type);
    }

    if (this.config.limit) {
      query = query.limit(this.config.limit);
    }

    const { data: jobs, error } = await query;

    if (error) {
      this.logger.error('Failed to fetch jobs', error);
      throw error;
    }

    if (!jobs?.length) {
      this.logger.info('No pending jobs found');
      return { processed: 0, succeeded: 0, failed: 0 };
    }

    this.logger.info(`Found ${jobs.length} pending jobs`);

    // Process jobs in parallel with concurrency limit
    const results = await Promise.allSettled(
      jobs.map(job => limit(() => this.processJob(job as ProcessingJob)))
    );

    const succeeded = results.filter(r => r.status === 'fulfilled').length;
    const failed = results.filter(r => r.status === 'rejected').length;

    this.logger.info(`Batch completed: ${succeeded} succeeded, ${failed} failed`);

    return { processed: jobs.length, succeeded, failed, results };
  }

  private async processJob(job: ProcessingJob): Promise<void> {
    const processor = this.processors.get(job.type);
    
    if (!processor) {
      throw new Error(`No processor registered for type: ${job.type}`);
    }

    const ctx: PipelineContext = {
      supabase: this.supabase,
      config: this.config,
      logger: this.logger.child({ jobId: job.id, type: job.type })
    };

    // Mark as processing
    await this.updateJobStatus(job.id, 'processing', {
      started_at: new Date().toISOString(),
      attempts: job.attempts + 1
    });

    try {
      ctx.logger.info('Processing started');

      if (this.config.dryRun) {
        ctx.logger.info('DRY RUN - would process job');
        await this.updateJobStatus(job.id, 'pending', {
          started_at: null,
          attempts: job.attempts
        });
        return;
      }

      const result = await processor.process(job, ctx);

      // Mark as completed
      await this.updateJobStatus(job.id, 'completed', {
        completed_at: new Date().toISOString(),
        result
      });

      if (processor.onSuccess) {
        await processor.onSuccess(job, result, ctx);
      }

      ctx.logger.info('Processing completed', result);

    } catch (error: any) {
      ctx.logger.error('Processing failed', { error: error.message });

      const shouldRetry = job.attempts + 1 < job.max_attempts;

      if (shouldRetry) {
        // Exponential backoff: 5s, 10s, 20s, 40s...
        const delayMs = this.config.retryDelayMs * Math.pow(2, job.attempts);
        const nextRetry = new Date(Date.now() + delayMs);

        await this.updateJobStatus(job.id, 'retrying', {
          error: error.message,
          next_retry_at: nextRetry.toISOString()
        });

        ctx.logger.info(`Scheduled retry at ${nextRetry.toISOString()}`);
      } else {
        // Max retries exceeded
        await this.updateJobStatus(job.id, 'failed', {
          error: error.message,
          completed_at: new Date().toISOString()
        });

        if (processor.onError) {
          await processor.onError(job, error, ctx);
        }

        ctx.logger.error('Max retries exceeded, job failed');
      }

      throw error;
    }
  }

  private async updateJobStatus(
    jobId: string,
    status: JobStatus,
    updates: Partial<ProcessingJob>
  ): Promise<void> {
    const { error } = await this.supabase
      .from('processing_jobs')
      .update({ status, ...updates })
      .eq('id', jobId);

    if (error) {
      this.logger.error('Failed to update job status', { jobId, status, error });
    }
  }

  async getStatus(): Promise<Record<string, any>> {
    const { data: summary } = await this.supabase
      .from('job_status_summary')
      .select('*');

    const { data: progress } = await this.supabase
      .from('pipeline_progress')
      .select('*')
      .single();

    return { summary, progress };
  }
}
```

### 6.6 Sync Script (GitHub Integration)

```typescript
// pipeline/src/sync.ts

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Octokit } from '@octokit/rest';
import { Logger } from './lib/logger';

const REPO_OWNER = 'ChatPRD';
const REPO_NAME = 'lennys-podcast-transcripts';

interface SyncOptions {
  forceRefresh?: boolean;
  limit?: number;
  dryRun?: boolean;
}

interface SyncResult {
  syncRunId: string;
  jobsCreated: number;
  episodesFound: number;
  episodesNew: number;
  episodesUpdated: number;
}

export async function syncTranscripts(options: SyncOptions = {}): Promise<SyncResult> {
  const logger = new Logger(options.dryRun ? 'dry-run' : 'live');
  const supabase = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_KEY!
  );
  const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });

  logger.info('Starting transcript sync', options);

  // Create sync run record
  const { data: syncRun } = await supabase
    .from('sync_runs')
    .insert({ status: 'running' })
    .select()
    .single();

  try {
    // Get latest commit SHA
    const { data: ref } = await octokit.git.getRef({
      owner: REPO_OWNER,
      repo: REPO_NAME,
      ref: 'heads/main'
    });
    const commitSha = ref.object.sha;
    logger.info(`Latest commit: ${commitSha}`);

    // List all transcript files
    const { data: tree } = await octokit.git.getTree({
      owner: REPO_OWNER,
      repo: REPO_NAME,
      tree_sha: commitSha,
      recursive: 'true'
    });

    const transcriptFiles = tree.tree.filter(
      f => f.path?.startsWith('episodes/') && f.path?.endsWith('transcript.md')
    );

    logger.info(`Found ${transcriptFiles.length} transcript files`);

    // Get existing episodes for comparison
    const { data: existingEpisodes } = await supabase
      .from('episodes')
      .select('id, youtube_id, file_sha');

    const existingMap = new Map(
      existingEpisodes?.map(e => [e.youtube_id, e]) ?? []
    );

    // Determine what needs processing
    const toProcess: Array<{path: string; sha: string; isNew: boolean; isUpdated: boolean}> = [];

    for (const file of transcriptFiles) {
      const slug = file.path!.split('/')[1];
      const existing = existingMap.get(slug);

      const isNew = !existing;
      const isUpdated = existing && existing.file_sha !== file.sha;

      if (isNew || isUpdated || options.forceRefresh) {
        toProcess.push({
          path: file.path!,
          sha: file.sha!,
          isNew,
          isUpdated: isUpdated || false
        });
      }
    }

    const newCount = toProcess.filter(f => f.isNew).length;
    const updatedCount = toProcess.filter(f => f.isUpdated).length;

    logger.info(`To process: ${toProcess.length} (${newCount} new, ${updatedCount} updated)`);

    // Apply limit if specified
    if (options.limit) {
      toProcess.splice(options.limit);
      logger.info(`Limited to ${options.limit} files`);
    }

    // Create ingest jobs
    let jobsCreated = 0;
    
    if (!options.dryRun && toProcess.length > 0) {
      const jobs = toProcess.map(file => ({
        type: 'ingest' as const,
        payload: {
          path: file.path,
          sha: file.sha,
          isNew: file.isNew,
          isUpdated: file.isUpdated
        },
        status: 'pending' as const
      }));

      // Insert in batches to avoid payload limits
      const batchSize = 50;
      for (let i = 0; i < jobs.length; i += batchSize) {
        const batch = jobs.slice(i, i + batchSize);
        const { error } = await supabase
          .from('processing_jobs')
          .upsert(batch, { onConflict: 'type,episode_id', ignoreDuplicates: true });
        
        if (error) {
          logger.error('Failed to create jobs batch', error);
        } else {
          jobsCreated += batch.length;
        }
      }
    }

    // Update sync run
    await supabase
      .from('sync_runs')
      .update({
        completed_at: new Date().toISOString(),
        status: 'completed',
        commit_sha: commitSha,
        episodes_found: transcriptFiles.length,
        episodes_new: newCount,
        episodes_updated: updatedCount
      })
      .eq('id', syncRun.id);

    logger.info(`Sync completed. Created ${jobsCreated} ingest jobs.`);

    return {
      syncRunId: syncRun.id,
      jobsCreated,
      episodesFound: transcriptFiles.length,
      episodesNew: newCount,
      episodesUpdated: updatedCount
    };

  } catch (error: any) {
    logger.error('Sync failed', error);

    await supabase
      .from('sync_runs')
      .update({
        completed_at: new Date().toISOString(),
        status: 'failed',
        errors: [{ error: error.message }]
      })
      .eq('id', syncRun.id);

    throw error;
  }
}
```

### 6.7 Ingest Processor

```typescript
// pipeline/src/processors/ingest.ts

import { Octokit } from '@octokit/rest';
import * as yaml from 'yaml';
import { JobProcessor, ProcessingJob, PipelineContext } from '../lib/types';

const REPO_OWNER = 'ChatPRD';
const REPO_NAME = 'lennys-podcast-transcripts';

interface TranscriptMetadata {
  guest: string;
  title: string;
  youtube_url: string;
  video_id: string;
  description?: string;
  duration_seconds?: number;
  view_count?: number;
}

interface IngestResult {
  episodeId: string;
  guestId: string;
  title: string;
  isNew: boolean;
}

export const ingestProcessor: JobProcessor<IngestResult> = {
  type: 'ingest',

  async process(job: ProcessingJob, ctx: PipelineContext): Promise<IngestResult> {
    const { path, sha, isNew } = job.payload;
    const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });

    ctx.logger.info(`Fetching file: ${path}`);

    // Fetch file content from GitHub
    const { data } = await octokit.repos.getContent({
      owner: REPO_OWNER,
      repo: REPO_NAME,
      path,
      ref: sha
    }) as { data: { content: string } };

    const content = Buffer.from(data.content, 'base64').toString('utf-8');

    // Parse frontmatter and transcript
    const [, frontmatter, ...rest] = content.split('---');
    const metadata = yaml.parse(frontmatter) as TranscriptMetadata;
    const transcript = rest.join('---').trim();

    // Extract guest slug from path
    const guestSlug = path.split('/')[1];

    // Upsert guest
    const { data: guest, error: guestError } = await ctx.supabase
      .from('guests')
      .upsert({
        name: metadata.guest,
        slug: guestSlug,
      }, { onConflict: 'slug' })
      .select()
      .single();

    if (guestError) {
      throw new Error(`Failed to upsert guest: ${guestError.message}`);
    }

    // Upsert episode
    const { data: episode, error: episodeError } = await ctx.supabase
      .from('episodes')
      .upsert({
        guest_id: guest.id,
        title: metadata.title,
        youtube_url: metadata.youtube_url,
        youtube_id: metadata.video_id || guestSlug,
        description: metadata.description,
        duration_seconds: metadata.duration_seconds,
        view_count: metadata.view_count,
        transcript,
        file_sha: sha,
        processed: false,
        gemini_indexed: false
      }, { onConflict: 'youtube_id' })
      .select()
      .single();

    if (episodeError) {
      throw new Error(`Failed to upsert episode: ${episodeError.message}`);
    }

    ctx.logger.info(`Ingested: ${metadata.title}`);

    return {
      episodeId: episode.id,
      guestId: guest.id,
      title: metadata.title,
      isNew
    };
  },

  async onSuccess(job, result, ctx) {
    // Create extract job for this episode
    const { error } = await ctx.supabase
      .from('processing_jobs')
      .upsert({
        type: 'extract',
        episode_id: result.episodeId,
        status: 'pending'
      }, { onConflict: 'type,episode_id', ignoreDuplicates: true });

    if (error) {
      ctx.logger.warn('Failed to create extract job', error);
    } else {
      ctx.logger.info(`Created extract job for episode ${result.episodeId}`);
    }
  }
};
```

### 6.8 Extract Processor (Gemini + Structured Outputs)

```typescript
// pipeline/src/processors/extract.ts

import { JobProcessor, ProcessingJob, PipelineContext } from '../lib/types';
import { 
  ExtractionResponseSchema, 
  ExtractedPosition, 
  validateLLMOutput 
} from '../lib/schemas';
import { getPromptLoader } from '../lib/prompts';

interface ExtractResult {
  positionsExtracted: number;
  suggestedTopics: number;
  episodeTitle: string;
}

export const extractProcessor: JobProcessor<ExtractResult> = {
  type: 'extract',

  async process(job: ProcessingJob, ctx: PipelineContext): Promise<ExtractResult> {
    const promptLoader = getPromptLoader(ctx.config.promptsDir);
    
    // Fetch episode with guest info
    const { data: episode, error: fetchError } = await ctx.supabase
      .from('episodes')
      .select('*, guests(*)')
      .eq('id', job.episode_id)
      .single();

    if (fetchError || !episode) {
      throw new Error(`Failed to fetch episode: ${fetchError?.message}`);
    }

    ctx.logger.info(`Extracting from: ${episode.title}`);

    // Fetch existing topics for the prompt
    const { data: topics } = await ctx.supabase
      .from('topics')
      .select('slug, name, category')
      .eq('is_approved', true);

    const topicList = topics?.map(t => `- ${t.slug}: ${t.name} (${t.category})`).join('\n') || '';

    // Chunk transcript for processing
    const chunks = chunkTranscript(episode.transcript, 8000);
    ctx.logger.info(`Split into ${chunks.length} chunks`);

    const allPositions: ExtractedPosition[] = [];
    const suggestedTopics: Set<string> = new Set();

    for (let i = 0; i < chunks.length; i++) {
      ctx.logger.info(`Processing chunk ${i + 1}/${chunks.length}`);

      // Load and render prompt from file
      const prompt = promptLoader.render('extract-positions', {
        guest_name: episode.guests.name,
        company: episode.guests.company || 'Unknown',
        topic_list: topicList,
        transcript: chunks[i]
      });

      try {
        // Use Gemini with structured output (JSON mode)
        const response = await ctx.gemini.generateStructured({
          model: 'gemini-2.0-flash',
          prompt,
          schema: ExtractionResponseSchema,
          temperature: 0.3
        });

        // Validate with Zod
        const validated = validateLLMOutput(
          ExtractionResponseSchema, 
          response, 
          ctx.logger
        );

        allPositions.push(...validated.positions);
        
        // Track suggested topics
        validated.suggested_topics?.forEach(t => suggestedTopics.add(t.slug));
        
        ctx.logger.info(`  Found ${validated.positions.length} positions in chunk`);
      } catch (error: any) {
        ctx.logger.warn(`  Failed to process chunk ${i + 1}: ${error.message}`);
      }

      // Rate limiting - Gemini Flash is fast but let's be nice
      await sleep(200);
    }

    // Deduplicate positions
    const deduplicated = deduplicatePositions(allPositions);
    ctx.logger.info(`Deduplicated: ${allPositions.length} -> ${deduplicated.length} positions`);

    // Store positions in database
    for (const pos of deduplicated) {
      // Get or create topic (handles suggested topics)
      const { data: topicSlug } = await ctx.supabase.rpc('get_or_create_topic', {
        slug_param: pos.topic,
        name_param: pos.suggested_topic_name,
        category_param: 'other'
      });

      const { error: insertError } = await ctx.supabase
        .from('positions')
        .insert({
          episode_id: episode.id,
          guest_id: episode.guest_id,
          topic_slug: topicSlug || pos.topic,
          claim: pos.claim,
          reasoning: pos.reasoning,
          quote: pos.quote,
          context_tags: pos.context_tags,
          confidence: pos.confidence
        });

      if (insertError) {
        ctx.logger.warn(`Failed to insert position: ${insertError.message}`);
      }
    }

    // Mark episode as processed
    await ctx.supabase
      .from('episodes')
      .update({ processed: true })
      .eq('id', episode.id);

    // Update topic position counts
    const topicCounts = deduplicated.reduce((acc, p) => {
      acc[p.topic] = (acc[p.topic] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    for (const [topic, count] of Object.entries(topicCounts)) {
      await ctx.supabase.rpc('increment_topic_position_count', { 
        topic_slug_param: topic, 
        amount_param: count 
      });
    }

    return {
      positionsExtracted: deduplicated.length,
      suggestedTopics: suggestedTopics.size,
      episodeTitle: episode.title
    };
  },

  async onSuccess(job, result, ctx) {
    // Create index-gemini job
    await ctx.supabase
      .from('processing_jobs')
      .insert({
        type: 'index-gemini',
        episode_id: job.episode_id,
        status: 'pending'
      });
  }
};

// Helper functions

function chunkTranscript(text: string, maxChars: number): string[] {
  const paragraphs = text.split('\n\n');
  const chunks: string[] = [];
  let current = '';

  for (const para of paragraphs) {
    if ((current + para).length > maxChars && current.length > 0) {
      chunks.push(current.trim());
      current = para;
    } else {
      current += '\n\n' + para;
    }
  }

  if (current.trim()) {
    chunks.push(current.trim());
  }

  return chunks;
}

function deduplicatePositions(positions: ExtractedPosition[]): ExtractedPosition[] {
  const seen = new Map<string, ExtractedPosition>();

  for (const pos of positions) {
    // Create a key from topic + first 50 chars of claim
    const key = `${pos.topic}:${pos.claim.slice(0, 50).toLowerCase()}`;
    
    if (!seen.has(key)) {
      seen.set(key, pos);
    } else {
      // Keep the one with higher confidence
      const existing = seen.get(key)!;
      if (pos.confidence > existing.confidence) {
        seen.set(key, pos);
      }
    }
  }

  return Array.from(seen.values());
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
```

### 6.9 Prompt File: extract-positions.md

```markdown
<!-- pipeline/prompts/extract-positions.md -->
# Position Extraction Prompt v1

You are analyzing a podcast transcript to extract specific positions, advice, and opinions the guest gives.

## Context
- **Guest**: {guest_name}
- **Company**: {company}

## Available Topics
{topic_list}

## Instructions

For each distinct piece of advice or strong position, extract:

1. **topic**: Match to an existing topic slug above, OR suggest a new one if none fit
2. **suggested_topic_name**: If suggesting a new topic, provide a human-readable name
3. **claim**: The core position in ONE clear sentence (10-500 chars)
4. **reasoning**: 1-2 sentences explaining WHY they hold this view (10-1000 chars)
5. **quote**: A verbatim quote (under 50 words) that captures their position
6. **context_tags**: Conditions that make this advice applicable. Choose from:
   - Stage: pre-seed, seed, series-a, series-b, series-c-plus
   - Market: b2b, b2c, b2b2c
   - Model: saas, marketplace, platform, consumer
   - Size: enterprise, smb, small-team, large-team
   - Phase: pre-pmf, post-pmf
   - Product: technical-product, non-technical-product
7. **confidence**: How strongly they hold this view (1-5)
   - 5 = "absolutely do this" / strong conviction
   - 4 = "highly recommend" / clear preference
   - 3 = "generally works" / depends on context
   - 2 = "one approach" / acknowledges alternatives
   - 1 = "worth considering" / weak opinion

## Rules
- Only extract clear, actionable positions/advice
- Skip small talk, questions, vague statements
- Each position should be distinct (don't duplicate)
- Focus on advice that could be debated or has alternatives
- If suggesting a new topic, be specific (not "general-advice")

## Output Format
Return JSON matching this structure:
```json
{
  "positions": [...],
  "suggested_topics": [
    {"slug": "new-topic-slug", "name": "New Topic Name", "category": "product"}
  ]
}
```

## Transcript
{transcript}
```

### 6.10 Detect Processor (Gemini + Structured Outputs)

```typescript
// pipeline/src/processors/detect.ts

import { JobProcessor, ProcessingJob, PipelineContext } from '../lib/types';
import { 
  DetectionResponseSchema, 
  DetectedDisagreement, 
  validateLLMOutput 
} from '../lib/schemas';
import { getPromptLoader } from '../lib/prompts';

interface DetectResult {
  disagreementsFound: number;
  topic: string;
}

export const detectProcessor: JobProcessor<DetectResult> = {
  type: 'detect',

  async process(job: ProcessingJob, ctx: PipelineContext): Promise<DetectResult> {
    const { topic_slug } = job.payload;
    const promptLoader = getPromptLoader(ctx.config.promptsDir);

    ctx.logger.info(`Detecting disagreements for topic: ${topic_slug}`);

    // Fetch all positions for this topic
    const { data: positions, error: fetchError } = await ctx.supabase
      .from('positions')
      .select(`
        id,
        claim,
        reasoning,
        quote,
        context_tags,
        confidence,
        guests(name, company, title)
      `)
      .eq('topic_slug', topic_slug);

    if (fetchError) {
      throw new Error(`Failed to fetch positions: ${fetchError.message}`);
    }

    if (!positions || positions.length < 2) {
      ctx.logger.info(`Not enough positions (${positions?.length || 0}) for topic ${topic_slug}`);
      return { disagreementsFound: 0, topic: topic_slug };
    }

    ctx.logger.info(`Found ${positions.length} positions to analyze`);

    // Format positions for prompt
    const positionsText = positions.map(p => 
      `[ID: ${p.id}] ${p.guests.name} (${p.guests.company || 'Unknown'}):
Claim: ${p.claim}
Reasoning: ${p.reasoning || 'Not provided'}
Context: ${p.context_tags?.join(', ') || 'General'}
Confidence: ${p.confidence}/5`
    ).join('\n\n---\n\n');

    // Load prompt from file
    const prompt = promptLoader.render('detect-disagreements', {
      topic: topic_slug.replace(/-/g, ' '),
      positions: positionsText
    });

    // Use Gemini with structured output
    const response = await ctx.gemini.generateStructured({
      model: 'gemini-2.0-flash',
      prompt,
      schema: DetectionResponseSchema,
      temperature: 0.4
    });

    // Validate with Zod
    const validated = validateLLMOutput(
      DetectionResponseSchema, 
      response, 
      ctx.logger
    );

    if (validated.disagreements.length === 0) {
      ctx.logger.info(`No disagreements found: ${validated.no_disagreements_reason || 'positions are complementary'}`);
      return { disagreementsFound: 0, topic: topic_slug };
    }

    ctx.logger.info(`Detected ${validated.disagreements.length} disagreements`);

    // Store disagreements
    for (const d of validated.disagreements) {
      const slug = slugify(d.title);

      const { error: insertError } = await ctx.supabase
        .from('disagreements')
        .upsert({
          slug,
          title: d.title,
          topic_slug,
          side_a_label: d.side_a_label,
          side_a_position_ids: d.side_a_position_ids,
          side_b_label: d.side_b_label,
          side_b_position_ids: d.side_b_position_ids,
          why_they_disagree: d.why_they_disagree,
          reconciliation: d.reconciliation,
          context_factors: d.context_factors,
          status: 'draft'  // Always draft, needs admin review
        }, { onConflict: 'slug' });

      if (insertError) {
        ctx.logger.warn(`Failed to insert disagreement: ${insertError.message}`);
      } else {
        ctx.logger.info(`Created disagreement: ${d.title}`);
      }
    }

    // Update topic disagreement count
    await ctx.supabase.rpc('update_topic_disagreement_count', { 
      topic_slug_param: topic_slug 
    });

    return {
      disagreementsFound: validated.disagreements.length,
      topic: topic_slug
    };
  }
};

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 100);
}
```

### 6.11 CLI Interface

```typescript
// pipeline/src/cli.ts

import { Command } from 'commander';
import { createClient } from '@supabase/supabase-js';
import { PipelineRunner } from './lib/runner';
import { syncTranscripts } from './sync';
import { ingestProcessor } from './processors/ingest';
import { extractProcessor } from './processors/extract';
import { detectProcessor } from './processors/detect';
import { indexGeminiProcessor } from './processors/index-gemini';

const program = new Command();

program
  .name('pipeline')
  .description('Disagreement Engine data pipeline')
  .version('1.0.0');

// ============================================
// SYNC COMMAND
// ============================================
program
  .command('sync')
  .description('Sync transcripts from GitHub repo')
  .option('-f, --force', 'Force refresh all transcripts')
  .option('-l, --limit <number>', 'Limit number of files to process')
  .option('-d, --dry-run', 'Preview without making changes')
  .action(async (options) => {
    try {
      const result = await syncTranscripts({
        forceRefresh: options.force,
        limit: options.limit ? parseInt(options.limit) : undefined,
        dryRun: options.dryRun
      });
      console.log('\n✅ Sync completed:', result);
    } catch (error) {
      console.error('\n❌ Sync failed:', error);
      process.exit(1);
    }
  });

// ============================================
// RUN COMMAND
// ============================================
program
  .command('run')
  .description('Run pending pipeline jobs')
  .option('-t, --type <type>', 'Job type (ingest, extract, detect, index-gemini)')
  .option('-b, --batch <number>', 'Batch size for parallel processing', '5')
  .option('-l, --limit <number>', 'Limit number of jobs to process')
  .option('-d, --dry-run', 'Preview without making changes')
  .action(async (options) => {
    try {
      const runner = new PipelineRunner({
        batchSize: parseInt(options.batch),
        maxRetries: 3,
        retryDelayMs: 5000,
        dryRun: options.dryRun || false,
        limit: options.limit ? parseInt(options.limit) : undefined
      });

      runner.registerProcessor(ingestProcessor);
      runner.registerProcessor(extractProcessor);
      runner.registerProcessor(detectProcessor);
      runner.registerProcessor(indexGeminiProcessor);

      const result = await runner.runPendingJobs(options.type);
      console.log('\n✅ Run completed:', result);
    } catch (error) {
      console.error('\n❌ Run failed:', error);
      process.exit(1);
    }
  });

// ============================================
// STATUS COMMAND
// ============================================
program
  .command('status')
  .description('Show pipeline status')
  .action(async () => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_KEY!
    );

    // Job summary
    const { data: jobSummary } = await supabase
      .from('job_status_summary')
      .select('*');

    console.log('\n📊 Job Status:');
    console.table(jobSummary);

    // Pipeline progress
    const { data: progress } = await supabase
      .from('pipeline_progress')
      .select('*')
      .single();

    console.log('\n📈 Pipeline Progress:');
    console.table(progress);

    // Recent sync runs
    const { data: recentSyncs } = await supabase
      .from('sync_runs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(5);

    console.log('\n🔄 Recent Syncs:');
    console.table(recentSyncs?.map(s => ({
      date: new Date(s.created_at).toLocaleDateString(),
      status: s.status,
      new: s.episodes_new,
      updated: s.episodes_updated
    })));
  });

// ============================================
// TEST COMMANDS
// ============================================
program
  .command('test-ingest')
  .description('Test ingest with first N transcripts')
  .option('-n, --num <number>', 'Number of transcripts', '5')
  .action(async (options) => {
    const num = parseInt(options.num);
    console.log(`\n🧪 Testing ingest with ${num} transcripts...\n`);

    // Sync first N
    await syncTranscripts({ limit: num });

    // Run ingest
    const runner = new PipelineRunner({
      batchSize: 2,
      maxRetries: 1,
      retryDelayMs: 1000,
      dryRun: false,
      limit: num
    });

    runner.registerProcessor(ingestProcessor);
    const result = await runner.runPendingJobs('ingest');

    console.log('\n✅ Test completed:', result);
  });

program
  .command('test-extract')
  .description('Test extraction with first N episodes')
  .option('-n, --num <number>', 'Number of episodes', '3')
  .action(async (options) => {
    const num = parseInt(options.num);
    console.log(`\n🧪 Testing extraction with ${num} episodes...\n`);

    const runner = new PipelineRunner({
      batchSize: 1,  // Extract one at a time (API rate limits)
      maxRetries: 1,
      retryDelayMs: 1000,
      dryRun: false,
      limit: num
    });

    runner.registerProcessor(extractProcessor);
    const result = await runner.runPendingJobs('extract');

    console.log('\n✅ Test completed:', result);
  });

program
  .command('test-detect')
  .description('Test disagreement detection for a topic')
  .option('-t, --topic <slug>', 'Topic slug', 'pricing-strategy')
  .action(async (options) => {
    console.log(`\n🧪 Testing detection for topic: ${options.topic}...\n`);

    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_KEY!
    );

    // Create detect job
    await supabase.from('processing_jobs').insert({
      type: 'detect',
      payload: { topic_slug: options.topic },
      status: 'pending'
    });

    const runner = new PipelineRunner({
      batchSize: 1,
      maxRetries: 1,
      retryDelayMs: 1000,
      dryRun: false,
      limit: 1
    });

    runner.registerProcessor(detectProcessor);
    const result = await runner.runPendingJobs('detect');

    console.log('\n✅ Test completed:', result);
  });

// ============================================
// DETECT-ALL COMMAND
// ============================================
program
  .command('detect-all')
  .description('Create detect jobs for all topics with sufficient positions')
  .option('-m, --min <number>', 'Minimum positions required', '3')
  .action(async (options) => {
    const minPositions = parseInt(options.min);
    
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_KEY!
    );

    // Find topics with enough positions
    const { data: topics } = await supabase
      .from('topics')
      .select('slug, position_count')
      .gte('position_count', minPositions);

    console.log(`\nFound ${topics?.length || 0} topics with >= ${minPositions} positions`);

    if (!topics?.length) return;

    // Create detect jobs
    const jobs = topics.map(t => ({
      type: 'detect' as const,
      payload: { topic_slug: t.slug },
      status: 'pending' as const
    }));

    const { error } = await supabase
      .from('processing_jobs')
      .upsert(jobs, { onConflict: 'type,episode_id', ignoreDuplicates: true });

    if (error) {
      console.error('Failed to create jobs:', error);
    } else {
      console.log(`✅ Created ${jobs.length} detect jobs`);
    }
  });

// ============================================
// RESET COMMAND (for development)
// ============================================
program
  .command('reset')
  .description('Reset pipeline state (DESTRUCTIVE)')
  .option('--confirm', 'Confirm destructive action')
  .action(async (options) => {
    if (!options.confirm) {
      console.log('\n⚠️  This will delete all pipeline data!');
      console.log('Run with --confirm to proceed.\n');
      return;
    }

    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_KEY!
    );

    console.log('\n🗑️  Resetting pipeline...');

    await supabase.from('processing_jobs').delete().neq('id', '');
    await supabase.from('disagreements').delete().neq('id', '');
    await supabase.from('positions').delete().neq('id', '');
    await supabase.from('episodes').update({ processed: false, gemini_indexed: false }).neq('id', '');

    console.log('✅ Pipeline reset complete\n');
  });

program.parse();
```

---

## 7. Google File Search Integration

### 7.1 Gemini Client (Unified AI + File Search)

```typescript
// pipeline/src/lib/gemini.ts

import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const STORE_NAME = 'lennys-podcast-transcripts';

export interface GenerateStructuredOptions<T> {
  model: string;
  prompt: string;
  schema: z.ZodSchema<T>;
  temperature?: number;
  maxTokens?: number;
}

export class GeminiClient {
  private ai: GoogleGenAI;
  private storeName: string;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
    this.storeName = `fileSearchStores/${STORE_NAME}`;
  }

  // ============================================
  // STRUCTURED OUTPUT GENERATION
  // ============================================

  /**
   * Generate content with structured JSON output validated by Zod schema
   */
  async generateStructured<T>(options: GenerateStructuredOptions<T>): Promise<T> {
    const { model, prompt, schema, temperature = 0.3, maxTokens = 8000 } = options;

    // Convert Zod schema to JSON Schema for Gemini
    const jsonSchema = this.zodToJsonSchema(schema);

    const response = await this.ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        temperature,
        maxOutputTokens: maxTokens,
        responseMimeType: 'application/json',
        responseSchema: jsonSchema
      }
    });

    const text = response.text || '{}';
    
    try {
      const parsed = JSON.parse(text);
      return schema.parse(parsed);
    } catch (error) {
      throw new Error(`Failed to parse Gemini response: ${error}`);
    }
  }

  /**
   * Simple text generation
   */
  async generate(
    model: string, 
    prompt: string, 
    options?: { temperature?: number; maxTokens?: number }
  ): Promise<string> {
    const response = await this.ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        temperature: options?.temperature ?? 0.7,
        maxOutputTokens: options?.maxTokens ?? 2000
      }
    });

    return response.text || '';
  }

  // ============================================
  // FILE SEARCH OPERATIONS
  // ============================================

  /**
   * Initialize the file search store (run once during setup)
   */
  async initializeStore(): Promise<string> {
    try {
      const existing = await this.ai.fileSearchStores.get({ name: this.storeName });
      console.log(`Store already exists: ${existing.name}`);
      return existing.name!;
    } catch {
      const store = await this.ai.fileSearchStores.create({
        config: { displayName: STORE_NAME }
      });
      console.log(`Created new store: ${store.name}`);
      return store.name!;
    }
  }

  /**
   * Upload a transcript to the file search store
   */
  async uploadTranscript(
    episodeId: string,
    guestName: string,
    episodeTitle: string,
    transcript: string,
    metadata: Record<string, string>
  ): Promise<void> {
    const filename = `${guestName.replace(/\s+/g, '-')}-${episodeId.slice(0, 8)}.md`;
    
    const content = `# ${episodeTitle}
Guest: ${guestName}
Episode ID: ${episodeId}

---

${transcript}`;

    let operation = await this.ai.fileSearchStores.uploadToFileSearchStore({
      file: new Blob([content], { type: 'text/markdown' }),
      fileSearchStoreName: this.storeName,
      config: {
        displayName: filename,
        customMetadata: Object.entries(metadata).map(([key, value]) => ({
          key,
          stringValue: String(value)
        })),
        chunkingConfig: {
          whiteSpaceConfig: {
            maxTokensPerChunk: 1000,
            maxOverlapTokens: 100
          }
        }
      }
    });

    // Wait for processing to complete
    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 2000));
      operation = await this.ai.operations.get({ operation });
    }

    console.log(`Indexed: ${filename}`);
  }

  /**
   * Search transcripts semantically with File Search
   */
  async search(
    query: string,
    filters?: Record<string, string>
  ): Promise<{ text: string; citations: any }> {
    let metadataFilter: string | undefined;

    if (filters && Object.keys(filters).length > 0) {
      metadataFilter = Object.entries(filters)
        .map(([k, v]) => `${k}="${v}"`)
        .join(' AND ');
    }

    const response = await this.ai.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: query,
      config: {
        tools: [{
          fileSearch: {
            fileSearchStoreNames: [this.storeName],
            ...(metadataFilter && { metadataFilter })
          }
        }]
      }
    });

    return {
      text: response.text || '',
      citations: response.candidates?.[0]?.groundingMetadata
    };
  }

  /**
   * Find positions on a topic using File Search + structured output
   */
  async findPositionsOnTopic<T>(topic: string, schema: z.ZodSchema<T>): Promise<T> {
    const prompt = `Search the podcast transcripts and find all distinct positions, advice, and opinions about "${topic}".

For each position found, extract:
1. guest_name: The name of the guest
2. claim: Their core position/advice in one sentence
3. reasoning: Why they hold this view
4. quote: A relevant quote (under 50 words)
5. context: Any context they mention for when this applies

Return ALL distinct viewpoints, even if they contradict each other.`;

    const response = await this.ai.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: prompt,
      config: {
        tools: [{
          fileSearch: {
            fileSearchStoreNames: [this.storeName]
          }
        }],
        responseMimeType: 'application/json',
        responseSchema: this.zodToJsonSchema(schema)
      }
    });

    const parsed = JSON.parse(response.text || '[]');
    return schema.parse(parsed);
  }

  /**
   * List all documents in the store
   */
  async listDocuments(): Promise<any[]> {
    const documents = await this.ai.fileSearchStores.documents.list({
      parent: this.storeName
    });
    
    const docs = [];
    for await (const doc of documents) {
      docs.push(doc);
    }
    return docs;
  }

  /**
   * Delete a document from the store
   */
  async deleteDocument(documentName: string): Promise<void> {
    await this.ai.fileSearchStores.documents.delete({ name: documentName });
  }

  // ============================================
  // HELPERS
  // ============================================

  /**
   * Convert Zod schema to JSON Schema for Gemini's responseSchema
   * Note: This is a simplified conversion - for complex schemas, consider using zod-to-json-schema
   */
  private zodToJsonSchema(schema: z.ZodSchema<any>): any {
    // For production, use: import { zodToJsonSchema } from 'zod-to-json-schema';
    // return zodToJsonSchema(schema);
    
    // Simplified inline conversion for common types
    const def = (schema as any)._def;
    
    if (def.typeName === 'ZodObject') {
      const properties: Record<string, any> = {};
      const required: string[] = [];
      
      for (const [key, value] of Object.entries(def.shape())) {
        properties[key] = this.zodToJsonSchema(value as z.ZodSchema<any>);
        if (!(value as any).isOptional()) {
          required.push(key);
        }
      }
      
      return { type: 'object', properties, required };
    }
    
    if (def.typeName === 'ZodArray') {
      return { type: 'array', items: this.zodToJsonSchema(def.type) };
    }
    
    if (def.typeName === 'ZodString') return { type: 'string' };
    if (def.typeName === 'ZodNumber') return { type: 'number' };
    if (def.typeName === 'ZodBoolean') return { type: 'boolean' };
    if (def.typeName === 'ZodEnum') return { type: 'string', enum: def.values };
    
    return { type: 'string' }; // fallback
  }
}

// Singleton instance
let geminiClient: GeminiClient | null = null;

export function getGeminiClient(): GeminiClient {
  if (!geminiClient) {
    geminiClient = new GeminiClient();
  }
  return geminiClient;
}
```

### 7.2 Index Gemini Processor

```typescript
// pipeline/src/processors/index-gemini.ts

import { JobProcessor, ProcessingJob, PipelineContext } from '../lib/types';
import { GeminiFileSearch } from '../lib/gemini';

interface IndexResult {
  indexed: boolean;
  episodeTitle: string;
}

export const indexGeminiProcessor: JobProcessor<IndexResult> = {
  type: 'index-gemini',

  async process(job: ProcessingJob, ctx: PipelineContext): Promise<IndexResult> {
    const gemini = new GeminiFileSearch();

    // Fetch episode with guest info
    const { data: episode, error } = await ctx.supabase
      .from('episodes')
      .select('*, guests(*)')
      .eq('id', job.episode_id)
      .single();

    if (error || !episode) {
      throw new Error(`Failed to fetch episode: ${error?.message}`);
    }

    ctx.logger.info(`Indexing to Gemini: ${episode.title}`);

    await gemini.uploadTranscript(
      episode.id,
      episode.guests.name,
      episode.title,
      episode.transcript,
      {
        guest: episode.guests.name,
        company: episode.guests.company || '',
        episode_id: episode.id,
        youtube_id: episode.youtube_id || ''
      }
    );

    // Mark as indexed
    await ctx.supabase
      .from('episodes')
      .update({ gemini_indexed: true })
      .eq('id', episode.id);

    return {
      indexed: true,
      episodeTitle: episode.title
    };
  }
};
```

---

## 8. Frontend Implementation

### 8.1 Supabase Client

```typescript
// apps/web/src/lib/server/db.ts

import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '$env/static/private';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Type definitions for database
export interface Guest {
  id: string;
  name: string;
  slug: string;
  title?: string;
  company?: string;
  image_url?: string;
}

export interface Position {
  id: string;
  episode_id: string;
  guest_id: string;
  topic_slug: string;
  claim: string;
  reasoning?: string;
  quote?: string;
  context_tags: string[];
  confidence: number;
  guests?: Guest;
}

export interface Disagreement {
  id: string;
  slug: string;
  title: string;
  topic_slug: string;
  subtitle?: string;
  side_a_label: string;
  side_a_position_ids: string[];
  side_b_label: string;
  side_b_position_ids: string[];
  why_they_disagree?: string;
  reconciliation?: string;
  context_factors: Record<string, string>;
  status: string;
  featured: boolean;
  view_count: number;
}

export interface Topic {
  slug: string;
  name: string;
  category: string;
  description?: string;
  position_count: number;
  disagreement_count: number;
}
```

### 8.2 Homepage

```svelte
<!-- apps/web/src/routes/+page.svelte -->
<script lang="ts">
  import DisagreementCard from '$lib/components/DisagreementCard.svelte';
  import TopicNav from '$lib/components/TopicNav.svelte';

  export let data;

  const { featured, topics, stats } = data;
</script>

<svelte:head>
  <title>The Disagreement Engine</title>
  <meta name="description" content="Where world-class PMs contradict each other (and you learn why). {stats.disagreementCount} disagreements from {stats.guestCount} operators." />
</svelte:head>

<main class="max-w-4xl mx-auto px-4 py-12">
  <!-- Hero -->
  <header class="text-center mb-16">
    <h1 class="text-4xl font-bold tracking-tight mb-4">
      The Disagreement Engine
    </h1>
    <p class="text-xl text-gray-600 mb-2">
      Where world-class PMs contradict each other
    </p>
    <p class="text-gray-500 mb-8">
      {stats.disagreementCount} disagreements from {stats.guestCount} operators on Lenny's Podcast
    </p>
    <a
      href="/context"
      class="inline-flex items-center gap-2 bg-gray-900 text-white px-6 py-3 rounded-lg hover:bg-gray-800 transition-colors"
    >
      Get personalized advice
      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
      </svg>
    </a>
  </header>

  <!-- Featured Disagreements -->
  {#if featured.length > 0}
    <section class="mb-16">
      <h2 class="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-6">
        Featured Disagreements
      </h2>
      <div class="space-y-4">
        {#each featured as disagreement}
          <DisagreementCard {disagreement} />
        {/each}
      </div>
    </section>
  {/if}

  <!-- Browse by Topic -->
  <section>
    <h2 class="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-6">
      Browse by Topic
    </h2>
    <TopicNav {topics} />
  </section>

  <!-- About -->
  <section class="mt-16 pt-16 border-t border-gray-200">
    <div class="prose prose-gray max-w-none">
      <h2>About</h2>
      <p>
        The Disagreement Engine analyzes 284 episodes of Lenny's Podcast to surface
        where world-class operators fundamentally disagree. Because great advice
        often contradicts itself—and understanding <em>when</em> and <em>why</em>
        is the real insight.
      </p>
      <p>
        Built with transcripts from the
        <a href="https://github.com/ChatPRD/lennys-podcast-transcripts" target="_blank" rel="noopener">
          open-source transcript archive
        </a>.
      </p>
    </div>
  </section>
</main>
```

### 8.3 Homepage Data Loading

```typescript
// apps/web/src/routes/+page.server.ts

import { supabase } from '$lib/server/db';

export async function load() {
  // Fetch featured disagreements
  const { data: featured } = await supabase
    .from('disagreements')
    .select(`
      id,
      slug,
      title,
      topic_slug,
      side_a_label,
      side_a_position_ids,
      side_b_label,
      side_b_position_ids,
      view_count
    `)
    .eq('status', 'published')
    .eq('featured', true)
    .order('view_count', { ascending: false })
    .limit(5);

  // Fetch topics with disagreements
  const { data: topics } = await supabase
    .from('topics')
    .select('*')
    .gt('disagreement_count', 0)
    .order('disagreement_count', { ascending: false });

  // Get stats
  const { data: stats } = await supabase
    .from('pipeline_progress')
    .select('*')
    .single();

  // Get guest count
  const { count: guestCount } = await supabase
    .from('guests')
    .select('*', { count: 'exact', head: true });

  return {
    featured: featured || [],
    topics: topics || [],
    stats: {
      disagreementCount: stats?.published_disagreements || 0,
      positionCount: stats?.total_positions || 0,
      guestCount: guestCount || 0
    }
  };
}
```

### 8.4 Disagreement Card Component

```svelte
<!-- apps/web/src/lib/components/DisagreementCard.svelte -->
<script lang="ts">
  import type { Disagreement } from '$lib/server/db';

  export let disagreement: Disagreement;

  $: sideACount = disagreement.side_a_position_ids?.length || 0;
  $: sideBCount = disagreement.side_b_position_ids?.length || 0;
  $: total = sideACount + sideBCount;
  $: sideAPercent = total > 0 ? Math.round((sideACount / total) * 100) : 50;
</script>

<a
  href="/d/{disagreement.slug}"
  class="block p-6 bg-white border border-gray-200 rounded-xl hover:border-gray-400 hover:shadow-sm transition-all"
>
  <div class="flex items-start justify-between mb-3">
    <span class="text-xs font-medium text-gray-500 uppercase tracking-wide">
      {disagreement.topic_slug?.replace(/-/g, ' ')}
    </span>
    <span class="text-xs text-gray-400">
      {total} perspectives
    </span>
  </div>

  <h3 class="text-lg font-semibold text-gray-900 mb-4">
    {disagreement.title}
  </h3>

  <!-- Split visualization -->
  <div class="flex items-center gap-3 text-sm">
    <span class="text-gray-600 w-32 truncate text-right">
      {disagreement.side_a_label}
    </span>
    
    <div class="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
      <div
        class="h-full bg-gray-800 rounded-full transition-all"
        style="width: {sideAPercent}%"
      />
    </div>
    
    <span class="text-gray-600 w-32 truncate">
      {disagreement.side_b_label}
    </span>
  </div>

  <div class="flex justify-between text-xs text-gray-400 mt-2 px-1">
    <span class="w-32 text-right">{sideACount} guests</span>
    <span class="w-32">{sideBCount} guests</span>
  </div>
</a>
```

### 8.5 Disagreement Detail Page

```svelte
<!-- apps/web/src/routes/d/[slug]/+page.svelte -->
<script lang="ts">
  import { marked } from 'marked';
  import GuestPosition from '$lib/components/GuestPosition.svelte';
  import ContextMatcher from '$lib/components/ContextMatcher.svelte';

  export let data;

  const { disagreement, sideAPositions, sideBPositions } = data;

  let showContextMatcher = false;
</script>

<svelte:head>
  <title>{disagreement.title} | Disagreement Engine</title>
  <meta name="description" content="{disagreement.why_they_disagree?.slice(0, 160)}" />
</svelte:head>

<article class="max-w-3xl mx-auto px-4 py-12">
  <!-- Back link -->
  <a href="/" class="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-6">
    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
    </svg>
    Back
  </a>

  <!-- Header -->
  <header class="mb-12">
    <p class="text-sm font-medium text-gray-500 uppercase tracking-wide mb-2">
      {disagreement.topic_slug?.replace(/-/g, ' ')}
    </p>
    
    <h1 class="text-3xl font-bold tracking-tight text-gray-900 mb-4">
      {disagreement.title}
    </h1>
    
    <p class="text-gray-600">
      {sideAPositions.length + sideBPositions.length} perspectives from world-class operators
    </p>
  </header>

  <!-- Personalization prompt -->
  <div class="bg-gray-50 border border-gray-200 rounded-xl p-5 mb-12">
    <button
      on:click={() => showContextMatcher = !showContextMatcher}
      class="flex items-center gap-2 text-sm font-medium text-gray-900"
    >
      <span class="text-lg">🎯</span>
      Get personalized advice for your situation
      <svg
        class="w-4 h-4 transition-transform {showContextMatcher ? 'rotate-180' : ''}"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
      </svg>
    </button>

    {#if showContextMatcher}
      <div class="mt-5 pt-5 border-t border-gray-200">
        <ContextMatcher {disagreement} />
      </div>
    {/if}
  </div>

  <!-- Side A -->
  <section class="mb-12">
    <h2 class="flex items-center gap-3 text-xl font-semibold text-gray-900 mb-6">
      <span class="w-3 h-3 bg-gray-800 rounded-full"></span>
      {disagreement.side_a_label}
      <span class="text-sm font-normal text-gray-500">
        ({sideAPositions.length} guests)
      </span>
    </h2>

    <div class="space-y-6">
      {#each sideAPositions as position}
        <GuestPosition {position} />
      {/each}
    </div>
  </section>

  <!-- Side B -->
  <section class="mb-12">
    <h2 class="flex items-center gap-3 text-xl font-semibold text-gray-900 mb-6">
      <span class="w-3 h-3 bg-gray-300 rounded-full"></span>
      {disagreement.side_b_label}
      <span class="text-sm font-normal text-gray-500">
        ({sideBPositions.length} guests)
      </span>
    </h2>

    <div class="space-y-6">
      {#each sideBPositions as position}
        <GuestPosition {position} />
      {/each}
    </div>
  </section>

  <!-- Analysis: Why They Disagree -->
  {#if disagreement.why_they_disagree}
    <section class="border-t border-gray-200 pt-12 mb-12">
      <h2 class="text-xl font-semibold text-gray-900 mb-6">
        Why They Disagree
      </h2>
      <div class="prose prose-gray max-w-none">
        {@html marked(disagreement.why_they_disagree)}
      </div>
    </section>
  {/if}

  <!-- Analysis: Reconciliation -->
  {#if disagreement.reconciliation}
    <section class="mb-12">
      <h2 class="text-xl font-semibold text-gray-900 mb-6">
        When Each Side Is Right
      </h2>
      <div class="prose prose-gray max-w-none">
        {@html marked(disagreement.reconciliation)}
      </div>
    </section>
  {/if}

  <!-- Context Factors -->
  {#if disagreement.context_factors && Object.keys(disagreement.context_factors).length > 0}
    <section class="bg-gray-50 rounded-xl p-6">
      <h2 class="text-lg font-semibold text-gray-900 mb-4">
        Key Context Variables
      </h2>
      <dl class="space-y-4">
        {#each Object.entries(disagreement.context_factors) as [factor, guidance]}
          <div>
            <dt class="text-sm font-medium text-gray-900 capitalize">
              {factor.replace(/_/g, ' ')}
            </dt>
            <dd class="text-sm text-gray-600 mt-1">
              {guidance}
            </dd>
          </div>
        {/each}
      </dl>
    </section>
  {/if}
</article>
```

### 8.6 Disagreement Detail Data Loading

```typescript
// apps/web/src/routes/d/[slug]/+page.server.ts

import { error } from '@sveltejs/kit';
import { supabase } from '$lib/server/db';

export async function load({ params }) {
  const { slug } = params;

  // Fetch disagreement
  const { data: disagreement, error: disagreementError } = await supabase
    .from('disagreements')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'published')
    .single();

  if (disagreementError || !disagreement) {
    throw error(404, 'Disagreement not found');
  }

  // Increment view count
  await supabase
    .from('disagreements')
    .update({ view_count: disagreement.view_count + 1 })
    .eq('id', disagreement.id);

  // Fetch Side A positions with guest info
  const { data: sideAPositions } = await supabase
    .from('positions')
    .select(`
      id,
      claim,
      reasoning,
      quote,
      context_tags,
      confidence,
      guests(id, name, title, company, image_url)
    `)
    .in('id', disagreement.side_a_position_ids || []);

  // Fetch Side B positions with guest info
  const { data: sideBPositions } = await supabase
    .from('positions')
    .select(`
      id,
      claim,
      reasoning,
      quote,
      context_tags,
      confidence,
      guests(id, name, title, company, image_url)
    `)
    .in('id', disagreement.side_b_position_ids || []);

  return {
    disagreement,
    sideAPositions: sideAPositions || [],
    sideBPositions: sideBPositions || []
  };
}
```

### 8.7 Guest Position Component

```svelte
<!-- apps/web/src/lib/components/GuestPosition.svelte -->
<script lang="ts">
  import type { Position } from '$lib/server/db';

  export let position: Position;

  function getInitials(name: string): string {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }
</script>

<div class="border-l-2 border-gray-200 pl-5">
  <!-- Guest info -->
  <div class="flex items-center gap-3 mb-3">
    {#if position.guests?.image_url}
      <img
        src={position.guests.image_url}
        alt={position.guests.name}
        class="w-10 h-10 rounded-full object-cover"
      />
    {:else}
      <div class="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center text-sm font-medium text-gray-600">
        {getInitials(position.guests?.name || 'UN')}
      </div>
    {/if}
    
    <div>
      <p class="font-medium text-gray-900">
        {position.guests?.name}
      </p>
      {#if position.guests?.title || position.guests?.company}
        <p class="text-sm text-gray-500">
          {[position.guests?.title, position.guests?.company].filter(Boolean).join(', ')}
        </p>
      {/if}
    </div>
  </div>

  <!-- Claim -->
  <p class="text-gray-900 mb-2">
    {position.claim}
  </p>

  <!-- Reasoning -->
  {#if position.reasoning}
    <p class="text-sm text-gray-600 mb-3">
      {position.reasoning}
    </p>
  {/if}

  <!-- Quote -->
  {#if position.quote}
    <blockquote class="text-sm text-gray-500 italic border-l-2 border-gray-300 pl-3 my-3">
      "{position.quote}"
    </blockquote>
  {/if}

  <!-- Context tags -->
  {#if position.context_tags?.length}
    <div class="flex flex-wrap gap-2 mt-3">
      {#each position.context_tags as tag}
        <span class="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
          {tag}
        </span>
      {/each}
    </div>
  {/if}
</div>
```

### 8.8 Context Matcher Component

```svelte
<!-- apps/web/src/lib/components/ContextMatcher.svelte -->
<script lang="ts">
  import type { Disagreement } from '$lib/server/db';

  export let disagreement: Disagreement;

  let context = {
    stage: '',
    size: '',
    market: '',
    productType: '',
    role: ''
  };

  let recommendation: string | null = null;
  let loading = false;
  let error: string | null = null;

  async function getRecommendation() {
    loading = true;
    error = null;

    try {
      const res = await fetch('/api/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          disagreementId: disagreement.id,
          context
        })
      });

      if (!res.ok) throw new Error('Failed to get recommendation');

      const data = await res.json();
      recommendation = data.recommendation;
    } catch (e) {
      error = 'Failed to generate recommendation. Please try again.';
    } finally {
      loading = false;
    }
  }

  $: canSubmit = context.stage && context.market;
</script>

<div class="space-y-4">
  <div class="grid grid-cols-2 gap-4">
    <label class="block">
      <span class="text-sm text-gray-600">Company Stage *</span>
      <select
        bind:value={context.stage}
        class="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-gray-500 focus:ring-gray-500"
      >
        <option value="">Select...</option>
        <option value="pre-seed">Pre-seed</option>
        <option value="seed">Seed</option>
        <option value="series-a">Series A</option>
        <option value="series-b">Series B</option>
        <option value="series-c+">Series C+</option>
        <option value="public">Public</option>
      </select>
    </label>

    <label class="block">
      <span class="text-sm text-gray-600">Team Size</span>
      <select
        bind:value={context.size}
        class="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-gray-500 focus:ring-gray-500"
      >
        <option value="">Select...</option>
        <option value="1-10">1-10</option>
        <option value="11-50">11-50</option>
        <option value="51-200">51-200</option>
        <option value="201-500">201-500</option>
        <option value="500+">500+</option>
      </select>
    </label>

    <label class="block">
      <span class="text-sm text-gray-600">Market *</span>
      <select
        bind:value={context.market}
        class="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-gray-500 focus:ring-gray-500"
      >
        <option value="">Select...</option>
        <option value="b2b">B2B</option>
        <option value="b2c">B2C</option>
        <option value="b2b2c">B2B2C</option>
      </select>
    </label>

    <label class="block">
      <span class="text-sm text-gray-600">Your Role</span>
      <select
        bind:value={context.role}
        class="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-gray-500 focus:ring-gray-500"
      >
        <option value="">Select...</option>
        <option value="founder">Founder/CEO</option>
        <option value="cpo">CPO/VP Product</option>
        <option value="pm">Product Manager</option>
        <option value="director">Director</option>
        <option value="ic">IC</option>
      </select>
    </label>
  </div>

  <button
    on:click={getRecommendation}
    disabled={!canSubmit || loading}
    class="w-full bg-gray-900 text-white py-2.5 rounded-lg font-medium hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
  >
    {loading ? 'Analyzing...' : 'Get Recommendation'}
  </button>

  {#if error}
    <div class="bg-red-50 text-red-700 p-3 rounded-lg text-sm">
      {error}
    </div>
  {/if}

  {#if recommendation}
    <div class="bg-white border border-gray-200 rounded-lg p-4">
      <h4 class="font-medium text-gray-900 mb-2">For Your Situation</h4>
      <p class="text-gray-700 whitespace-pre-line">{recommendation}</p>
    </div>
  {/if}
</div>
```

### 8.9 Context Matching API (with Rate Limiting)

```typescript
// apps/web/src/lib/server/ratelimit.ts

const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

export function checkRateLimit(
  identifier: string, 
  maxRequests: number = 10, 
  windowMs: number = 60000
): { allowed: boolean; remaining: number; resetIn: number } {
  const now = Date.now();
  const record = rateLimitMap.get(identifier);

  if (!record || now > record.resetTime) {
    rateLimitMap.set(identifier, { count: 1, resetTime: now + windowMs });
    return { allowed: true, remaining: maxRequests - 1, resetIn: windowMs };
  }

  if (record.count >= maxRequests) {
    return { 
      allowed: false, 
      remaining: 0, 
      resetIn: record.resetTime - now 
    };
  }

  record.count++;
  return { 
    allowed: true, 
    remaining: maxRequests - record.count, 
    resetIn: record.resetTime - now 
  };
}
```

```typescript
// apps/web/src/routes/api/match/+server.ts

import { json } from '@sveltejs/kit';
import { supabase } from '$lib/server/db';
import { checkRateLimit } from '$lib/server/ratelimit';
import { GoogleGenAI } from '@google/genai';
import { GEMINI_API_KEY } from '$env/static/private';

const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

export async function POST({ request, getClientAddress }) {
  // Rate limiting: 10 requests per minute per IP
  const clientIp = getClientAddress();
  const rateLimit = checkRateLimit(clientIp, 10, 60000);
  
  if (!rateLimit.allowed) {
    return json(
      { error: 'Too many requests. Please try again later.' },
      { 
        status: 429, 
        headers: { 
          'Retry-After': String(Math.ceil(rateLimit.resetIn / 1000)),
          'X-RateLimit-Remaining': '0'
        }
      }
    );
  }

  const { disagreementId, context } = await request.json();

  // Fetch disagreement with positions
  const { data: disagreement, error: fetchError } = await supabase
    .from('disagreements')
    .select('*')
    .eq('id', disagreementId)
    .single();

  if (fetchError || !disagreement) {
    return json({ error: 'Disagreement not found' }, { status: 404 });
  }

  // Fetch positions for both sides
  const { data: sideAPositions } = await supabase
    .from('positions')
    .select('claim, guests(name, company)')
    .in('id', disagreement.side_a_position_ids || []);

  const { data: sideBPositions } = await supabase
    .from('positions')
    .select('claim, guests(name, company)')
    .in('id', disagreement.side_b_position_ids || []);

  const prompt = `You are helping someone decide which advice to follow based on their specific context.

The Disagreement: ${disagreement.title}

Side A - ${disagreement.side_a_label}:
${sideAPositions?.map(p => `• ${p.guests?.name} (${p.guests?.company}): ${p.claim}`).join('\n')}

Side B - ${disagreement.side_b_label}:
${sideBPositions?.map(p => `• ${p.guests?.name} (${p.guests?.company}): ${p.claim}`).join('\n')}

User's Context:
• Company Stage: ${context.stage || 'Not specified'}
• Team Size: ${context.size || 'Not specified'}
• Market: ${context.market || 'Not specified'}
• Role: ${context.role || 'Not specified'}

Context Factors from our analysis:
${JSON.stringify(disagreement.context_factors, null, 2)}

Based on this user's specific context, which side of the disagreement is more applicable to them?

Return a JSON response with:
- recommendation: 2-3 sentence recommendation starting with "For your situation..."
- leaning: "side_a", "side_b", or "balanced"
- confidence: 0-1 how confident you are
- key_factors: up to 3 key factors that influenced this recommendation`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: prompt,
      config: {
        temperature: 0.3,
        maxOutputTokens: 500,
        responseMimeType: 'application/json'
      }
    });

    const result = JSON.parse(response.text || '{}');

    // Log context profile for analytics
    await supabase.from('context_profiles').insert({
      session_id: crypto.randomUUID(),
      company_stage: context.stage,
      company_size: context.size,
      product_type: context.productType,
      market: context.market,
      role: context.role
    });

    return json({
      recommendation: result.recommendation || 'Unable to generate recommendation',
      leaning: result.leaning,
      confidence: result.confidence,
      keyFactors: result.key_factors
    }, {
      headers: {
        'X-RateLimit-Remaining': String(rateLimit.remaining)
      }
    });
  } catch (error) {
    console.error('Context matching error:', error);
    return json({ error: 'Failed to generate recommendation' }, { status: 500 });
  }
}
```

---

## 9. Admin Dashboard

### 9.1 Admin Dashboard Page

```svelte
<!-- apps/web/src/routes/admin/+page.svelte -->
<script lang="ts">
  import { onMount } from 'svelte';

  export let data;

  const { 
    pendingDisagreements, 
    suggestedTopics, 
    pipelineProgress, 
    recentJobs 
  } = data;

  let activeTab: 'disagreements' | 'topics' | 'pipeline' = 'disagreements';

  async function publishDisagreement(id: string) {
    const res = await fetch('/api/admin/publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, action: 'publish' })
    });
    if (res.ok) location.reload();
  }

  async function setReview(id: string) {
    const res = await fetch('/api/admin/publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, action: 'review' })
    });
    if (res.ok) location.reload();
  }

  async function approveTopic(slug: string) {
    const res = await fetch('/api/admin/topics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug, action: 'approve' })
    });
    if (res.ok) location.reload();
  }

  async function mergeTopic(sourceSlug: string, targetSlug: string) {
    const res = await fetch('/api/admin/topics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        sourceSlug, 
        targetSlug, 
        action: 'merge' 
      })
    });
    if (res.ok) location.reload();
  }
</script>

<svelte:head>
  <title>Admin Dashboard | Disagreement Engine</title>
</svelte:head>

<div class="max-w-6xl mx-auto px-4 py-8">
  <header class="mb-8">
    <h1 class="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
    <p class="text-gray-600">Manage disagreements, topics, and pipeline</p>
  </header>

  <!-- Stats Overview -->
  <div class="grid grid-cols-4 gap-4 mb-8">
    <div class="bg-white border rounded-lg p-4">
      <p class="text-sm text-gray-500">Total Episodes</p>
      <p class="text-2xl font-bold">{pipelineProgress.total_episodes}</p>
    </div>
    <div class="bg-white border rounded-lg p-4">
      <p class="text-sm text-gray-500">Processed</p>
      <p class="text-2xl font-bold">{pipelineProgress.processed_episodes}</p>
    </div>
    <div class="bg-white border rounded-lg p-4">
      <p class="text-sm text-gray-500">Positions</p>
      <p class="text-2xl font-bold">{pipelineProgress.total_positions}</p>
    </div>
    <div class="bg-white border rounded-lg p-4">
      <p class="text-sm text-gray-500">Published</p>
      <p class="text-2xl font-bold">{pipelineProgress.published_disagreements}</p>
    </div>
  </div>

  <!-- Tabs -->
  <div class="border-b border-gray-200 mb-6">
    <nav class="flex gap-6">
      <button
        class="py-3 border-b-2 font-medium text-sm transition-colors {activeTab === 'disagreements' ? 'border-gray-900 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-700'}"
        on:click={() => activeTab = 'disagreements'}
      >
        Pending Review ({pendingDisagreements.length})
      </button>
      <button
        class="py-3 border-b-2 font-medium text-sm transition-colors {activeTab === 'topics' ? 'border-gray-900 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-700'}"
        on:click={() => activeTab = 'topics'}
      >
        Suggested Topics ({suggestedTopics.length})
      </button>
      <button
        class="py-3 border-b-2 font-medium text-sm transition-colors {activeTab === 'pipeline' ? 'border-gray-900 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-700'}"
        on:click={() => activeTab = 'pipeline'}
      >
        Pipeline
      </button>
    </nav>
  </div>

  <!-- Tab Content -->
  {#if activeTab === 'disagreements'}
    <div class="space-y-4">
      {#each pendingDisagreements as d}
        <div class="bg-white border rounded-lg p-4">
          <div class="flex items-start justify-between">
            <div>
              <span class="text-xs font-medium px-2 py-1 rounded {d.status === 'draft' ? 'bg-yellow-100 text-yellow-800' : 'bg-blue-100 text-blue-800'}">
                {d.status}
              </span>
              <h3 class="text-lg font-medium mt-2">{d.title}</h3>
              <p class="text-sm text-gray-500">
                Topic: {d.topic_slug} • {d.side_a_count + d.side_b_count} positions
              </p>
            </div>
            <div class="flex gap-2">
              <a
                href="/admin/disagreements/{d.id}"
                class="px-3 py-1.5 text-sm border rounded hover:bg-gray-50"
              >
                Edit
              </a>
              {#if d.status === 'draft'}
                <button
                  on:click={() => setReview(d.id)}
                  class="px-3 py-1.5 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                >
                  Mark for Review
                </button>
              {:else}
                <button
                  on:click={() => publishDisagreement(d.id)}
                  class="px-3 py-1.5 text-sm bg-green-600 text-white rounded hover:bg-green-700"
                >
                  Publish
                </button>
              {/if}
            </div>
          </div>
        </div>
      {:else}
        <p class="text-gray-500 text-center py-8">No pending disagreements to review</p>
      {/each}
    </div>

  {:else if activeTab === 'topics'}
    <div class="space-y-4">
      {#each suggestedTopics as t}
        <div class="bg-white border rounded-lg p-4">
          <div class="flex items-center justify-between">
            <div>
              <h3 class="font-medium">{t.name}</h3>
              <p class="text-sm text-gray-500">
                Slug: {t.slug} • Category: {t.category} • {t.position_count} positions
              </p>
            </div>
            <div class="flex gap-2">
              <button
                on:click={() => approveTopic(t.slug)}
                class="px-3 py-1.5 text-sm bg-green-600 text-white rounded hover:bg-green-700"
              >
                Approve
              </button>
              <select
                on:change={(e) => {
                  const target = e.currentTarget.value;
                  if (target) mergeTopic(t.slug, target);
                }}
                class="px-3 py-1.5 text-sm border rounded"
              >
                <option value="">Merge into...</option>
                {#each data.allTopics.filter(at => at.slug !== t.slug) as existing}
                  <option value={existing.slug}>{existing.name}</option>
                {/each}
              </select>
            </div>
          </div>
        </div>
      {:else}
        <p class="text-gray-500 text-center py-8">No suggested topics to review</p>
      {/each}
    </div>

  {:else if activeTab === 'pipeline'}
    <div class="space-y-6">
      <div class="bg-white border rounded-lg p-6">
        <h3 class="font-medium mb-4">Recent Jobs</h3>
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b">
              <th class="text-left py-2">Type</th>
              <th class="text-left py-2">Status</th>
              <th class="text-left py-2">Created</th>
              <th class="text-left py-2">Error</th>
            </tr>
          </thead>
          <tbody>
            {#each recentJobs as job}
              <tr class="border-b">
                <td class="py-2">{job.type}</td>
                <td class="py-2">
                  <span class="px-2 py-0.5 rounded text-xs {
                    job.status === 'completed' ? 'bg-green-100 text-green-800' :
                    job.status === 'failed' ? 'bg-red-100 text-red-800' :
                    job.status === 'processing' ? 'bg-blue-100 text-blue-800' :
                    'bg-gray-100 text-gray-800'
                  }">
                    {job.status}
                  </span>
                </td>
                <td class="py-2 text-gray-500">
                  {new Date(job.created_at).toLocaleString()}
                </td>
                <td class="py-2 text-red-600 text-xs max-w-xs truncate">
                  {job.error || '-'}
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
  {/if}
</div>
```

### 9.2 Admin Data Loading

```typescript
// apps/web/src/routes/admin/+page.server.ts

import { supabase } from '$lib/server/db';

export async function load() {
  // Pending disagreements
  const { data: pendingDisagreements } = await supabase
    .from('admin_pending_reviews')
    .select('*');

  // Suggested topics
  const { data: suggestedTopics } = await supabase
    .from('admin_suggested_topics')
    .select('*');

  // All approved topics (for merge dropdown)
  const { data: allTopics } = await supabase
    .from('topics')
    .select('slug, name')
    .eq('is_approved', true)
    .order('name');

  // Pipeline progress
  const { data: pipelineProgress } = await supabase
    .from('pipeline_progress')
    .select('*')
    .single();

  // Recent jobs
  const { data: recentJobs } = await supabase
    .from('processing_jobs')
    .select('id, type, status, error, created_at')
    .order('created_at', { ascending: false })
    .limit(20);

  return {
    pendingDisagreements: pendingDisagreements || [],
    suggestedTopics: suggestedTopics || [],
    allTopics: allTopics || [],
    pipelineProgress: pipelineProgress || {},
    recentJobs: recentJobs || []
  };
}
```

### 9.3 Admin API Routes

```typescript
// apps/web/src/routes/api/admin/publish/+server.ts

import { json } from '@sveltejs/kit';
import { supabase } from '$lib/server/db';

export async function POST({ request }) {
  const { id, action } = await request.json();

  let rpcName: string;
  switch (action) {
    case 'publish':
      rpcName = 'publish_disagreement';
      break;
    case 'review':
      rpcName = 'set_disagreement_review';
      break;
    case 'unpublish':
      rpcName = 'unpublish_disagreement';
      break;
    default:
      return json({ error: 'Invalid action' }, { status: 400 });
  }

  const { error } = await supabase.rpc(rpcName, {
    disagreement_id_param: id
  });

  if (error) {
    return json({ error: error.message }, { status: 500 });
  }

  return json({ success: true });
}
```

```typescript
// apps/web/src/routes/api/admin/topics/+server.ts

import { json } from '@sveltejs/kit';
import { supabase } from '$lib/server/db';

export async function POST({ request }) {
  const { slug, sourceSlug, targetSlug, action } = await request.json();

  if (action === 'approve') {
    const { error } = await supabase.rpc('approve_topic', {
      topic_slug_param: slug
    });

    if (error) {
      return json({ error: error.message }, { status: 500 });
    }
    return json({ success: true });
  }

  if (action === 'merge') {
    const { error } = await supabase.rpc('merge_topics', {
      source_slug: sourceSlug,
      target_slug: targetSlug
    });

    if (error) {
      return json({ error: error.message }, { status: 500 });
    }
    return json({ success: true });
  }

  return json({ error: 'Invalid action' }, { status: 400 });
}
```

### 9.4 Disagreement Edit Page

```svelte
<!-- apps/web/src/routes/admin/disagreements/[id]/+page.svelte -->
<script lang="ts">
  export let data;

  let { disagreement, sideAPositions, sideBPositions } = data;
  
  let formData = {
    title: disagreement.title,
    side_a_label: disagreement.side_a_label,
    side_b_label: disagreement.side_b_label,
    why_they_disagree: disagreement.why_they_disagree || '',
    reconciliation: disagreement.reconciliation || '',
    featured: disagreement.featured
  };

  let saving = false;

  async function save() {
    saving = true;
    const res = await fetch(`/api/admin/disagreements/${disagreement.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });
    saving = false;
    if (res.ok) {
      alert('Saved!');
    }
  }
</script>

<div class="max-w-4xl mx-auto px-4 py-8">
  <a href="/admin" class="text-sm text-gray-500 hover:text-gray-700 mb-4 inline-block">
    ← Back to Dashboard
  </a>

  <h1 class="text-2xl font-bold mb-8">Edit Disagreement</h1>

  <form on:submit|preventDefault={save} class="space-y-6">
    <div>
      <label class="block text-sm font-medium text-gray-700 mb-1">Title</label>
      <input
        type="text"
        bind:value={formData.title}
        class="w-full border rounded-lg px-3 py-2"
      />
    </div>

    <div class="grid grid-cols-2 gap-4">
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Side A Label</label>
        <input
          type="text"
          bind:value={formData.side_a_label}
          class="w-full border rounded-lg px-3 py-2"
        />
        <p class="text-xs text-gray-500 mt-1">{sideAPositions.length} positions</p>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Side B Label</label>
        <input
          type="text"
          bind:value={formData.side_b_label}
          class="w-full border rounded-lg px-3 py-2"
        />
        <p class="text-xs text-gray-500 mt-1">{sideBPositions.length} positions</p>
      </div>
    </div>

    <div>
      <label class="block text-sm font-medium text-gray-700 mb-1">Why They Disagree (Markdown)</label>
      <textarea
        bind:value={formData.why_they_disagree}
        rows="8"
        class="w-full border rounded-lg px-3 py-2 font-mono text-sm"
      />
    </div>

    <div>
      <label class="block text-sm font-medium text-gray-700 mb-1">Reconciliation (Markdown)</label>
      <textarea
        bind:value={formData.reconciliation}
        rows="8"
        class="w-full border rounded-lg px-3 py-2 font-mono text-sm"
      />
    </div>

    <div class="flex items-center gap-2">
      <input
        type="checkbox"
        id="featured"
        bind:checked={formData.featured}
        class="rounded"
      />
      <label for="featured" class="text-sm text-gray-700">Featured on homepage</label>
    </div>

    <div class="flex gap-3">
      <button
        type="submit"
        disabled={saving}
        class="px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 disabled:opacity-50"
      >
        {saving ? 'Saving...' : 'Save Changes'}
      </button>
      <a
        href="/d/{disagreement.slug}"
        target="_blank"
        class="px-4 py-2 border rounded-lg hover:bg-gray-50"
      >
        Preview →
      </a>
    </div>
  </form>
</div>
```

### 9.5 Loading Skeleton Component

```svelte
<!-- apps/web/src/lib/components/LoadingSkeleton.svelte -->
<script lang="ts">
  export let lines: number = 3;
  export let variant: 'text' | 'card' | 'avatar' = 'text';
</script>

{#if variant === 'text'}
  <div class="space-y-2 animate-pulse">
    {#each Array(lines) as _, i}
      <div 
        class="h-4 bg-gray-200 rounded" 
        style="width: {100 - (i * 15)}%"
      />
    {/each}
  </div>

{:else if variant === 'card'}
  <div class="border rounded-xl p-6 animate-pulse">
    <div class="h-4 bg-gray-200 rounded w-1/4 mb-4" />
    <div class="h-6 bg-gray-200 rounded w-3/4 mb-4" />
    <div class="flex gap-3">
      <div class="h-8 bg-gray-200 rounded w-24" />
      <div class="flex-1 h-2 bg-gray-200 rounded" />
      <div class="h-8 bg-gray-200 rounded w-24" />
    </div>
  </div>

{:else if variant === 'avatar'}
  <div class="flex items-center gap-3 animate-pulse">
    <div class="w-10 h-10 bg-gray-200 rounded-full" />
    <div class="space-y-2">
      <div class="h-4 bg-gray-200 rounded w-24" />
      <div class="h-3 bg-gray-200 rounded w-32" />
    </div>
  </div>
{/if}
```

### 9.6 Error Page

```svelte
<!-- apps/web/src/routes/+error.svelte -->
<script lang="ts">
  import { page } from '$app/stores';
</script>

<div class="min-h-screen flex items-center justify-center px-4">
  <div class="text-center">
    <h1 class="text-6xl font-bold text-gray-200 mb-4">
      {$page.status}
    </h1>
    <p class="text-xl text-gray-600 mb-8">
      {#if $page.status === 404}
        This page doesn't exist.
      {:else if $page.status === 500}
        Something went wrong on our end.
      {:else}
        {$page.error?.message || 'An error occurred'}
      {/if}
    </p>
    <a 
      href="/"
      class="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900"
    >
      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
      </svg>
      Back to home
    </a>
  </div>
</div>
```

---

## 10. Deployment & Automation

### 10.1 Environment Variables

```bash
# .env.example

# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_KEY=your-service-key

# GitHub (for syncing transcripts)
GITHUB_TOKEN=your-github-token

# AI APIs (Gemini only - no Claude needed)
GEMINI_API_KEY=your-gemini-key
```

### 10.2 GitHub Action for Weekly Sync

```yaml
# .github/workflows/weekly-sync.yml

name: Weekly Transcript Sync

on:
  schedule:
    # Every Sunday at midnight UTC
    - cron: '0 0 * * 0'
  workflow_dispatch:
    inputs:
      limit:
        description: 'Limit number of files to process (for testing)'
        required: false
        type: number

jobs:
  sync:
    runs-on: ubuntu-latest
    timeout-minutes: 60

    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Bun
        uses: oven-sh/setup-bun@v1
        with:
          bun-version: latest

      - name: Install dependencies
        run: cd pipeline && bun install

      - name: Sync transcripts from GitHub
        env:
          SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
          SUPABASE_SERVICE_KEY: ${{ secrets.SUPABASE_SERVICE_KEY }}
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
        run: |
          cd pipeline
          bun run cli.ts sync ${{ inputs.limit && format('--limit {0}', inputs.limit) || '' }}

      - name: Run ingest jobs
        env:
          SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
          SUPABASE_SERVICE_KEY: ${{ secrets.SUPABASE_SERVICE_KEY }}
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
        run: |
          cd pipeline
          bun run cli.ts run --type ingest --batch 10

      - name: Run extract jobs
        env:
          SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
          SUPABASE_SERVICE_KEY: ${{ secrets.SUPABASE_SERVICE_KEY }}
          GEMINI_API_KEY: ${{ secrets.GEMINI_API_KEY }}
        run: |
          cd pipeline
          bun run cli.ts run --type extract --batch 5

      - name: Run Gemini indexing
        env:
          SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
          SUPABASE_SERVICE_KEY: ${{ secrets.SUPABASE_SERVICE_KEY }}
          GEMINI_API_KEY: ${{ secrets.GEMINI_API_KEY }}
        run: |
          cd pipeline
          bun run cli.ts run --type index-gemini --batch 5

      - name: Report status
        env:
          SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
          SUPABASE_SERVICE_KEY: ${{ secrets.SUPABASE_SERVICE_KEY }}
        run: |
          cd pipeline
          bun run cli.ts status
```

### 10.3 Vercel Configuration

```json
// apps/web/vercel.json

{
  "framework": "sveltekit",
  "regions": ["sfo1"],
  "env": {
    "SUPABASE_URL": "@supabase_url",
    "SUPABASE_ANON_KEY": "@supabase_anon_key",
    "GEMINI_API_KEY": "@gemini_api_key"
  }
}
```

### 10.4 SvelteKit Config

```javascript
// apps/web/svelte.config.js

import adapter from '@sveltejs/adapter-vercel';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),
  kit: {
    adapter: adapter({
      runtime: 'nodejs20.x'
    })
  }
};

export default config;
```

---

## 11. Development Workflow

### 11.1 Initial Setup

```bash
# 1. Clone and setup
git clone <your-repo>
cd disagreement-engine

# 2. Install dependencies
cd pipeline && bun install
cd ../apps/web && bun install

# 3. Setup Supabase
# - Create project at supabase.com
# - Run migrations in Supabase SQL editor
# - Copy credentials to .env

# 4. Setup API keys
# - Get Anthropic API key
# - Get Gemini API key (optional)
# - Get GitHub token (for private repos)

# 5. Initialize Google File Search store (optional)
cd pipeline
bun run -e "
import { GeminiFileSearch } from './src/lib/gemini';
const gemini = new GeminiFileSearch();
await gemini.initializeStore();
"
```

### 11.2 Testing Workflow

```bash
# Phase 1: Test Ingestion (5 transcripts)
cd pipeline

# Preview sync
bun run cli.ts sync --limit 5 --dry-run

# Actually sync
bun run cli.ts sync --limit 5

# Run ingest jobs
bun run cli.ts run --type ingest --limit 5 --batch 2

# Check status
bun run cli.ts status

# Phase 2: Test Extraction (3 episodes)
bun run cli.ts run --type extract --limit 3 --batch 1

# Review extracted positions
# (Check Supabase dashboard or run SQL query)

# Phase 3: Test Detection
# Create detect jobs for topics with positions
bun run cli.ts detect-all --min 3

# Run detection
bun run cli.ts run --type detect --limit 3

# Phase 4: Scale Up
# Once satisfied with quality, process all
bun run cli.ts sync
bun run cli.ts run --type ingest --batch 10
bun run cli.ts run --type extract --batch 5
bun run cli.ts detect-all
bun run cli.ts run --type detect --batch 3
```

### 11.3 Local Development

```bash
# Terminal 1: Frontend dev server
cd apps/web
bun run dev

# Terminal 2: Pipeline commands as needed
cd pipeline
bun run cli.ts status
```

### 11.4 Deployment Checklist

```markdown
## Pre-Launch Checklist

### Database
- [ ] Run all migrations
- [ ] Seed topics taxonomy
- [ ] Verify RLS policies (if using)

### Pipeline
- [ ] Test full sync cycle locally
- [ ] Verify extraction quality on 20+ episodes
- [ ] Review and publish 10+ disagreements
- [ ] Set up GitHub Action secrets

### Frontend
- [ ] Deploy to Vercel
- [ ] Configure environment variables
- [ ] Test all pages
- [ ] Verify meta tags for social sharing

### Content
- [ ] Review featured disagreements
- [ ] Check analysis quality
- [ ] Verify all links work
```

### 11.5 Useful SQL Queries

```sql
-- Check extraction progress
SELECT 
  COUNT(*) as total,
  COUNT(*) FILTER (WHERE processed) as processed,
  COUNT(*) FILTER (WHERE gemini_indexed) as indexed
FROM episodes;

-- Positions by topic
SELECT 
  topic_slug,
  COUNT(*) as position_count
FROM positions
GROUP BY topic_slug
ORDER BY position_count DESC;

-- Disagreements status
SELECT 
  status,
  COUNT(*) as count
FROM disagreements
GROUP BY status;

-- Top guests by position count
SELECT 
  g.name,
  COUNT(p.id) as positions
FROM guests g
JOIN positions p ON g.id = p.guest_id
GROUP BY g.id, g.name
ORDER BY positions DESC
LIMIT 20;

-- Failed jobs
SELECT 
  type,
  error,
  attempts,
  created_at
FROM processing_jobs
WHERE status = 'failed'
ORDER BY created_at DESC;
```

---

## 12. Cost Estimates

### 12.1 Gemini Flash 3 Pricing

| Operation | Rate |
|-----------|------|
| Text/Image/Video Input | $0.50 per 1M tokens |
| Audio Input | $1.00 per 1M tokens |
| Text Output | $3.00 per 1M tokens |
| File Search Indexing | $0.15 per 1M tokens (one-time) |

### 12.2 Estimated Costs for Full Pipeline Run

#### Initial Indexing (One-Time)

| Item | Calculation | Cost |
|------|-------------|------|
| **Transcripts** | 284 episodes × ~15,000 tokens avg = 4.26M tokens | |
| **File Search Indexing** | 4.26M × $0.15/1M | **$0.64** |

#### Position Extraction (One-Time)

| Item | Calculation | Cost |
|------|-------------|------|
| **Input Tokens** | 284 episodes × 6 chunks × 8,000 tokens = 13.6M tokens | |
| **Prompt Overhead** | ~500 tokens × 1,704 chunks = 0.85M tokens | |
| **Total Input** | 14.45M × $0.50/1M | **$7.23** |
| **Output Tokens** | ~2,000 tokens × 1,704 chunks = 3.4M tokens | |
| **Total Output** | 3.4M × $3.00/1M | **$10.20** |
| **Subtotal Extraction** | | **$17.43** |

#### Disagreement Detection (One-Time)

| Item | Calculation | Cost |
|------|-------------|------|
| **Positions per Topic** | ~50 topics with ≥3 positions | |
| **Input Tokens** | 50 × ~5,000 tokens = 0.25M tokens | |
| **Input Cost** | 0.25M × $0.50/1M | **$0.13** |
| **Output Tokens** | 50 × ~2,000 tokens = 0.1M tokens | |
| **Output Cost** | 0.1M × $3.00/1M | **$0.30** |
| **Subtotal Detection** | | **$0.43** |

#### Total Initial Run

| Category | Cost |
|----------|------|
| File Search Indexing | $0.64 |
| Position Extraction | $17.43 |
| Disagreement Detection | $0.43 |
| **Total** | **$18.50** |

### 12.3 Ongoing Costs

#### Weekly Incremental Updates

| Item | Calculation | Cost |
|------|-------------|------|
| **New Episodes** | ~1-2 episodes/week | |
| **Extraction** | 2 × $0.06 per episode | ~$0.12/week |
| **Indexing** | 2 × ~$0.01 | ~$0.02/week |
| **Weekly Total** | | **~$0.14/week** |
| **Monthly Total** | | **~$0.60/month** |

#### Context Matching (User Interactions)

| Item | Calculation | Cost |
|------|-------------|------|
| **Per Request** | ~500 input + ~200 output tokens | |
| **Input** | 0.0005M × $0.50/1M | $0.00025 |
| **Output** | 0.0002M × $3.00/1M | $0.00060 |
| **Per Request** | | **~$0.00085** |
| **1,000 requests** | | **~$0.85** |
| **10,000 requests** | | **~$8.50** |

### 12.4 Cost Summary

| Scenario | Cost |
|----------|------|
| **Initial full pipeline** | ~$18.50 |
| **Monthly maintenance** | ~$2.50 |
| **Per 1,000 user interactions** | ~$0.85 |

**Notes:**
- Costs are estimates based on Gemini Flash 3 pricing as of January 2026
- Actual costs may vary based on transcript length and position density
- File Search storage is free; only indexing is charged
- Rate limiting protects against runaway costs from user interactions

### 12.5 Cost Optimization Tips

1. **Batch Processing**: Process all extraction jobs in one run to avoid repeated context loading
2. **Chunk Size**: 8,000 tokens per chunk balances quality vs. API calls
3. **Rate Limiting**: 10 requests/minute/IP prevents abuse of context matching
4. **Caching**: Cache context matching responses for identical inputs (future optimization)
5. **Selective Re-extraction**: Only re-extract positions for updated transcripts

---

## Appendix: Prompts Reference

### A.1 Position Extraction Prompt

See Section 6.9 for the full prompt file: `pipeline/prompts/extract-positions.md`

Key elements:
- Dynamic topic list from database
- Structured output format with Zod validation
- Context tags for filtering
- Confidence scoring
- Support for suggesting new topics

### A.2 Disagreement Detection Prompt

Located at: `pipeline/prompts/detect-disagreements.md`

```markdown
<!-- pipeline/prompts/detect-disagreements.md -->
# Disagreement Detection Prompt v1

You are analyzing positions from different podcast guests on the same topic to identify genuine disagreements.

## Topic
{topic}

## Positions from Various Guests
{positions}

## What Constitutes a Genuine Disagreement

A genuine disagreement means:
- Smart, experienced people hold opposing views on the same question
- Both sides have valid reasoning and evidence
- The disagreement isn't just about different contexts (though context matters)
- There's actual tension that would make someone have to choose

## For Each Disagreement, Provide

1. **title**: A clear question framing the disagreement
   - Good: "Should early-stage startups hire specialists?"
   - Bad: "Hiring approaches" or "Specialists"

2. **topic_slug**: The topic slug this disagreement belongs to

3. **side_a_label**: Short label for one side (≤50 chars)
   - Example: "For Specialists"

4. **side_a_position_ids**: Array of position UUIDs supporting this side

5. **side_b_label**: Short label for other side (≤50 chars)
   - Example: "For Generalists"

6. **side_b_position_ids**: Array of position UUIDs supporting this side

7. **why_they_disagree**: 2-3 paragraphs explaining:
   - What's the core tension?
   - What underlying beliefs drive each side?
   - Why do smart people land differently on this?

8. **reconciliation**: 2-3 paragraphs explaining:
   - When is Side A more likely to be right?
   - When is Side B more likely to be right?
   - What context variables determine which to follow?

9. **context_factors**: Object mapping factors to guidance
   Example:
   ```json
   {
     "company_stage": "early (pre-50) favors generalists, growth (50+) favors specialists",
     "product_complexity": "high complexity needs specialists earlier",
     "hiring_budget": "limited budget = generalists, ample = specialists"
   }
   ```

## Rules

- Only report genuine disagreements where smart people hold opposing views
- Don't force disagreements - if positions are complementary, explain why in `no_disagreements_reason`
- Be specific about context factors
- The reconciliation should be practically useful
- Usually 0-2 disagreements per topic

## Output Format

Return JSON matching this structure:
```json
{
  "disagreements": [...],
  "no_disagreements_reason": "Optional: explain if positions are complementary"
}
```
```

### A.3 Context Matching Prompt

Located at: `pipeline/prompts/context-matching.md`

```markdown
<!-- pipeline/prompts/context-matching.md -->
# Context Matching Prompt v1

You are helping someone decide which advice to follow based on their specific context.

## The Disagreement
{disagreement_title}

## Side A - {side_a_label}
{side_a_positions}

## Side B - {side_b_label}
{side_b_positions}

## User's Context
- Company Stage: {user_stage}
- Team Size: {user_size}
- Market: {user_market}
- Role: {user_role}

## Pre-Analyzed Context Factors
{context_factors}

## Instructions

Based on this user's specific context, determine which side of the disagreement is more applicable to them.

Return a JSON response with:
- **recommendation**: 2-3 sentence recommendation starting with "For your situation..."
- **leaning**: "side_a", "side_b", or "balanced"
- **confidence**: 0-1 how confident you are in this recommendation
- **key_factors**: Up to 3 key factors from their context that influenced this recommendation

Be direct, practical, and specific. Acknowledge nuance but give a clear recommendation.
```

---

## Quick Reference

### CLI Commands

```bash
pipeline sync [--force] [--limit N] [--dry-run]
pipeline run --type <type> [--batch N] [--limit N] [--dry-run]
pipeline status
pipeline test-ingest -n N
pipeline test-extract -n N
pipeline test-detect --topic <slug>
pipeline detect-all [--min N]
pipeline reset --confirm
```

### Job Types

| Type | Description | Dependencies |
|------|-------------|--------------|
| `ingest` | Load transcript from GitHub | None |
| `extract` | Extract positions with Claude | `ingest` |
| `index-gemini` | Upload to File Search | `extract` |
| `detect` | Find disagreements in topic | Positions exist |
| `analyze` | Generate analysis (future) | `detect` |

### Key URLs

- Supabase Dashboard: `https://supabase.com/dashboard`
- Vercel Dashboard: `https://vercel.com/dashboard`
- Transcript Repo: `https://github.com/ChatPRD/lennys-podcast-transcripts`
- Anthropic Console: `https://console.anthropic.com`
- Google AI Studio: `https://aistudio.google.com`
