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
import { GeminiClient, getGeminiClient } from './gemini';
import { initPromptLoader } from './prompts';

export class PipelineRunner {
  private supabase: SupabaseClient;
  private gemini: GeminiClient;
  private config: PipelineConfig;
  private logger: Logger;
  private processors: Map<string, JobProcessor> = new Map();

  constructor(config: PipelineConfig) {
    this.supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_KEY!
    );
    this.gemini = getGeminiClient();
    this.config = config;
    this.logger = new Logger(config.dryRun ? 'dry-run' : 'live');
    
    // Initialize prompt loader
    initPromptLoader(config.promptsDir);
  }

  registerProcessor(processor: JobProcessor): void {
    this.processors.set(processor.type, processor);
    this.logger.info(`Registered processor: ${processor.type}`);
  }

  async runPendingJobs(type?: string): Promise<RunResult> {
    const limit = pLimit(this.config.batchSize);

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

    const results = await Promise.allSettled(
      jobs.map(job => limit(() => this.processJob(job as ProcessingJob)))
    );

    const succeeded = results.filter(r => r.status === 'fulfilled').length;
    const failed = results.filter(r => r.status === 'rejected').length;

    this.logger.info(`Batch completed: ${succeeded} succeeded, ${failed} failed`);

    return { processed: jobs.length, succeeded, failed };
  }

  private async processJob(job: ProcessingJob): Promise<void> {
    const processor = this.processors.get(job.type);
    
    if (!processor) {
      throw new Error(`No processor registered for type: ${job.type}`);
    }

    const ctx: PipelineContext = {
      supabase: this.supabase,
      gemini: this.gemini,
      config: this.config,
      logger: this.logger.child({ jobId: job.id, type: job.type })
    };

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

      await this.updateJobStatus(job.id, 'completed', {
        completed_at: new Date().toISOString(),
        result: result as Record<string, unknown>
      });

      if (processor.onSuccess) {
        await processor.onSuccess(job, result, ctx);
      }

      ctx.logger.info('Processing completed', result);

    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      ctx.logger.error('Processing failed', { error: errorMessage });

      const shouldRetry = job.attempts + 1 < job.max_attempts;

      if (shouldRetry) {
        const delayMs = this.config.retryDelayMs * Math.pow(2, job.attempts);
        const nextRetry = new Date(Date.now() + delayMs);

        await this.updateJobStatus(job.id, 'retrying', {
          error: errorMessage,
          next_retry_at: nextRetry.toISOString()
        });

        ctx.logger.info(`Scheduled retry at ${nextRetry.toISOString()}`);
      } else {
        await this.updateJobStatus(job.id, 'failed', {
          error: errorMessage,
          completed_at: new Date().toISOString()
        });

        if (processor.onError) {
          await processor.onError(job, error as Error, ctx);
        }

        ctx.logger.error('Max retries exceeded, job failed');
      }

      throw error;
    }
  }

  private async updateJobStatus(
    jobId: string,
    status: JobStatus,
    updates: Record<string, unknown>
  ): Promise<void> {
    const { error } = await this.supabase
      .from('processing_jobs')
      .update({ status, ...updates })
      .eq('id', jobId);

    if (error) {
      this.logger.error('Failed to update job status', { jobId, status, error });
    }
  }

  async getStatus(): Promise<Record<string, unknown>> {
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
