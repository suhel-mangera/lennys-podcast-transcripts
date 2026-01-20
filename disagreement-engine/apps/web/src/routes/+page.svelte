<script lang="ts">
  import type { PageData } from './$types';
  import DisagreementCard from '$lib/components/DisagreementCard.svelte';
  import TopicCard from '$lib/components/TopicCard.svelte';

  export let data: PageData;
</script>

<svelte:head>
  <title>Disagreement Engine | When Experts Disagree</title>
  <meta name="description" content="Explore where startup experts disagree and find personalized guidance for your context." />
</svelte:head>

<!-- Hero Section -->
<section class="relative overflow-hidden">
  <div class="absolute inset-0 bg-gradient-to-br from-sage-50 via-white to-brand-50 opacity-50"></div>
  <div class="absolute inset-0" style="background-image: radial-gradient(circle at 20% 80%, rgba(104, 121, 87, 0.1) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(249, 69, 53, 0.08) 0%, transparent 50%);"></div>
  
  <div class="relative max-w-6xl mx-auto px-6 py-24 md:py-32">
    <div class="max-w-3xl">
      <h1 class="font-display text-4xl md:text-5xl lg:text-6xl font-semibold text-coal-900 leading-tight mb-6">
        When <span class="text-brand-600">experts disagree</span>, who's right?
      </h1>
      <p class="text-lg md:text-xl text-coal-600 mb-8 leading-relaxed">
        The best startup advice often contradicts itself. We analyze 300+ podcast interviews to surface where experts genuinely disagree—and help you decide what's right for <em>your</em> situation.
      </p>
      <div class="flex flex-wrap gap-4">
        <a 
          href="/context" 
          class="inline-flex items-center gap-2 bg-brand-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-brand-700 transition-colors shadow-lg shadow-brand-600/25"
        >
          Find Your Path
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7l5 5m0 0l-5 5m5-5H6"></path>
          </svg>
        </a>
        <a 
          href="#topics" 
          class="inline-flex items-center gap-2 bg-white text-coal-700 px-6 py-3 rounded-lg font-medium border border-coal-200 hover:border-coal-300 hover:bg-coal-50 transition-colors"
        >
          Browse Topics
        </a>
      </div>
    </div>
    
    <!-- Stats -->
    <div class="mt-16 flex gap-12">
      <div>
        <div class="font-display text-3xl font-semibold text-coal-900">{data.stats.disagreements}</div>
        <div class="text-sm text-coal-500 mt-1">Disagreements</div>
      </div>
      <div>
        <div class="font-display text-3xl font-semibold text-coal-900">{data.stats.guests}+</div>
        <div class="text-sm text-coal-500 mt-1">Expert Guests</div>
      </div>
      <div>
        <div class="font-display text-3xl font-semibold text-coal-900">300+</div>
        <div class="text-sm text-coal-500 mt-1">Episodes Analyzed</div>
      </div>
    </div>
  </div>
</section>

<!-- Featured Disagreements -->
{#if data.featured.length > 0}
<section class="max-w-6xl mx-auto px-6 py-16">
  <h2 class="font-display text-2xl font-semibold text-coal-900 mb-8">Featured Debates</h2>
  <div class="grid md:grid-cols-3 gap-6">
    {#each data.featured as disagreement}
      <DisagreementCard {disagreement} featured={true} />
    {/each}
  </div>
</section>
{/if}

<!-- Topics Grid -->
<section id="topics" class="bg-coal-50 border-y border-coal-200">
  <div class="max-w-6xl mx-auto px-6 py-16">
    <h2 class="font-display text-2xl font-semibold text-coal-900 mb-8">Explore by Topic</h2>
    <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {#each data.topics as topic}
        <TopicCard {topic} />
      {/each}
    </div>
  </div>
</section>

<!-- Recent Disagreements -->
{#if data.recent.length > 0}
<section class="max-w-6xl mx-auto px-6 py-16">
  <h2 class="font-display text-2xl font-semibold text-coal-900 mb-8">Recently Added</h2>
  <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
    {#each data.recent as disagreement}
      <DisagreementCard {disagreement} />
    {/each}
  </div>
</section>
{/if}
