// pipeline/src/lib/schemas.ts

import { z } from 'zod';
import type { Logger } from './logger';

// ============================================
// POSITION EXTRACTION SCHEMA
// ============================================

export const ExtractedPositionSchema = z.object({
  topic: z.string().describe('Topic slug or suggested new topic'),
  suggested_topic_name: z.string().optional().describe('Human-readable name if suggesting new topic'),
  claim: z.string().min(10).max(500).describe('Core position in one sentence'),
  reasoning: z.string().min(10).max(1000).describe('Why they hold this view'),
  quote: z.string().max(500).describe('Verbatim quote under 75 words'),
  context_tags: z.array(z.string()).describe('Applicability conditions'),
  confidence: z.number().int().min(1).max(5).describe('Conviction level 1-5')
});

export const SuggestedTopicSchema = z.object({
  slug: z.string(),
  name: z.string(),
  category: z.enum(['strategy', 'growth', 'product', 'org', 'execution', 'leadership', 'other'])
});

export const ExtractionResponseSchema = z.object({
  positions: z.array(ExtractedPositionSchema),
  suggested_topics: z.array(SuggestedTopicSchema).optional()
});

export type ExtractedPosition = z.infer<typeof ExtractedPositionSchema>;
export type SuggestedTopic = z.infer<typeof SuggestedTopicSchema>;
export type ExtractionResponse = z.infer<typeof ExtractionResponseSchema>;

// ============================================
// DISAGREEMENT DETECTION SCHEMA
// ============================================

export const DetectedDisagreementSchema = z.object({
  title: z.string().min(10).max(200).describe('Question framing the disagreement'),
  topic_slug: z.string(),
  side_a_label: z.string().max(50).describe('Short label for side A'),
  side_a_position_ids: z.array(z.string()),
  side_b_label: z.string().max(50).describe('Short label for side B'),
  side_b_position_ids: z.array(z.string()),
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
