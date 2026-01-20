// pipeline/src/processors/index-gemini.ts

import type { JobProcessor, ProcessingJob, PipelineContext } from '../lib/types';

interface IndexResult {
  episodeId: string;
  episodeTitle: string;
  indexed: boolean;
}

export const indexGeminiProcessor: JobProcessor<IndexResult> = {
  type: 'index-gemini',

  async process(job: ProcessingJob, ctx: PipelineContext): Promise<IndexResult> {
    // Fetch episode with guest info
    const { data: episode, error: fetchError } = await ctx.supabase
      .from('episodes')
      .select('*, guests(*)')
      .eq('id', job.episode_id)
      .single();

    if (fetchError || !episode) {
      throw new Error(`Failed to fetch episode: ${fetchError?.message}`);
    }

    ctx.logger.info(`Indexing for Gemini File Search: ${episode.title}`);

    // Upload to Gemini File Search
    await ctx.gemini.uploadTranscript(
      episode.id,
      episode.guests.name,
      episode.title,
      episode.transcript,
      {
        guest_slug: episode.guests.slug,
        guest_name: episode.guests.name,
        company: episode.guests.company || '',
        episode_id: episode.id
      }
    );

    // Mark episode as indexed
    await ctx.supabase
      .from('episodes')
      .update({ gemini_indexed: true })
      .eq('id', episode.id);

    ctx.logger.info(`Indexed: ${episode.title}`);

    return {
      episodeId: episode.id,
      episodeTitle: episode.title,
      indexed: true
    };
  }
};
