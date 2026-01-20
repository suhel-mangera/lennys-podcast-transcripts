// apps/web/src/routes/d/[slug]/+page.server.ts

import { supabase } from '$lib/supabase';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
  // Fetch disagreement with topic
  const { data: disagreement, error: fetchError } = await supabase
    .from('disagreements')
    .select(`
      *,
      topics(*)
    `)
    .eq('slug', params.slug)
    .eq('status', 'published')
    .single();

  if (fetchError || !disagreement) {
    throw error(404, 'Disagreement not found');
  }

  // Increment view count (fire and forget)
  supabase
    .from('disagreements')
    .update({ view_count: disagreement.view_count + 1 })
    .eq('id', disagreement.id)
    .then();

  // Fetch side A positions
  const { data: sideAPositions } = await supabase
    .from('positions')
    .select(`
      id,
      claim,
      reasoning,
      quote,
      context_tags,
      confidence,
      guests(id, name, slug, company, title, image_url)
    `)
    .in('id', disagreement.side_a_position_ids || []);

  // Fetch side B positions
  const { data: sideBPositions } = await supabase
    .from('positions')
    .select(`
      id,
      claim,
      reasoning,
      quote,
      context_tags,
      confidence,
      guests(id, name, slug, company, title, image_url)
    `)
    .in('id', disagreement.side_b_position_ids || []);

  // Fetch related disagreements from same topic
  const { data: related } = await supabase
    .from('disagreements')
    .select('slug, title, side_a_label, side_b_label')
    .eq('topic_slug', disagreement.topic_slug)
    .eq('status', 'published')
    .neq('id', disagreement.id)
    .limit(3);

  return {
    disagreement,
    sideAPositions: sideAPositions || [],
    sideBPositions: sideBPositions || [],
    related: related || []
  };
};
