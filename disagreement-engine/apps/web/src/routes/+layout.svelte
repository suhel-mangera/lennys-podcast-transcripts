<script lang="ts">
  import '../app.css';
</script>

<div class="min-h-screen flex flex-col">
  <header class="border-b border-coal-200 bg-white/80 backdrop-blur-sm sticky top-0 z-50">
    <nav class="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
      <a href="/" class="font-display text-xl font-semibold text-coal-900 hover:text-brand-600 transition-colors">
        Disagreement Engine
      </a>
      <div class="flex items-center gap-6">
        <a href="/#topics" class="text-sm text-coal-600 hover:text-coal-900 transition-colors">
          Topics
        </a>
        <a href="/context" class="text-sm text-coal-600 hover:text-coal-900 transition-colors">
          Find Your Path
        </a>
      </div>
    </nav>
  </header>

  <main class="flex-1">
    <slot />
  </main>

  <footer class="border-t border-coal-200 bg-coal-50 mt-auto">
    <div class="max-w-6xl mx-auto px-6 py-8">
      <div class="flex flex-col md:flex-row justify-between items-center gap-4">
        <p class="text-sm text-coal-500">
          Built with insights from <a href="https://lennyspodcast.com" class="text-brand-600 hover:underline" target="_blank" rel="noopener">Lenny's Podcast</a>
        </p>
        <div class="flex gap-6 text-sm text-coal-500">
          <a href="/admin" class="hover:text-coal-700">Admin</a>
        </div>
      </div>
    </div>
  </footer>
</div>
