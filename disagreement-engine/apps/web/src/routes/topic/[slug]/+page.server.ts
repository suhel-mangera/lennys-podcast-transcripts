// apps/web/src/routes/topic/[slug]/+page.server.ts

import { supabase } from '$lib/supabase';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
  // Fetch topic
  const { data: topic, error: topicError } = await supabase
    .from('topics')
    .select('*')
    .eq('slug', params.slug)
    .single();

  if (topicError || !topic) {
    throw error(404, 'Topic not found');
  }

  // Fetch disagreements for this topic
  const { data: disagreements } = await supabase
    .from('disagreements')
    .select(`
      id,
      slug,
      title,
      subtitle,
      side_a_label,
      side_b_label,
      view_count
    `)
    .eq('topic_slug', params.slug)
    .eq('status', 'published')
    .order('featured', { ascending: false })
    .order('view_count', { ascending: false });

  // Fetch related topics
  const { data: relatedTopics } = await supabase
    .from('topics')
    .select('slug, name, disagreement_count')
    .eq('category', topic.category)
    .neq('slug', params.slug)
    .gt('disagreement_count', 0)
    .limit(5);

  return {
    topic,
    disagreements: disagreements || [],
    relatedTopics: relatedTopics || []
  };
};
