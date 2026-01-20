# Disagreement Engine

**When experts disagree, who's right?**

A web application that extracts, identifies, and contextualizes contradictory advice from Lenny's Podcast transcripts. Helps users navigate conflicting expert opinions by matching recommendations to their specific context.

## Architecture

```
disagreement-engine/
├── apps/web/          # SvelteKit frontend
├── pipeline/          # Bun data pipeline
├── supabase/          # Database migrations
└── .github/workflows/ # Automation
```

## Tech Stack

- **Frontend**: SvelteKit + Tailwind CSS + Vercel
- **Backend**: Supabase (PostgreSQL + Edge Functions)
- **AI**: Gemini 2.0 Flash + Gemini File Search
- **Pipeline**: Bun + TypeScript
- **Automation**: GitHub Actions

## Quick Start

### Prerequisites

- [Bun](https://bun.sh) installed
- Supabase project created
- Gemini API key
- GitHub token (for syncing transcripts)

### 1. Install Dependencies

```bash
cd disagreement-engine
bun install
```

### 2. Set Up Environment

Create `.env` files:

**Pipeline** (`pipeline/.env`):
```
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=your-service-key
GEMINI_API_KEY=your-gemini-api-key
GITHUB_TOKEN=your-github-token
```

**Frontend** (`apps/web/.env`):
```
PUBLIC_SUPABASE_URL=https://your-project.supabase.co
PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_KEY=your-service-key
GEMINI_API_KEY=your-gemini-api-key
```

### 3. Set Up Database

Run the migrations in Supabase SQL Editor:
1. `supabase/migrations/001_initial.sql`
2. `supabase/migrations/002_pipeline.sql`
3. `supabase/migrations/003_functions.sql`

### 4. Initialize Gemini Store

```bash
cd pipeline
bun run src/cli.ts gemini:init
```

### 5. Run the Pipeline

```bash
# Sync transcripts from GitHub
bun run src/cli.ts sync

# Run all pending jobs
bun run src/cli.ts run

# Or run specific job types
bun run src/cli.ts run --type ingest
bun run src/cli.ts run --type extract
bun run src/cli.ts run --type detect
bun run src/cli.ts run --type index-gemini

# Check status
bun run src/cli.ts status
```

### 6. Start the Frontend

```bash
cd apps/web
bun run dev
```

## Pipeline Commands

```bash
# Sync transcripts from GitHub repo
bun run src/cli.ts sync
bun run src/cli.ts sync --dry-run  # Preview changes

# Run pending jobs
bun run src/cli.ts run
bun run src/cli.ts run --type extract --limit 10
bun run src/cli.ts run --batch-size 3

# Create detection jobs for topics with positions
bun run src/cli.ts detect

# Check pipeline status
bun run src/cli.ts status

# Gemini operations
bun run src/cli.ts gemini:init
bun run src/cli.ts gemini:list
bun run src/cli.ts gemini:search "product market fit"
```

## Data Flow

1. **Sync**: Fetches transcript files from GitHub repo
2. **Ingest**: Parses transcripts, creates guest/episode records
3. **Extract**: Uses LLM to extract positions from transcripts
4. **Detect**: Analyzes positions to find disagreements
5. **Index**: Uploads transcripts to Gemini File Search

## Admin Dashboard

Access at `/admin` to:
- View pipeline progress
- Review and publish disagreements
- Approve suggested topics
- Monitor job queue

## Estimated Costs

Based on Gemini Flash 3 pricing:

| Resource | Estimated Monthly Cost |
|----------|----------------------|
| Initial indexing (300 episodes) | ~$3-5 one-time |
| Position extraction | ~$15-20 one-time |
| Disagreement detection | ~$5-10 one-time |
| Context matching (per 1K queries) | ~$0.50 |

## License

MIT
