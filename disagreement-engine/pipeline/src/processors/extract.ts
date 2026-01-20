// pipeline/src/processors/extract.ts

import type { JobProcessor, ProcessingJob, PipelineContext } from '../lib/types';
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
    const promptLoader = getPromptLoader();
    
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

    // Fetch existing topics
    const { data: topics } = await ctx.supabase
      .from('topics')
      .select('slug, name, category')
      .eq('is_approved', true);

    const topicList = topics?.map(t => `- ${t.slug}: ${t.name} (${t.category})`).join('\n') || '';

    // Chunk transcript
    const chunks = chunkTranscript(episode.transcript, 8000);
    ctx.logger.info(`Split into ${chunks.length} chunks`);

    const allPositions: ExtractedPosition[] = [];
    const suggestedTopics: Set<string> = new Set();

    for (let i = 0; i < chunks.length; i++) {
      ctx.logger.info(`Processing chunk ${i + 1}/${chunks.length}`);

      const prompt = promptLoader.render('extract-positions', {
        guest_name: episode.guests.name,
        company: episode.guests.company || 'Unknown',
        topic_list: topicList,
        transcript: chunks[i]
      });

      try {
        const response = await ctx.gemini.generateJSON<unknown>({ prompt });
        
        const validated = validateLLMOutput(
          ExtractionResponseSchema, 
          response, 
          ctx.logger
        );

        allPositions.push(...validated.positions);
        validated.suggested_topics?.forEach(t => suggestedTopics.add(t.slug));
        
        ctx.logger.info(`  Found ${validated.positions.length} positions in chunk`);
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : String(error);
        ctx.logger.warn(`  Failed to process chunk ${i + 1}: ${msg}`);
      }

      // Delay between chunks - reduce or remove for paid Gemini plans
      const chunkDelay = parseInt(process.env.GEMINI_CHUNK_DELAY_MS || '50');
      if (chunkDelay > 0) await sleep(chunkDelay);
    }

    // Deduplicate
    const deduplicated = deduplicatePositions(allPositions);
    ctx.logger.info(`Deduplicated: ${allPositions.length} -> ${deduplicated.length} positions`);

    // Store positions
    for (const pos of deduplicated) {
      // Get or create topic
      const { data: topicSlug } = await ctx.supabase.rpc('get_or_create_topic', {
        slug_param: pos.topic,
        name_param: pos.suggested_topic_name || null,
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
    const key = `${pos.topic}:${pos.claim.slice(0, 50).toLowerCase()}`;
    
    if (!seen.has(key)) {
      seen.set(key, pos);
    } else {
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
