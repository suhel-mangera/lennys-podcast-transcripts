<script lang="ts">
  import type { PageData } from './$types';
  import { supabase } from '$lib/supabase';

  let stage = '';
  let market = '';
  let challenge = '';
  let loading = false;
  let recommendations: Array<{
    disagreement: {
      slug: string;
      title: string;
      side_a_label: string;
      side_b_label: string;
    };
    recommendation: string;
    leaning: string;
  }> = [];

  const stages = [
    { value: 'pre-seed', label: 'Pre-seed (idea stage)' },
    { value: 'seed', label: 'Seed (building MVP)' },
    { value: 'series-a', label: 'Series A (finding PMF)' },
    { value: 'series-b', label: 'Series B (scaling)' },
    { value: 'series-c-plus', label: 'Series C+ (growth)' }
  ];

  const markets = [
    { value: 'b2b', label: 'B2B' },
    { value: 'b2c', label: 'B2C' },
    { value: 'b2b2c', label: 'B2B2C' }
  ];

  async function findRecommendations() {
    if (!stage || !market) return;

    loading = true;
    recommendations = [];

    // Fetch featured disagreements
    const { data: disagreements } = await supabase
      .from('disagreements')
      .select('id, slug, title, side_a_label, side_b_label')
      .eq('status', 'published')
      .eq('featured', true)
      .limit(3);

    if (!disagreements?.length) {
      loading = false;
      return;
    }

    // Get recommendations for each
    for (const d of disagreements) {
      try {
        const response = await fetch('/api/match', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            disagreementId: d.id,
            context: {
              company_stage: stage,
              market,
              challenge: challenge || undefined
            }
          })
        });

        if (response.ok) {
          const result = await response.json();
          recommendations = [...recommendations, {
            disagreement: d,
            recommendation: result.recommendation,
            leaning: result.leaning
          }];
        }
      } catch (e) {
        console.error('Failed to get recommendation', e);
      }
    }

    loading = false;
  }
</script>

<svelte:head>
  <title>Find Your Path | Disagreement Engine</title>
  <meta name="description" content="Get personalized startup advice based on your specific context" />
</svelte:head>

<div class="max-w-4xl mx-auto px-6 py-16">
  <!-- Header -->
  <div class="text-center mb-12">
    <h1 class="font-display text-4xl font-semibold text-coal-900 mb-4">
      Find Your Path
    </h1>
    <p class="text-lg text-coal-600 max-w-2xl mx-auto">
      The best advice depends on your context. Tell us about your situation 
      and we'll help you navigate where experts disagree.
    </p>
  </div>

  <!-- Context Form -->
  <div class="bg-white border border-coal-200 rounded-xl p-8 mb-12">
    <div class="grid md:grid-cols-2 gap-6 mb-6">
      <div>
        <label for="stage" class="block text-sm font-medium text-coal-700 mb-2">
          What stage is your company?
        </label>
        <select 
          id="stage"
          bind:value={stage}
          class="w-full border border-coal-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
        >
          <option value="">Select stage...</option>
          {#each stages as s}
            <option value={s.value}>{s.label}</option>
          {/each}
        </select>
      </div>

      <div>
        <label for="market" class="block text-sm font-medium text-coal-700 mb-2">
          What market are you in?
        </label>
        <select 
          id="market"
          bind:value={market}
          class="w-full border border-coal-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
        >
          <option value="">Select market...</option>
          {#each markets as m}
            <option value={m.value}>{m.label}</option>
          {/each}
        </select>
      </div>
    </div>

    <div class="mb-6">
      <label for="challenge" class="block text-sm font-medium text-coal-700 mb-2">
        What's your biggest challenge right now? (optional)
      </label>
      <input 
        type="text"
        id="challenge"
        bind:value={challenge}
        placeholder="e.g., finding product-market fit, hiring the right people, scaling the team"
        class="w-full border border-coal-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
      />
    </div>

    <button 
      on:click={findRecommendations}
      disabled={loading || !stage || !market}
      class="w-full bg-brand-600 text-white py-3 rounded-lg font-medium hover:bg-brand-700 disabled:bg-coal-300 transition-colors"
    >
      {loading ? 'Finding recommendations...' : 'Get Personalized Guidance'}
    </button>
  </div>

  <!-- Recommendations -->
  {#if recommendations.length > 0}
    <div class="space-y-6">
      <h2 class="font-display text-2xl font-semibold text-coal-900">
        Recommendations for You
      </h2>

      {#each recommendations as rec}
        <div class="bg-white border border-coal-200 rounded-xl p-6">
          <div class="flex items-start gap-4 mb-4">
            <div class="w-4 h-4 rounded-full mt-1
              {rec.leaning === 'side_a' ? 'bg-brand-500' : ''}
              {rec.leaning === 'side_b' ? 'bg-sage-500' : ''}
              {rec.leaning === 'balanced' ? 'bg-coal-400' : ''}
            "></div>
            <div class="flex-1">
              <h3 class="font-display text-lg font-semibold text-coal-900 mb-1">
                {rec.disagreement.title}
              </h3>
              <p class="text-sm text-coal-500 mb-3">
                {rec.disagreement.side_a_label} vs {rec.disagreement.side_b_label}
              </p>
              <p class="text-coal-700 leading-relaxed">
                {rec.recommendation}
              </p>
            </div>
          </div>
          <div class="flex justify-end">
            <a 
              href="/d/{rec.disagreement.slug}"
              class="text-sm text-brand-600 hover:text-brand-700 font-medium"
            >
              Read full debate →
            </a>
          </div>
        </div>
      {/each}
    </div>
  {/if}
</div>
