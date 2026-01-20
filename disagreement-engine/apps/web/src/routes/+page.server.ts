// apps/web/src/routes/+page.server.ts

import { supabase } from '$lib/supabase';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
  // Fetch featured disagreements
  const { data: featured } = await supabase
    .from('disagreements')
    .select(`
      id,
      slug,
      title,
      subtitle,
      side_a_label,
      side_b_label,
      topics(name, slug)
    `)
    .eq('status', 'published')
    .eq('featured', true)
    .order('view_count', { ascending: false })
    .limit(3);

  // Fetch topics with disagreements
  const { data: topics } = await supabase
    .from('topics')
    .select('slug, name, category, disagreement_count')
    .gt('disagreement_count', 0)
    .eq('is_approved', true)
    .order('disagreement_count', { ascending: false })
    .limit(12);

  // Fetch recent disagreements
  const { data: recent } = await supabase
    .from('disagreements')
    .select(`
      id,
      slug,
      title,
      side_a_label,
      side_b_label,
      topics(name, slug)
    `)
    .eq('status', 'published')
    .order('created_at', { ascending: false })
    .limit(6);

  // Fetch stats
  const { count: totalDisagreements } = await supabase
    .from('disagreements')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'published');

  const { count: totalGuests } = await supabase
    .from('guests')
    .select('*', { count: 'exact', head: true });

  return {
    featured: featured || [],
    topics: topics || [],
    recent: recent || [],
    stats: {
      disagreements: totalDisagreements || 0,
      guests: totalGuests || 0
    }
  };
};
