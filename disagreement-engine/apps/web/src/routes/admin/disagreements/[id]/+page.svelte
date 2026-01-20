<script lang="ts">
  import type { PageData, ActionData } from './$types';
  import { enhance } from '$app/forms';

  export let data: PageData;
  export let form: ActionData;

  let saving = false;
</script>

<svelte:head>
  <title>Edit: {data.disagreement.title} | Admin</title>
</svelte:head>

<div class="max-w-4xl mx-auto px-6 py-12">
  <!-- Header -->
  <div class="flex items-center justify-between mb-8">
    <div>
      <a href="/admin" class="text-sm text-coal-500 hover:text-coal-700 mb-2 block">
        ← Back to Dashboard
      </a>
      <h1 class="font-display text-2xl font-semibold text-coal-900">Edit Disagreement</h1>
    </div>
    
    <div class="flex items-center gap-3">
      <!-- Status Badge -->
      <span class="text-sm px-3 py-1 rounded-full
        {data.disagreement.status === 'draft' ? 'bg-coal-100 text-coal-600' : ''}
        {data.disagreement.status === 'review' ? 'bg-yellow-100 text-yellow-700' : ''}
        {data.disagreement.status === 'published' ? 'bg-green-100 text-green-700' : ''}
      ">
        {data.disagreement.status}
      </span>

      <!-- Featured Badge -->
      {#if data.disagreement.featured}
        <span class="text-sm px-3 py-1 rounded-full bg-brand-100 text-brand-700">
          Featured
        </span>
      {/if}
    </div>
  </div>

  {#if form?.error}
    <div class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
      {form.error}
    </div>
  {/if}

  {#if form?.success}
    <div class="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-6">
      Changes saved successfully!
    </div>
  {/if}

  <!-- Edit Form -->
  <form method="POST" action="?/update" use:enhance={() => {
    saving = true;
    return async ({ update }) => {
      await update();
      saving = false;
    };
  }}>
    <div class="bg-white border border-coal-200 rounded-xl p-6 space-y-6">
      <!-- Title -->
      <div>
        <label for="title" class="block text-sm font-medium text-coal-700 mb-1">
          Title (Question form)
        </label>
        <input 
          type="text" 
          id="title" 
          name="title"
          value={data.disagreement.title}
          class="w-full bg-white text-coal-900 border border-coal-200 rounded-lg px-4 py-3 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 focus:outline-none"
        />
      </div>

      <!-- Subtitle -->
      <div>
        <label for="subtitle" class="block text-sm font-medium text-coal-700 mb-1">
          Subtitle (optional)
        </label>
        <input 
          type="text" 
          id="subtitle" 
          name="subtitle"
          value={data.disagreement.subtitle || ''}
          class="w-full bg-white text-coal-900 border border-coal-200 rounded-lg px-4 py-3 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 focus:outline-none"
        />
      </div>

      <!-- Topic -->
      <div>
        <label for="topic_slug" class="block text-sm font-medium text-coal-700 mb-1">
          Topic
        </label>
        <select 
          id="topic_slug" 
          name="topic_slug"
          class="w-full bg-white text-coal-900 border border-coal-200 rounded-lg px-4 py-3 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 focus:outline-none"
        >
          {#each data.allTopics as topic}
            <option value={topic.slug} selected={topic.slug === data.disagreement.topic_slug}>
              {topic.name}
            </option>
          {/each}
        </select>
      </div>

      <!-- Side Labels -->
      <div class="grid md:grid-cols-2 gap-4">
        <div>
          <label for="side_a_label" class="block text-sm font-medium text-coal-700 mb-1">
            Side A Label
          </label>
          <input 
            type="text" 
            id="side_a_label" 
            name="side_a_label"
            value={data.disagreement.side_a_label}
            class="w-full bg-white text-coal-900 border border-coal-200 rounded-lg px-4 py-3 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 focus:outline-none"
          />
        </div>
        <div>
          <label for="side_b_label" class="block text-sm font-medium text-coal-700 mb-1">
            Side B Label
          </label>
          <input 
            type="text" 
            id="side_b_label" 
            name="side_b_label"
            value={data.disagreement.side_b_label}
            class="w-full bg-white text-coal-900 border border-coal-200 rounded-lg px-4 py-3 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 focus:outline-none"
          />
        </div>
      </div>

      <!-- Why They Disagree -->
      <div>
        <label for="why_they_disagree" class="block text-sm font-medium text-coal-700 mb-1">
          Why They Disagree (Markdown)
        </label>
        <textarea 
          id="why_they_disagree" 
          name="why_they_disagree"
          rows="6"
          class="w-full bg-white text-coal-900 border border-coal-200 rounded-lg px-4 py-3 font-mono text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 focus:outline-none resize-y"
        >{data.disagreement.why_they_disagree || ''}</textarea>
      </div>

      <!-- Reconciliation -->
      <div>
        <label for="reconciliation" class="block text-sm font-medium text-coal-700 mb-1">
          When Each Side is Right (Markdown)
        </label>
        <textarea 
          id="reconciliation" 
          name="reconciliation"
          rows="6"
          class="w-full bg-white text-coal-900 border border-coal-200 rounded-lg px-4 py-3 font-mono text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 focus:outline-none resize-y"
        >{data.disagreement.reconciliation || ''}</textarea>
      </div>

      <div class="flex justify-end">
        <button 
          type="submit"
          disabled={saving}
          class="bg-coal-900 text-white px-6 py-2 rounded-lg hover:bg-coal-800 disabled:bg-coal-400 transition-colors"
        >
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </div>
  </form>

  <!-- Positions Preview -->
  <div class="grid md:grid-cols-2 gap-6 mt-8">
    <div>
      <h3 class="font-medium text-coal-900 mb-3">Side A Positions ({data.sideAPositions.length})</h3>
      <div class="space-y-2">
        {#each data.sideAPositions as pos}
          <div class="bg-brand-50 border border-brand-200 rounded-lg p-3 text-sm">
            <p class="font-medium text-coal-900">{pos.guests?.name}</p>
            <p class="text-coal-600">{pos.claim}</p>
          </div>
        {/each}
      </div>
    </div>
    <div>
      <h3 class="font-medium text-coal-900 mb-3">Side B Positions ({data.sideBPositions.length})</h3>
      <div class="space-y-2">
        {#each data.sideBPositions as pos}
          <div class="bg-sage-50 border border-sage-200 rounded-lg p-3 text-sm">
            <p class="font-medium text-coal-900">{pos.guests?.name}</p>
            <p class="text-coal-600">{pos.claim}</p>
          </div>
        {/each}
      </div>
    </div>
  </div>

  <!-- Actions -->
  <div class="mt-8 flex flex-wrap gap-4">
    {#if data.disagreement.status !== 'published'}
      <form method="POST" action="?/publish" use:enhance>
        <button 
          type="submit"
          class="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition-colors"
        >
          Publish
        </button>
      </form>
    {:else}
      <form method="POST" action="?/unpublish" use:enhance>
        <button 
          type="submit"
          class="bg-coal-600 text-white px-6 py-2 rounded-lg hover:bg-coal-700 transition-colors"
        >
          Unpublish
        </button>
      </form>
    {/if}

    {#if data.disagreement.status === 'draft'}
      <form method="POST" action="?/setReview" use:enhance>
        <button 
          type="submit"
          class="bg-yellow-600 text-white px-6 py-2 rounded-lg hover:bg-yellow-700 transition-colors"
        >
          Mark for Review
        </button>
      </form>
    {/if}

    <form method="POST" action="?/toggleFeatured" use:enhance>
      <button 
        type="submit"
        class="border border-coal-300 text-coal-700 px-6 py-2 rounded-lg hover:bg-coal-50 transition-colors"
      >
        {data.disagreement.featured ? 'Remove from Featured' : 'Add to Featured'}
      </button>
    </form>

    <a 
      href="/d/{data.disagreement.slug}" 
      target="_blank"
      class="border border-coal-300 text-coal-700 px-6 py-2 rounded-lg hover:bg-coal-50 transition-colors inline-flex items-center gap-2"
    >
      Preview
      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path>
      </svg>
    </a>
  </div>
</div>
