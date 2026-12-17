<script lang="ts">
  interface Props {
    variant?: "dashboard" | "list" | "table" | "document";
    rows?: number;
  }

  let { variant = "dashboard", rows = 4 }: Props = $props();
</script>

{#if variant === "dashboard"}
  <div class="animate-pulse space-y-6">
    <div class="h-16 rounded-xl bg-zinc-900"></div>
    <div class="grid gap-6 lg:grid-cols-12">
      <div class="space-y-4 lg:col-span-4">
        <div class="h-64 rounded-xl bg-zinc-900"></div>
        <div class="h-56 rounded-xl bg-zinc-900"></div>
      </div>
      <div class="space-y-4 lg:col-span-8">
        <div class="h-44 rounded-xl bg-zinc-900"></div>
        <div class="h-64 rounded-xl bg-zinc-900"></div>
      </div>
    </div>
  </div>
{:else if variant === "table"}
  <div class="animate-pulse space-y-3 rounded-xl border border-white/[0.08] bg-zinc-900/50 p-5">
    <div class="h-6 w-1/3 rounded-md bg-zinc-800"></div>
    {#each Array.from({ length: rows }) as _}
      <div class="flex items-center gap-4 border-t border-white/[0.06] pt-3">
        <div class="h-5 w-16 rounded bg-zinc-800"></div>
        <div class="h-5 flex-1 rounded bg-zinc-800"></div>
        <div class="h-5 w-24 rounded bg-zinc-800"></div>
        <div class="h-5 w-20 rounded bg-zinc-800"></div>
      </div>
    {/each}
  </div>
{:else if variant === "document"}
  <div class="animate-pulse space-y-4 rounded-xl border border-white/[0.08] bg-zinc-900/50 p-6">
    <div class="h-5 w-32 rounded-md bg-zinc-800"></div>
    <div class="h-7 w-2/3 rounded-md bg-zinc-800"></div>
    <div class="h-24 rounded-lg bg-zinc-800/60"></div>
    <div class="h-32 rounded-lg bg-zinc-800/60"></div>
  </div>
{:else}
  <div class="animate-pulse space-y-2.5">
    {#each Array.from({ length: rows }) as _}
      <div class="h-16 rounded-xl bg-zinc-900"></div>
    {/each}
  </div>
{/if}
