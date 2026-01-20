<script lang="ts">
  export let disagreement: {
    slug: string;
    title: string;
    subtitle?: string;
    side_a_label: string;
    side_b_label: string;
    topics?: { name: string; slug: string } | null;
  };
  export let featured = false;
</script>

<a 
  href="/d/{disagreement.slug}" 
  class="group block bg-white border border-coal-200 rounded-xl p-6 hover:border-coal-300 hover:shadow-lg transition-all duration-200"
  class:ring-2={featured}
  class:ring-brand-200={featured}
>
  {#if disagreement.topics}
    <span class="inline-block text-xs font-medium text-sage-600 bg-sage-100 px-2 py-1 rounded mb-3">
      {disagreement.topics.name}
    </span>
  {/if}
  
  <h3 class="font-display text-lg font-semibold text-coal-900 group-hover:text-brand-600 transition-colors mb-3 line-clamp-2">
    {disagreement.title}
  </h3>
  
  {#if disagreement.subtitle}
    <p class="text-sm text-coal-500 mb-4 line-clamp-2">{disagreement.subtitle}</p>
  {/if}
  
  <div class="flex items-center gap-3">
    <div class="flex-1 text-center py-2 bg-coal-50 rounded-lg">
      <span class="text-xs font-medium text-coal-600">{disagreement.side_a_label}</span>
    </div>
    <div class="text-coal-300 font-bold text-xs">VS</div>
    <div class="flex-1 text-center py-2 bg-coal-50 rounded-lg">
      <span class="text-xs font-medium text-coal-600">{disagreement.side_b_label}</span>
    </div>
  </div>
</a>

<style>
  .line-clamp-2 {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
</style>
