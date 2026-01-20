<script lang="ts">
  import type { PageData } from './$types';
  import DisagreementCard from '$lib/components/DisagreementCard.svelte';

  export let data: PageData;
</script>

<svelte:head>
  <title>{data.topic.name} Debates | Disagreement Engine</title>
  <meta name="description" content="Explore where experts disagree about {data.topic.name.toLowerCase()}" />
</svelte:head>

<div class="max-w-6xl mx-auto px-6 py-12">
  <!-- Header -->
  <div class="mb-12">
    <a href="/" class="text-sm text-coal-500 hover:text-coal-700 mb-4 inline-flex items-center gap-1">
      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"></path>
      </svg>
      All Topics
    </a>
    <h1 class="font-display text-3xl md:text-4xl font-semibold text-coal-900 mt-2">
      {data.topic.name}
    </h1>
    {#if data.topic.description}
      <p class="text-lg text-coal-600 mt-3">{data.topic.description}</p>
    {/if}
    <div class="flex gap-4 mt-4 text-sm text-coal-500">
      <span class="inline-flex items-center gap-1 bg-sage-100 text-sage-700 px-2 py-1 rounded">
        {data.topic.category}
      </span>
      <span>{data.disagreements.length} debates</span>
    </div>
  </div>

  <div class="grid lg:grid-cols-4 gap-8">
    <!-- Main Content -->
    <div class="lg:col-span-3">
      {#if data.disagreements.length > 0}
        <div class="grid md:grid-cols-2 gap-6">
          {#each data.disagreements as disagreement}
            <DisagreementCard {disagreement} />
          {/each}
        </div>
      {:else}
        <div class="text-center py-16 bg-coal-50 rounded-xl">
          <p class="text-coal-500">No published debates for this topic yet.</p>
        </div>
      {/if}
    </div>

    <!-- Sidebar -->
    <div class="lg:col-span-1">
      {#if data.relatedTopics.length > 0}
        <div class="bg-coal-50 rounded-xl p-6">
          <h2 class="font-display font-semibold text-coal-900 mb-4">Related Topics</h2>
          <div class="space-y-2">
            {#each data.relatedTopics as topic}
              <a 
                href="/topic/{topic.slug}" 
                class="block px-3 py-2 bg-white rounded-lg hover:bg-sage-50 transition-colors text-sm"
              >
                <span class="text-coal-700">{topic.name}</span>
                <span class="text-coal-400 ml-2">({topic.disagreement_count})</span>
              </a>
            {/each}
          </div>
        </div>
      {/if}
    </div>
  </div>
</div>
