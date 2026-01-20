<script lang="ts">
  export let position: {
    id: string;
    claim: string;
    reasoning?: string;
    quote?: string;
    confidence: number;
    context_tags: string[];
    guests?: {
      name: string;
      company?: string;
      title?: string;
      image_url?: string;
    };
  };
  export let side: 'a' | 'b' = 'a';

  $: borderClass = side === 'a' ? 'border-l-brand-400' : 'border-l-sage-400';
</script>

<div class="bg-white rounded-lg border border-coal-200 {borderClass} border-l-4 p-4">
  <!-- Guest Info -->
  {#if position.guests}
    <div class="flex items-center gap-3 mb-3">
      {#if position.guests.image_url}
        <img 
          src={position.guests.image_url} 
          alt={position.guests.name}
          class="w-8 h-8 rounded-full object-cover"
        />
      {:else}
        <div class="w-8 h-8 rounded-full bg-coal-200 flex items-center justify-center text-coal-500 text-sm font-medium">
          {position.guests.name.charAt(0)}
        </div>
      {/if}
      <div>
        <p class="font-medium text-coal-900 text-sm">{position.guests.name}</p>
        {#if position.guests.company}
          <p class="text-xs text-coal-500">{position.guests.company}</p>
        {/if}
      </div>
    </div>
  {/if}

  <!-- Claim -->
  <p class="text-coal-800 font-medium mb-2">{position.claim}</p>

  <!-- Quote -->
  {#if position.quote}
    <blockquote class="text-sm text-coal-600 italic border-l-2 border-coal-200 pl-3 mb-3">
      "{position.quote}"
    </blockquote>
  {/if}

  <!-- Meta -->
  <div class="flex items-center gap-2 flex-wrap">
    <!-- Confidence -->
    <div class="flex items-center gap-1">
      {#each Array(5) as _, i}
        <div 
          class="w-1.5 h-1.5 rounded-full {i < position.confidence ? (side === 'a' ? 'bg-brand-400' : 'bg-sage-400') : 'bg-coal-200'}"
        ></div>
      {/each}
    </div>

    <!-- Context Tags -->
    {#if position.context_tags?.length > 0}
      <div class="text-xs text-coal-400">•</div>
      {#each position.context_tags.slice(0, 3) as tag}
        <span class="text-xs text-coal-500 bg-coal-100 px-2 py-0.5 rounded">{tag}</span>
      {/each}
    {/if}
  </div>
</div>
