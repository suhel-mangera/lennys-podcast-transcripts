<script lang="ts">
  import type { Disagreement, ContextMatchResult } from '$lib/types';
  
  export let disagreement: Disagreement;

  let loading = false;
  let error: string | null = null;
  let result: ContextMatchResult | null = null;
  let expanded = false;

  // Form state
  let companyStage = '';
  let companySize = '';
  let productType = '';
  let market = '';
  let role = '';
  let challenge = '';

  const stages = [
    { value: 'pre-seed', label: 'Pre-seed (idea stage)' },
    { value: 'seed', label: 'Seed (building MVP)' },
    { value: 'series-a', label: 'Series A (finding PMF)' },
    { value: 'series-b', label: 'Series B (scaling)' },
    { value: 'series-c-plus', label: 'Series C+ (growth)' },
    { value: 'public', label: 'Public / Large company' }
  ];

  const sizes = [
    { value: '1-10', label: '1-10 employees' },
    { value: '11-50', label: '11-50 employees' },
    { value: '51-200', label: '51-200 employees' },
    { value: '201-500', label: '201-500 employees' },
    { value: '500+', label: '500+ employees' }
  ];

  const productTypes = [
    { value: 'saas', label: 'SaaS' },
    { value: 'marketplace', label: 'Marketplace' },
    { value: 'consumer', label: 'Consumer app' },
    { value: 'enterprise', label: 'Enterprise software' },
    { value: 'hardware', label: 'Hardware' },
    { value: 'other', label: 'Other' }
  ];

  const markets = [
    { value: 'b2b', label: 'B2B' },
    { value: 'b2c', label: 'B2C' },
    { value: 'b2b2c', label: 'B2B2C' }
  ];

  async function getRecommendation() {
    if (!companyStage || !market) {
      error = 'Please fill in at least company stage and market';
      return;
    }

    loading = true;
    error = null;
    result = null;

    try {
      const response = await fetch('/api/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          disagreementId: disagreement.id,
          context: {
            company_stage: companyStage,
            company_size: companySize || undefined,
            product_type: productType || undefined,
            market,
            role: role || undefined,
            challenge: challenge || undefined
          }
        })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to get recommendation');
      }

      result = await response.json();
    } catch (e) {
      error = e instanceof Error ? e.message : 'Something went wrong';
    } finally {
      loading = false;
    }
  }

  function reset() {
    result = null;
    error = null;
  }
</script>

<div class="bg-gradient-to-br from-coal-900 to-coal-800 rounded-xl p-8 text-white">
  <h2 class="font-display text-2xl font-semibold mb-2">
    What's Right for You?
  </h2>
  <p class="text-coal-300 mb-6">
    Tell us about your situation and we'll help you decide which perspective applies.
  </p>

  {#if result}
    <!-- Result Display -->
    <div class="bg-white/10 rounded-lg p-6 mb-4">
      <div class="flex items-center gap-3 mb-4">
        {#if result.leaning === 'side_a'}
          <div class="w-4 h-4 rounded-full bg-brand-500"></div>
          <span class="font-medium">Leaning: {disagreement.side_a_label}</span>
        {:else if result.leaning === 'side_b'}
          <div class="w-4 h-4 rounded-full bg-sage-400"></div>
          <span class="font-medium">Leaning: {disagreement.side_b_label}</span>
        {:else}
          <div class="w-4 h-4 rounded-full bg-coal-400"></div>
          <span class="font-medium">Balanced: Context-dependent</span>
        {/if}
        <span class="text-coal-400 text-sm">
          ({Math.round(result.confidence * 100)}% confidence)
        </span>
      </div>
      
      <p class="text-coal-100 leading-relaxed mb-4">
        {result.recommendation}
      </p>

      {#if result.key_factors.length > 0}
        <div class="flex gap-2 flex-wrap">
          {#each result.key_factors as factor}
            <span class="text-xs bg-white/10 px-2 py-1 rounded">{factor}</span>
          {/each}
        </div>
      {/if}
    </div>
    
    <button 
      on:click={reset}
      class="text-sm text-coal-400 hover:text-white transition-colors"
    >
      ← Try with different context
    </button>
  {:else}
    <!-- Form -->
    <div class="space-y-4">
      <div class="grid md:grid-cols-2 gap-4">
        <!-- Company Stage -->
        <div>
          <label class="block text-sm text-coal-300 mb-1">Company Stage *</label>
          <select 
            bind:value={companyStage}
            class="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white focus:border-brand-400 focus:outline-none"
          >
            <option value="">Select stage...</option>
            {#each stages as stage}
              <option value={stage.value}>{stage.label}</option>
            {/each}
          </select>
        </div>

        <!-- Market -->
        <div>
          <label class="block text-sm text-coal-300 mb-1">Market *</label>
          <select 
            bind:value={market}
            class="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white focus:border-brand-400 focus:outline-none"
          >
            <option value="">Select market...</option>
            {#each markets as m}
              <option value={m.value}>{m.label}</option>
            {/each}
          </select>
        </div>
      </div>

      <!-- Expandable Fields -->
      <button 
        on:click={() => expanded = !expanded}
        class="text-sm text-coal-400 hover:text-white transition-colors flex items-center gap-1"
      >
        {expanded ? 'Less' : 'More'} context
        <svg 
          class="w-4 h-4 transition-transform {expanded ? 'rotate-180' : ''}" 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
        </svg>
      </button>

      {#if expanded}
        <div class="grid md:grid-cols-2 gap-4">
          <div>
            <label class="block text-sm text-coal-300 mb-1">Team Size</label>
            <select 
              bind:value={companySize}
              class="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white focus:border-brand-400 focus:outline-none"
            >
              <option value="">Select size...</option>
              {#each sizes as s}
                <option value={s.value}>{s.label}</option>
              {/each}
            </select>
          </div>

          <div>
            <label class="block text-sm text-coal-300 mb-1">Product Type</label>
            <select 
              bind:value={productType}
              class="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white focus:border-brand-400 focus:outline-none"
            >
              <option value="">Select type...</option>
              {#each productTypes as pt}
                <option value={pt.value}>{pt.label}</option>
              {/each}
            </select>
          </div>

          <div>
            <label class="block text-sm text-coal-300 mb-1">Your Role</label>
            <input 
              type="text" 
              bind:value={role}
              placeholder="e.g., Product Manager, Founder"
              class="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white placeholder-coal-500 focus:border-brand-400 focus:outline-none"
            />
          </div>

          <div>
            <label class="block text-sm text-coal-300 mb-1">Current Challenge</label>
            <input 
              type="text" 
              bind:value={challenge}
              placeholder="e.g., scaling the team, finding PMF"
              class="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white placeholder-coal-500 focus:border-brand-400 focus:outline-none"
            />
          </div>
        </div>
      {/if}

      {#if error}
        <p class="text-brand-400 text-sm">{error}</p>
      {/if}

      <button 
        on:click={getRecommendation}
        disabled={loading}
        class="w-full bg-brand-600 hover:bg-brand-700 disabled:bg-coal-600 text-white font-medium py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
      >
        {#if loading}
          <svg class="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          Analyzing...
        {:else}
          Get Personalized Recommendation
        {/if}
      </button>
    </div>
  {/if}
</div>
