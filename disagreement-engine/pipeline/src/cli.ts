#!/usr/bin/env bun
// pipeline/src/cli.ts

import { Command } from 'commander';
import { join } from 'path';
import { PipelineRunner } from './lib/runner';
import { syncFromGitHub, createDetectionJobs } from './sync';
import { 
  ingestProcessor, 
  extractProcessor, 
  detectProcessor, 
  indexGeminiProcessor 
} from './processors';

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
  .description('Sync transcripts from GitHub and create ingest jobs')
  .option('-n, --dry-run', 'Show what would be synced without making changes')
  .action(async (options) => {
    try {
      const result = await syncFromGitHub({ dryRun: options.dryRun });
      console.log('\nSync completed:');
      console.log(`  Episodes found: ${result.episodesFound}`);
      console.log(`  New episodes: ${result.episodesNew}`);
      console.log(`  Updated episodes: ${result.episodesUpdated}`);
      console.log(`  Jobs created: ${result.jobsCreated}`);
    } catch (error) {
      console.error('Sync failed:', error);
      process.exit(1);
    }
  });

// ============================================
// RUN COMMAND
// ============================================
program
  .command('run')
  .description('Run pending processing jobs')
  .option('-t, --type <type>', 'Job type to run (ingest|extract|detect|index-gemini)')
  .option('-n, --dry-run', 'Show what would be processed without making changes')
  .option('-l, --limit <number>', 'Maximum number of jobs to process', parseInt)
  .option('-b, --batch-size <number>', 'Concurrent job limit', parseInt, 5)
  .action(async (options) => {
    const runner = new PipelineRunner({
      batchSize: options.batchSize || 5,
      maxRetries: 3,
      retryDelayMs: 5000,
      dryRun: options.dryRun || false,
      limit: options.limit,
      promptsDir: join(process.cwd(), 'prompts')
    });

    runner.registerProcessor(ingestProcessor);
    runner.registerProcessor(extractProcessor);
    runner.registerProcessor(detectProcessor);
    runner.registerProcessor(indexGeminiProcessor);

    try {
      const result = await runner.runPendingJobs(options.type);
      console.log('\nRun completed:');
      console.log(`  Processed: ${result.processed}`);
      console.log(`  Succeeded: ${result.succeeded}`);
      console.log(`  Failed: ${result.failed}`);
    } catch (error) {
      console.error('Run failed:', error);
      process.exit(1);
    }
  });

// ============================================
// DETECT COMMAND
// ============================================
program
  .command('detect')
  .description('Create detection jobs for topics with enough positions')
  .action(async () => {
    try {
      const count = await createDetectionJobs();
      console.log(`Created ${count} detection jobs`);
    } catch (error) {
      console.error('Detection job creation failed:', error);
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
    const runner = new PipelineRunner({
      batchSize: 5,
      maxRetries: 3,
      retryDelayMs: 5000,
      dryRun: true,
      promptsDir: join(process.cwd(), 'prompts')
    });

    try {
      const status = await runner.getStatus();
      console.log('\nPipeline Status:');
      console.log('\nJob Summary:');
      console.table(status.summary);
      console.log('\nProgress:');
      console.log(status.progress);
    } catch (error) {
      console.error('Status check failed:', error);
      process.exit(1);
    }
  });

// ============================================
// GEMINI COMMANDS
// ============================================
program
  .command('gemini:init')
  .description('Initialize Gemini File Search store')
  .action(async () => {
    const { getGeminiClient } = await import('./lib/gemini');
    const gemini = getGeminiClient();

    try {
      const storeName = await gemini.initializeStore();
      console.log(`Store ready: ${storeName}`);
    } catch (error) {
      console.error('Failed to initialize store:', error);
      process.exit(1);
    }
  });

program
  .command('gemini:search <query>')
  .description('Test search against Gemini File Search')
  .action(async (query) => {
    const { getGeminiClient } = await import('./lib/gemini');
    const gemini = getGeminiClient();

    try {
      const result = await gemini.search(query);
      console.log('\nSearch Results:');
      console.log(result.text);
      console.log('\nCitations:', JSON.stringify(result.citations, null, 2));
    } catch (error) {
      console.error('Search failed:', error);
      process.exit(1);
    }
  });

program
  .command('gemini:list')
  .description('List indexed documents')
  .action(async () => {
    const { getGeminiClient } = await import('./lib/gemini');
    const gemini = getGeminiClient();

    try {
      const docs = await gemini.listDocuments();
      console.log(`\nIndexed documents: ${docs.length}`);
      docs.forEach((doc: unknown) => {
        const d = doc as { name?: string };
        console.log(`  - ${d.name}`);
      });
    } catch (error) {
      console.error('List failed:', error);
      process.exit(1);
    }
  });

program.parse();
