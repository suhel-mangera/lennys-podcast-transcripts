// pipeline/src/sync.ts

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Octokit } from '@octokit/rest';
import { Logger } from './lib/logger';
import type { SyncResult } from './lib/types';

const REPO_OWNER = 'ChatPRD';
const REPO_NAME = 'lennys-podcast-transcripts';

interface SyncOptions {
  dryRun?: boolean;
}

export async function syncFromGitHub(options: SyncOptions = {}): Promise<SyncResult> {
  const logger = new Logger(options.dryRun ? 'dry-run' : 'live');
  
  const supabase = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_KEY!
  );

  const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });

  logger.info('Starting GitHub sync');

  // Create sync run record
  const { data: syncRun, error: syncError } = await supabase
    .from('sync_runs')
    .insert({ status: 'running' })
    .select()
    .single();

  if (syncError) {
    throw new Error(`Failed to create sync run: ${syncError.message}`);
  }

  try {
    // Get latest commit
    const { data: commit } = await octokit.repos.getCommit({
      owner: REPO_OWNER,
      repo: REPO_NAME,
      ref: 'main'
    });

    logger.info(`Latest commit: ${commit.sha.slice(0, 8)}`);

    // List all transcript files
    const { data: tree } = await octokit.git.getTree({
      owner: REPO_OWNER,
      repo: REPO_NAME,
      tree_sha: 'main',
      recursive: 'true'
    });

    const transcriptFiles = tree.tree
      .filter(item => 
        item.type === 'blob' && 
        item.path?.startsWith('episodes/') && 
        item.path?.endsWith('.md')
      );

    logger.info(`Found ${transcriptFiles.length} transcript files`);

    // Get existing episodes
    const { data: existingEpisodes } = await supabase
      .from('episodes')
      .select('youtube_id, file_sha');

    const existingMap = new Map(
      existingEpisodes?.map(e => [e.youtube_id, e.file_sha]) || []
    );

    let newCount = 0;
    let updatedCount = 0;
    let jobsCreated = 0;

    for (const file of transcriptFiles) {
      if (!file.path || !file.sha) continue;

      // Extract youtube_id from path (episodes/guest-name/video.md -> guest-name)
      const guestSlug = file.path.split('/')[1];
      const existingSha = existingMap.get(guestSlug);

      if (!existingSha) {
        // New episode
        newCount++;

        if (!options.dryRun) {
          const { error } = await supabase
            .from('processing_jobs')
            .insert({
              type: 'ingest',
              payload: { path: file.path, sha: file.sha, isNew: true },
              status: 'pending'
            });

          if (!error) jobsCreated++;
        }

        logger.info(`New: ${file.path}`);

      } else if (existingSha !== file.sha) {
        // Updated episode
        updatedCount++;

        if (!options.dryRun) {
          const { error } = await supabase
            .from('processing_jobs')
            .insert({
              type: 'ingest',
              payload: { path: file.path, sha: file.sha, isNew: false },
              status: 'pending'
            });

          if (!error) jobsCreated++;
        }

        logger.info(`Updated: ${file.path}`);
      }
    }

    // Update sync run
    await supabase
      .from('sync_runs')
      .update({
        status: 'completed',
        completed_at: new Date().toISOString(),
        commit_sha: commit.sha,
        episodes_found: transcriptFiles.length,
        episodes_new: newCount,
        episodes_updated: updatedCount
      })
      .eq('id', syncRun.id);

    logger.info(`Sync complete: ${newCount} new, ${updatedCount} updated, ${jobsCreated} jobs created`);

    return {
      syncRunId: syncRun.id,
      jobsCreated,
      episodesFound: transcriptFiles.length,
      episodesNew: newCount,
      episodesUpdated: updatedCount
    };

  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);

    await supabase
      .from('sync_runs')
      .update({
        status: 'failed',
        completed_at: new Date().toISOString(),
        errors: [{ error: msg, timestamp: new Date().toISOString() }]
      })
      .eq('id', syncRun.id);

    throw error;
  }
}

export async function createDetectionJobs(): Promise<number> {
  const logger = new Logger('live');
  
  const supabase = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_KEY!
  );

  // Get topics with at least 2 positions
  const { data: topics } = await supabase
    .from('topics')
    .select('slug, position_count')
    .gte('position_count', 2);

  if (!topics?.length) {
    logger.info('No topics with enough positions for detection');
    return 0;
  }

  logger.info(`Creating detection jobs for ${topics.length} topics`);

  let created = 0;
  for (const topic of topics) {
    const { error } = await supabase
      .from('processing_jobs')
      .insert({
        type: 'detect',
        payload: { topic_slug: topic.slug },
        status: 'pending'
      });

    if (!error) {
      created++;
    }
  }

  logger.info(`Created ${created} detection jobs`);
  return created;
}
