// pipeline/src/processors/detect.ts

import type { JobProcessor, ProcessingJob, PipelineContext } from '../lib/types';
import { 
  DetectionResponseSchema, 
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
    const { topic_slug } = job.payload as { topic_slug: string };
    const promptLoader = getPromptLoader();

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
    const positionsText = positions.map(p => {
      const guest = p.guests as { name: string; company?: string };
      return `[ID: ${p.id}] ${guest.name} (${guest.company || 'Unknown'}):
Claim: ${p.claim}
Reasoning: ${p.reasoning || 'Not provided'}
Context: ${p.context_tags?.join(', ') || 'General'}
Confidence: ${p.confidence}/5`;
    }).join('\n\n---\n\n');

    const prompt = promptLoader.render('detect-disagreements', {
      topic: topic_slug.replace(/-/g, ' '),
      positions: positionsText
    });

    const response = await ctx.gemini.generateJSON<unknown>({ prompt });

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
          status: 'draft'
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
