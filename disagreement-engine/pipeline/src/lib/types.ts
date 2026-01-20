// pipeline/src/lib/types.ts

import type { SupabaseClient } from '@supabase/supabase-js';
import type { GeminiClient } from './gemini';
import type { Logger } from './logger';

export type JobType = 'ingest' | 'extract' | 'detect' | 'analyze' | 'index-gemini';

export type JobStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'retrying';

export interface ProcessingJob {
  id: string;
  type: JobType;
  episode_id?: string;
  job_key: string;
  payload: Record<string, unknown>;
  status: JobStatus;
  attempts: number;
  max_attempts: number;
  result?: Record<string, unknown>;
  error?: string;
  started_at?: string;
  completed_at?: string;
  next_retry_at?: string;
  created_at: string;
}

export interface PipelineConfig {
  batchSize: number;
  maxRetries: number;
  retryDelayMs: number;
  dryRun: boolean;
  limit?: number;
  promptsDir: string;
}

export interface PipelineContext {
  supabase: SupabaseClient;
  gemini: GeminiClient;
  config: PipelineConfig;
  logger: Logger;
}

export interface JobProcessor<T = unknown> {
  type: JobType;
  process: (job: ProcessingJob, ctx: PipelineContext) => Promise<T>;
  onSuccess?: (job: ProcessingJob, result: T, ctx: PipelineContext) => Promise<void>;
  onError?: (job: ProcessingJob, error: Error, ctx: PipelineContext) => Promise<void>;
}

export interface RunResult {
  processed: number;
  succeeded: number;
  failed: number;
}

export interface SyncResult {
  syncRunId: string;
  jobsCreated: number;
  episodesFound: number;
  episodesNew: number;
  episodesUpdated: number;
}

export interface TranscriptMetadata {
  guest: string;
  title: string;
  youtube_url?: string;
  video_id?: string;
  description?: string;
  duration_seconds?: number;
  view_count?: number;
}
