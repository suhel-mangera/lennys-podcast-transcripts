<script lang="ts">
  import type { PageData, ActionData } from './$types';
  import { enhance } from '$app/forms';

  export let data: PageData;
  export let form: ActionData;

  let publishing = false;
  let mergeModalOpen = false;
  let mergeSourceSlug = '';
  let mergeTargetSlug = '';

  // Get all approved topics for merge dropdown
  $: approvedTopics = data.suggestedTopics.filter(t => t.is_approved !== false);
</script>

<svelte:head>
  <title>Admin Dashboard | Disagreement Engine</title>
</svelte:head>

<div class="max-w-7xl mx-auto px-6 py-12">
  <h1 class="font-display text-3xl font-semibold text-coal-900 mb-8">Admin Dashboard</h1>

  <!-- Progress Stats -->
  <section class="mb-12">
    <h2 class="font-display text-xl font-semibold text-coal-900 mb-4">Pipeline Progress</h2>
    <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      <div class="bg-white border border-coal-200 rounded-lg p-4">
        <div class="text-2xl font-semibold text-coal-900">{data.progress.total_episodes || 0}</div>
        <div class="text-sm text-coal-500">Total Episodes</div>
      </div>
      <div class="bg-white border border-coal-200 rounded-lg p-4">
        <div class="text-2xl font-semibold text-sage-600">{data.progress.processed_episodes || 0}</div>
        <div class="text-sm text-coal-500">Processed</div>
      </div>
      <div class="bg-white border border-coal-200 rounded-lg p-4">
        <div class="text-2xl font-semibold text-blue-600">{data.progress.indexed_episodes || 0}</div>
        <div class="text-sm text-coal-500">Indexed</div>
      </div>
      <div class="bg-white border border-coal-200 rounded-lg p-4">
        <div class="text-2xl font-semibold text-coal-900">{data.progress.total_positions || 0}</div>
        <div class="text-sm text-coal-500">Positions</div>
      </div>
      <div class="bg-white border border-coal-200 rounded-lg p-4">
        <div class="text-2xl font-semibold text-coal-900">{data.progress.total_disagreements || 0}</div>
        <div class="text-sm text-coal-500">Total Debates</div>
      </div>
      <div class="bg-white border border-coal-200 rounded-lg p-4">
        <div class="text-2xl font-semibold text-brand-600">{data.progress.published_disagreements || 0}</div>
        <div class="text-sm text-coal-500">Published</div>
      </div>
    </div>
  </section>

  <div class="grid lg:grid-cols-2 gap-8">
    <!-- Pending Reviews -->
    <section>
      <div class="flex items-center justify-between mb-4">
        <div class="flex items-center gap-3">
          <h2 class="font-display text-xl font-semibold text-coal-900">Pending Reviews</h2>
          <span class="bg-brand-100 text-brand-700 text-sm font-medium px-2 py-1 rounded">
            {data.pendingReviews.length}
          </span>
        </div>
        {#if data.pendingReviews.length > 0}
          <form method="POST" action="?/bulkPublish" use:enhance={() => {
            publishing = true;
            return async ({ update }) => {
              await update();
              publishing = false;
            };
          }}>
            <button 
              type="submit"
              disabled={publishing}
              class="text-sm px-4 py-2 bg-brand-500 text-white rounded-lg hover:bg-brand-600 disabled:bg-brand-300 transition-colors"
            >
              {publishing ? 'Publishing...' : 'Publish All'}
            </button>
          </form>
        {/if}
      </div>
      
      {#if form?.message}
        <div class="bg-green-50 border border-green-200 text-green-700 px-4 py-2 rounded-lg mb-4 text-sm">
          {form.message}
        </div>
      {/if}
      <div class="bg-white border border-coal-200 rounded-lg divide-y divide-coal-100">
        {#if data.pendingReviews.length === 0}
          <div class="p-6 text-center text-coal-500">No pending reviews</div>
        {:else}
          {#each data.pendingReviews as item}
            <a 
              href="/admin/disagreements/{item.id}"
              class="block p-4 hover:bg-coal-50 transition-colors"
            >
              <div class="flex items-center justify-between mb-1">
                <h3 class="font-medium text-coal-900 truncate flex-1 mr-4">{item.title}</h3>
                <span class="text-xs px-2 py-0.5 rounded {item.status === 'draft' ? 'bg-coal-100 text-coal-600' : 'bg-yellow-100 text-yellow-700'}">
                  {item.status}
                </span>
              </div>
              <div class="text-sm text-coal-500">
                {item.topic_slug} • {item.side_a_count || 0} vs {item.side_b_count || 0} positions
              </div>
            </a>
          {/each}
        {/if}
      </div>
    </section>

    <!-- Suggested Topics -->
    <section>
      <div class="flex items-center justify-between mb-4">
        <h2 class="font-display text-xl font-semibold text-coal-900">Suggested Topics</h2>
        <span class="bg-sage-100 text-sage-700 text-sm font-medium px-2 py-1 rounded">
          {data.suggestedTopics.length}
        </span>
      </div>
      <div class="bg-white border border-coal-200 rounded-lg divide-y divide-coal-100">
        {#if data.suggestedTopics.length === 0}
          <div class="p-6 text-center text-coal-500">No suggested topics</div>
        {:else}
          {#each data.suggestedTopics as topic}
            <div class="p-4 flex items-center justify-between">
              <div>
                <h3 class="font-medium text-coal-900">{topic.name}</h3>
                <div class="text-sm text-coal-500">
                  {topic.slug} • {topic.position_count} positions
                </div>
              </div>
              <div class="flex gap-2">
                <form method="POST" action="?/approveTopic" use:enhance>
                  <input type="hidden" name="slug" value={topic.slug} />
                  <button 
                    type="submit"
                    class="text-xs px-3 py-1.5 bg-sage-600 text-white rounded hover:bg-sage-700 transition-colors"
                  >
                    Approve
                  </button>
                </form>
                <button 
                  type="button"
                  on:click={() => { mergeSourceSlug = topic.slug; mergeModalOpen = true; }}
                  class="text-xs px-3 py-1.5 border border-coal-300 text-coal-600 rounded hover:bg-coal-50 transition-colors"
                >
                  Merge
                </button>
              </div>
            </div>
          {/each}
        {/if}
      </div>
    </section>
  </div>

  <!-- Job Status -->
  <section class="mt-12">
    <h2 class="font-display text-xl font-semibold text-coal-900 mb-4">Job Queue Status</h2>
    <div class="bg-white border border-coal-200 rounded-lg overflow-hidden">
      <table class="w-full">
        <thead class="bg-coal-50">
          <tr>
            <th class="px-4 py-3 text-left text-sm font-medium text-coal-700">Type</th>
            <th class="px-4 py-3 text-left text-sm font-medium text-coal-700">Status</th>
            <th class="px-4 py-3 text-right text-sm font-medium text-coal-700">Count</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-coal-100">
          {#each data.jobStatus as job}
            <tr>
              <td class="px-4 py-3 text-sm text-coal-900 font-mono">{job.type}</td>
              <td class="px-4 py-3">
                <span class="text-xs px-2 py-0.5 rounded
                  {job.status === 'completed' ? 'bg-green-100 text-green-700' : ''}
                  {job.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : ''}
                  {job.status === 'processing' ? 'bg-blue-100 text-blue-700' : ''}
                  {job.status === 'failed' ? 'bg-red-100 text-red-700' : ''}
                  {job.status === 'retrying' ? 'bg-orange-100 text-orange-700' : ''}
                ">
                  {job.status}
                </span>
              </td>
              <td class="px-4 py-3 text-sm text-coal-900 text-right font-mono">{job.count}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>

  <!-- Recent Sync Runs -->
  <section class="mt-12">
    <h2 class="font-display text-xl font-semibold text-coal-900 mb-4">Recent Sync Runs</h2>
    <div class="bg-white border border-coal-200 rounded-lg overflow-hidden">
      <table class="w-full">
        <thead class="bg-coal-50">
          <tr>
            <th class="px-4 py-3 text-left text-sm font-medium text-coal-700">Started</th>
            <th class="px-4 py-3 text-left text-sm font-medium text-coal-700">Status</th>
            <th class="px-4 py-3 text-right text-sm font-medium text-coal-700">Found</th>
            <th class="px-4 py-3 text-right text-sm font-medium text-coal-700">New</th>
            <th class="px-4 py-3 text-right text-sm font-medium text-coal-700">Updated</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-coal-100">
          {#each data.syncRuns as run}
            <tr>
              <td class="px-4 py-3 text-sm text-coal-900">
                {new Date(run.created_at).toLocaleString()}
              </td>
              <td class="px-4 py-3">
                <span class="text-xs px-2 py-0.5 rounded
                  {run.status === 'completed' ? 'bg-green-100 text-green-700' : ''}
                  {run.status === 'running' ? 'bg-blue-100 text-blue-700' : ''}
                  {run.status === 'failed' ? 'bg-red-100 text-red-700' : ''}
                ">
                  {run.status}
                </span>
              </td>
              <td class="px-4 py-3 text-sm text-coal-900 text-right">{run.episodes_found || 0}</td>
              <td class="px-4 py-3 text-sm text-coal-900 text-right">{run.episodes_new || 0}</td>
              <td class="px-4 py-3 text-sm text-coal-900 text-right">{run.episodes_updated || 0}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>
</div>

<!-- Merge Modal -->
{#if mergeModalOpen}
  <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
    <div class="bg-white rounded-xl p-6 max-w-md w-full mx-4 shadow-xl">
      <h3 class="font-display text-lg font-semibold text-coal-900 mb-4">
        Merge Topic
      </h3>
      <p class="text-sm text-coal-600 mb-4">
        Merge <span class="font-mono bg-coal-100 px-1 rounded">{mergeSourceSlug}</span> into another topic. All positions will be reassigned.
      </p>
      
      <form method="POST" action="?/mergeTopic" use:enhance={() => {
        return async ({ update }) => {
          await update();
          mergeModalOpen = false;
        };
      }}>
        <input type="hidden" name="sourceSlug" value={mergeSourceSlug} />
        
        <label for="targetSlug" class="block text-sm font-medium text-coal-700 mb-2">
          Merge into:
        </label>
        <input 
          type="text" 
          id="targetSlug"
          name="targetSlug" 
          bind:value={mergeTargetSlug}
          placeholder="Enter target topic slug..."
          class="w-full bg-white text-coal-900 border border-coal-200 rounded-lg px-4 py-2 mb-4 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 focus:outline-none"
        />
        
        <div class="flex gap-3 justify-end">
          <button 
            type="button"
            on:click={() => mergeModalOpen = false}
            class="px-4 py-2 text-sm text-coal-600 hover:bg-coal-50 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button 
            type="submit"
            disabled={!mergeTargetSlug}
            class="px-4 py-2 text-sm bg-brand-500 text-white rounded-lg hover:bg-brand-600 disabled:bg-coal-300 transition-colors"
          >
            Merge
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}
