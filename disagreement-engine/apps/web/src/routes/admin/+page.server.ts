// apps/web/src/routes/admin/+page.server.ts

import { supabaseAdmin } from '$lib/server/supabase';
import type { PageServerLoad, Actions } from './$types';
import { fail } from '@sveltejs/kit';

export const load: PageServerLoad = async () => {
  // Fetch pipeline progress
  const { data: progress } = await supabaseAdmin
    .from('pipeline_progress')
    .select('*')
    .single();

  // Fetch pending reviews
  const { data: pendingReviews } = await supabaseAdmin
    .from('admin_pending_reviews')
    .select('*')
    .limit(10);

  // Fetch suggested topics
  const { data: suggestedTopics } = await supabaseAdmin
    .from('admin_suggested_topics')
    .select('*')
    .limit(10);

  // Fetch job status
  const { data: jobStatus } = await supabaseAdmin
    .from('job_status_summary')
    .select('*');

  // Fetch recent sync runs
  const { data: syncRuns } = await supabaseAdmin
    .from('sync_runs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(5);

  return {
    progress: progress || {},
    pendingReviews: pendingReviews || [],
    suggestedTopics: suggestedTopics || [],
    jobStatus: jobStatus || [],
    syncRuns: syncRuns || []
  };
};

export const actions: Actions = {
  // Bulk publish all draft disagreements
  bulkPublish: async () => {
    const { error } = await supabaseAdmin
      .from('disagreements')
      .update({ status: 'published' })
      .in('status', ['draft', 'review']);

    if (error) {
      return fail(500, { error: error.message });
    }

    return { success: true, message: 'All disagreements published' };
  },

  // Approve a suggested topic
  approveTopic: async ({ request }) => {
    const formData = await request.formData();
    const slug = formData.get('slug') as string;

    if (!slug) {
      return fail(400, { error: 'Topic slug is required' });
    }

    const { error } = await supabaseAdmin
      .from('topics')
      .update({ is_approved: true })
      .eq('slug', slug);

    if (error) {
      return fail(500, { error: error.message });
    }

    return { success: true };
  },

  // Merge a topic into another
  mergeTopic: async ({ request }) => {
    const formData = await request.formData();
    const sourceSlug = formData.get('sourceSlug') as string;
    const targetSlug = formData.get('targetSlug') as string;

    if (!sourceSlug || !targetSlug) {
      return fail(400, { error: 'Both source and target slugs are required' });
    }

    // Update all positions to use the target topic
    const { error: posError } = await supabaseAdmin
      .from('positions')
      .update({ topic_slug: targetSlug })
      .eq('topic_slug', sourceSlug);

    if (posError) {
      return fail(500, { error: posError.message });
    }

    // Delete the source topic
    const { error: delError } = await supabaseAdmin
      .from('topics')
      .delete()
      .eq('slug', sourceSlug);

    if (delError) {
      return fail(500, { error: delError.message });
    }

    return { success: true };
  }
};
