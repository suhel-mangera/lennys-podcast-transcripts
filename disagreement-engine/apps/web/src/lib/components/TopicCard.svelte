<script lang="ts">
  export let topic: {
    slug: string;
    name: string;
    category: string;
    disagreement_count: number;
  };

  const categoryColors: Record<string, string> = {
    strategy: 'text-purple-600 bg-purple-50 border-purple-200',
    growth: 'text-green-600 bg-green-50 border-green-200',
    product: 'text-blue-600 bg-blue-50 border-blue-200',
    org: 'text-orange-600 bg-orange-50 border-orange-200',
    execution: 'text-indigo-600 bg-indigo-50 border-indigo-200',
    leadership: 'text-rose-600 bg-rose-50 border-rose-200',
    other: 'text-coal-600 bg-coal-50 border-coal-200'
  };

  $: colorClass = categoryColors[topic.category] || categoryColors.other;
</script>

<a 
  href="/topic/{topic.slug}" 
  class="group block border rounded-lg p-4 hover:shadow-md transition-all duration-200 {colorClass}"
>
  <h3 class="font-medium text-coal-900 group-hover:text-current mb-1">
    {topic.name}
  </h3>
  <p class="text-xs text-coal-500">
    {topic.disagreement_count} {topic.disagreement_count === 1 ? 'debate' : 'debates'}
  </p>
</a>
