// apps/web/src/lib/types/index.ts

export interface Guest {
  id: string;
  name: string;
  slug: string;
  title?: string;
  company?: string;
  company_context?: Record<string, unknown>;
  twitter?: string;
  linkedin?: string;
  image_url?: string;
}

export interface Episode {
  id: string;
  guest_id: string;
  title: string;
  youtube_url?: string;
  youtube_id?: string;
  description?: string;
  recorded_date?: string;
  duration_seconds?: number;
  view_count?: number;
  transcript?: string;
  processed: boolean;
  gemini_indexed: boolean;
  guests?: Guest;
}

export interface Topic {
  id: string;
  slug: string;
  name: string;
  category: string;
  description?: string;
  is_suggested: boolean;
  is_approved: boolean;
  parent_slug?: string;
  aliases: string[];
  position_count: number;
  disagreement_count: number;
}

export interface Position {
  id: string;
  episode_id: string;
  guest_id: string;
  topic_slug: string;
  claim: string;
  reasoning?: string;
  quote?: string;
  context_tags: string[];
  suggested_topics: string[];
  confidence: number;
  timestamp_seconds?: number;
  guests?: Guest;
  episodes?: Episode;
}

export interface Disagreement {
  id: string;
  slug: string;
  title: string;
  topic_slug: string;
  subtitle?: string;
  side_a_label: string;
  side_a_position_ids: string[];
  side_b_label: string;
  side_b_position_ids: string[];
  why_they_disagree?: string;
  reconciliation?: string;
  context_factors: Record<string, string>;
  status: 'draft' | 'review' | 'published';
  featured: boolean;
  view_count: number;
  created_at: string;
  updated_at: string;
  topics?: Topic;
}

export interface ContextProfile {
  company_stage?: string;
  company_size?: string;
  product_type?: string;
  market?: string;
  role?: string;
  challenge?: string;
}

export interface ContextMatchResult {
  recommendation: string;
  leaning: 'side_a' | 'side_b' | 'balanced';
  confidence: number;
  key_factors: string[];
}
