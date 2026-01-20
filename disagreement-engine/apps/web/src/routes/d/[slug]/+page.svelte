<script lang="ts">
  import type { PageData } from './$types';
  import PositionCard from '$lib/components/PositionCard.svelte';
  import ContextMatcher from '$lib/components/ContextMatcher.svelte';
  import { marked } from 'marked';

  export let data: PageData;

  $: whyDisagreeHtml = marked(data.disagreement.why_they_disagree || '');
  $: reconciliationHtml = marked(data.disagreement.reconciliation || '');
</script>

<svelte:head>
  <title>{data.disagreement.title} | Disagreement Engine</title>
  <meta name="description" content="{data.disagreement.side_a_label} vs {data.disagreement.side_b_label}: {data.disagreement.why_they_disagree?.slice(0, 160)}" />
  
  <!-- Open Graph -->
  <meta property="og:title" content={data.disagreement.title} />
  <meta property="og:description" content="{data.disagreement.side_a_label} vs {data.disagreement.side_b_label}" />
  <meta property="og:type" content="article" />
</svelte:head>

<article class="max-w-4xl mx-auto px-6 py-12">
  <!-- Breadcrumb -->
  <nav class="mb-8">
    <a href="/" class="text-sm text-coal-500 hover:text-coal-700">Home</a>
    <span class="text-coal-300 mx-2">/</span>
    {#if data.disagreement.topics}
      <a href="/topic/{data.disagreement.topics.slug}" class="text-sm text-coal-500 hover:text-coal-700">
        {data.disagreement.topics.name}
      </a>
      <span class="text-coal-300 mx-2">/</span>
    {/if}
    <span class="text-sm text-coal-700">Debate</span>
  </nav>

  <!-- Header -->
  <header class="mb-12">
    {#if data.disagreement.topics}
      <a 
        href="/topic/{data.disagreement.topics.slug}" 
        class="inline-block text-sm font-medium text-sage-600 bg-sage-100 px-3 py-1 rounded-full mb-4 hover:bg-sage-200 transition-colors"
      >
        {data.disagreement.topics.name}
      </a>
    {/if}
    
    <h1 class="font-display text-3xl md:text-4xl font-semibold text-coal-900 leading-tight mb-4">
      {data.disagreement.title}
    </h1>
    
    {#if data.disagreement.subtitle}
      <p class="text-lg text-coal-600">{data.disagreement.subtitle}</p>
    {/if}
  </header>

  <!-- The Debate -->
  <section class="mb-12">
    <div class="grid md:grid-cols-2 gap-6">
      <!-- Side A -->
      <div class="bg-gradient-to-br from-brand-50 to-white border border-brand-200 rounded-xl p-6">
        <div class="flex items-center gap-2 mb-4">
          <div class="w-3 h-3 rounded-full bg-brand-500"></div>
          <h2 class="font-display text-xl font-semibold text-coal-900">
            {data.disagreement.side_a_label}
          </h2>
        </div>
        <div class="space-y-4">
          {#each data.sideAPositions as position}
            <PositionCard {position} side="a" />
          {/each}
        </div>
      </div>

      <!-- Side B -->
      <div class="bg-gradient-to-br from-sage-50 to-white border border-sage-200 rounded-xl p-6">
        <div class="flex items-center gap-2 mb-4">
          <div class="w-3 h-3 rounded-full bg-sage-500"></div>
          <h2 class="font-display text-xl font-semibold text-coal-900">
            {data.disagreement.side_b_label}
          </h2>
        </div>
        <div class="space-y-4">
          {#each data.sideBPositions as position}
            <PositionCard {position} side="b" />
          {/each}
        </div>
      </div>
    </div>
  </section>

  <!-- Why They Disagree -->
  {#if data.disagreement.why_they_disagree}
    <section class="mb-12">
      <h2 class="font-display text-2xl font-semibold text-coal-900 mb-6">
        Why They Disagree
      </h2>
      <div class="prose prose-coal max-w-none text-coal-700 leading-relaxed">
        {@html whyDisagreeHtml}
      </div>
    </section>
  {/if}

  <!-- Reconciliation -->
  {#if data.disagreement.reconciliation}
    <section class="mb-12 border-l-4 border-brand-500 pl-6">
      <h2 class="font-display text-2xl font-semibold text-coal-900 mb-6">
        When Each Side is Right
      </h2>
      <div class="prose prose-coal max-w-none text-coal-700 leading-relaxed">
        {@html reconciliationHtml}
      </div>
    </section>
  {/if}

  <!-- Context Factors -->
  {#if data.disagreement.context_factors && Object.keys(data.disagreement.context_factors).length > 0}
    <section class="mb-12">
      <h2 class="font-display text-2xl font-semibold text-coal-900 mb-6">
        Key Decision Factors
      </h2>
      <div class="space-y-4">
        {#each Object.entries(data.disagreement.context_factors) as [factor, guidance]}
          <div class="border-l-2 border-coal-200 pl-4">
            <h3 class="font-medium text-coal-900 mb-1 capitalize">
              {factor.replace(/_/g, ' ')}
            </h3>
            <p class="text-sm text-coal-600">{guidance}</p>
          </div>
        {/each}
      </div>
    </section>
  {/if}

  <!-- Context Matcher -->
  <section class="mb-12">
    <ContextMatcher disagreement={data.disagreement} />
  </section>

  <!-- Related Debates -->
  {#if data.related.length > 0}
    <section class="border-t border-coal-200 pt-12">
      <h2 class="font-display text-xl font-semibold text-coal-900 mb-6">
        Related Debates
      </h2>
      <div class="grid md:grid-cols-3 gap-4">
        {#each data.related as item}
          <a 
            href="/d/{item.slug}" 
            class="block bg-coal-50 rounded-lg p-4 hover:bg-coal-100 transition-colors"
          >
            <h3 class="font-medium text-coal-900 mb-2 line-clamp-2">{item.title}</h3>
            <p class="text-xs text-coal-500">
              {item.side_a_label} vs {item.side_b_label}
            </p>
          </a>
        {/each}
      </div>
    </section>
  {/if}
</article>

<style>
  .line-clamp-2 {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
</style>
