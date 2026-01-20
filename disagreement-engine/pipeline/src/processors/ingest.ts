// pipeline/src/processors/ingest.ts

import { Octokit } from '@octokit/rest';
import * as yaml from 'yaml';
import { readFile } from 'fs/promises';
import { join } from 'path';
import type { JobProcessor, ProcessingJob, PipelineContext, TranscriptMetadata } from '../lib/types';

const REPO_OWNER = 'ChatPRD';
const REPO_NAME = 'lennys-podcast-transcripts';

interface IngestResult {
  episodeId: string;
  guestId: string;
  title: string;
  isNew: boolean;
}

async function fetchFileContent(path: string, sha: string, logger: PipelineContext['logger']): Promise<string> {
  // Check if LOCAL_REPO_PATH is set - use local filesystem
  const localRepoPath = process.env.LOCAL_REPO_PATH;
  
  if (localRepoPath) {
    logger.info(`Reading from local filesystem: ${path}`);
    const fullPath = join(localRepoPath, path);
    return await readFile(fullPath, 'utf-8');
  }
  
  // Fallback to GitHub API
  logger.info(`Fetching from GitHub: ${path}`);
  const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });
  
  const { data } = await octokit.repos.getContent({
    owner: REPO_OWNER,
    repo: REPO_NAME,
    path,
    ref: 'main'  // Use main branch instead of specific SHA
  }) as { data: { content: string } };

  return Buffer.from(data.content, 'base64').toString('utf-8');
}

export const ingestProcessor: JobProcessor<IngestResult> = {
  type: 'ingest',

  async process(job: ProcessingJob, ctx: PipelineContext): Promise<IngestResult> {
    const { path, sha, isNew } = job.payload as { path: string; sha: string; isNew: boolean };

    ctx.logger.info(`Fetching file: ${path}`);

    const content = await fetchFileContent(path, sha, ctx.logger);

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
      .insert({
        type: 'extract',
        episode_id: result.episodeId,
        status: 'pending'
      });

    if (error && !error.message.includes('duplicate')) {
      ctx.logger.warn('Failed to create extract job', error);
    } else {
      ctx.logger.info(`Created extract job for episode ${result.episodeId}`);
    }
  }
};
