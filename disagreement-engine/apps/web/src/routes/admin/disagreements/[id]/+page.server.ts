// apps/web/src/routes/admin/disagreements/[id]/+page.server.ts

import { supabaseAdmin } from '$lib/server/supabase';
import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';

export const load: PageServerLoad = async ({ params }) => {
  const { data: disagreement, error: fetchError } = await supabaseAdmin
    .from('disagreements')
    .select(`
      *,
      topics(*)
    `)
    .eq('id', params.id)
    .single();

  if (fetchError || !disagreement) {
    throw error(404, 'Disagreement not found');
  }

  // Fetch side A positions
  const { data: sideAPositions } = await supabaseAdmin
    .from('positions')
    .select(`
      *,
      guests(name, company)
    `)
    .in('id', disagreement.side_a_position_ids || []);

  // Fetch side B positions
  const { data: sideBPositions } = await supabaseAdmin
    .from('positions')
    .select(`
      *,
      guests(name, company)
    `)
    .in('id', disagreement.side_b_position_ids || []);

  // Fetch all topics for dropdown
  const { data: allTopics } = await supabaseAdmin
    .from('topics')
    .select('slug, name')
    .eq('is_approved', true)
    .order('name');

  return {
    disagreement,
    sideAPositions: sideAPositions || [],
    sideBPositions: sideBPositions || [],
    allTopics: allTopics || []
  };
};

export const actions: Actions = {
  update: async ({ params, request }) => {
    const formData = await request.formData();
    
    const title = formData.get('title') as string;
    const subtitle = formData.get('subtitle') as string;
    const topicSlug = formData.get('topic_slug') as string;
    const sideALabel = formData.get('side_a_label') as string;
    const sideBLabel = formData.get('side_b_label') as string;
    const whyDisagree = formData.get('why_they_disagree') as string;
    const reconciliation = formData.get('reconciliation') as string;

    const { error: updateError } = await supabaseAdmin
      .from('disagreements')
      .update({
        title,
        subtitle: subtitle || null,
        topic_slug: topicSlug,
        side_a_label: sideALabel,
        side_b_label: sideBLabel,
        why_they_disagree: whyDisagree,
        reconciliation
      })
      .eq('id', params.id);

    if (updateError) {
      return { error: updateError.message };
    }

    return { success: true };
  },

  publish: async ({ params }) => {
    await supabaseAdmin.rpc('publish_disagreement', { 
      disagreement_id_param: params.id 
    });
    throw redirect(303, '/admin');
  },

  unpublish: async ({ params }) => {
    await supabaseAdmin.rpc('unpublish_disagreement', { 
      disagreement_id_param: params.id 
    });
    return { success: true };
  },

  setReview: async ({ params }) => {
    await supabaseAdmin.rpc('set_disagreement_review', { 
      disagreement_id_param: params.id 
    });
    return { success: true };
  },

  toggleFeatured: async ({ params }) => {
    await supabaseAdmin.rpc('toggle_featured', { 
      disagreement_id_param: params.id 
    });
    return { success: true };
  }
};
