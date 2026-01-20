// apps/web/src/routes/api/match/+server.ts

import { json, error } from '@sveltejs/kit';
import { GoogleGenAI } from '@google/genai';
import { supabaseAdmin } from '$lib/server/supabase';
import { GEMINI_API_KEY } from '$env/static/private';
import { z } from 'zod';
import type { RequestHandler } from './$types';

// Rate limiting (simple in-memory)
const rateLimiter = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 10; // requests per minute
const RATE_WINDOW = 60000; // 1 minute

// Request validation schema
const RequestSchema = z.object({
  disagreementId: z.string().uuid(),
  context: z.object({
    company_stage: z.string().min(1),
    company_size: z.string().optional(),
    product_type: z.string().optional(),
    market: z.string().min(1),
    role: z.string().optional(),
    challenge: z.string().optional()
  })
});

// Response validation schema
const ResponseSchema = z.object({
  recommendation: z.string().min(50).max(500),
  leaning: z.enum(['side_a', 'side_b', 'balanced']),
  confidence: z.number().min(0).max(1),
  key_factors: z.array(z.string()).max(3)
});

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
  // Rate limiting
  const clientIp = getClientAddress();
  const now = Date.now();
  const limiter = rateLimiter.get(clientIp) || { count: 0, resetAt: now + RATE_WINDOW };
  
  if (now > limiter.resetAt) {
    limiter.count = 0;
    limiter.resetAt = now + RATE_WINDOW;
  }
  
  if (limiter.count >= RATE_LIMIT) {
    throw error(429, 'Too many requests. Please wait a minute.');
  }
  
  limiter.count++;
  rateLimiter.set(clientIp, limiter);

  // Validate request
  let body: z.infer<typeof RequestSchema>;
  try {
    const rawBody = await request.json();
    body = RequestSchema.parse(rawBody);
  } catch (e) {
    throw error(400, 'Invalid request body');
  }

  const { disagreementId, context } = body;

  // Fetch disagreement
  const { data: disagreement, error: fetchError } = await supabaseAdmin
    .from('disagreements')
    .select(`
      *,
      topics(name)
    `)
    .eq('id', disagreementId)
    .single();

  if (fetchError || !disagreement) {
    throw error(404, 'Disagreement not found');
  }

  // Fetch positions for each side
  const { data: sideAPositions } = await supabaseAdmin
    .from('positions')
    .select('claim, reasoning, context_tags, guests(name, company)')
    .in('id', disagreement.side_a_position_ids || []);

  const { data: sideBPositions } = await supabaseAdmin
    .from('positions')
    .select('claim, reasoning, context_tags, guests(name, company)')
    .in('id', disagreement.side_b_position_ids || []);

  // Build prompt
  const prompt = `You are an expert advisor helping someone decide between two perspectives based on their specific context.

## The Debate: ${disagreement.title}

### Side A: ${disagreement.side_a_label}
${sideAPositions?.map(p => `- ${(p.guests as {name: string}).name}: "${p.claim}"`).join('\n')}

### Side B: ${disagreement.side_b_label}
${sideBPositions?.map(p => `- ${(p.guests as {name: string}).name}: "${p.claim}"`).join('\n')}

### Why They Disagree
${disagreement.why_they_disagree || 'Not provided'}

### When Each Side is Right
${disagreement.reconciliation || 'Not provided'}

## User's Context
- Company Stage: ${context.company_stage}
- Market: ${context.market}
${context.company_size ? `- Company Size: ${context.company_size}` : ''}
${context.product_type ? `- Product Type: ${context.product_type}` : ''}
${context.role ? `- Role: ${context.role}` : ''}
${context.challenge ? `- Current Challenge: ${context.challenge}` : ''}

## Your Task
Based on this person's specific context, provide guidance on which perspective is more applicable to their situation.

Return JSON with:
- recommendation: 2-3 sentences of specific, actionable guidance (50-500 chars)
- leaning: "side_a", "side_b", or "balanced"
- confidence: 0.0-1.0 how confident you are
- key_factors: array of 1-3 factors that influenced your recommendation

Be specific to their context. Don't be wishy-washy - commit to a leaning when the context clearly favors one side.`;

  // Call Gemini
  const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
  
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      temperature: 0.3,
      maxOutputTokens: 500,
      responseMimeType: 'application/json'
    }
  });

  const text = response.text || '{}';
  let result: z.infer<typeof ResponseSchema>;
  
  try {
    result = ResponseSchema.parse(JSON.parse(text));
  } catch (e) {
    console.error('Invalid LLM response:', text);
    throw error(500, 'Failed to generate recommendation');
  }

  // Save context profile for analytics (fire and forget)
  supabaseAdmin
    .from('context_profiles')
    .insert({
      session_id: clientIp,
      ...context
    })
    .then();

  return json(result);
};
