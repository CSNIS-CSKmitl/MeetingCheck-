<script lang="ts">
  interface Props {
    variant?: "dashboard" | "list" | "table" | "document";
    rows?: number;
  }

  let { variant = "dashboard", rows = 4 }: Props = $props();
</script>

{#if variant === "dashboard"}
  <div class="animate-pulse space-y-6">
    <div class="h-24 rounded-2xl bg-slate-200/80"></div>
    <div class="grid gap-6 lg:grid-cols-12">
      <div class="space-y-4 lg:col-span-4">
        <div class="h-64 rounded-2xl bg-slate-200/80"></div>
        <div class="h-56 rounded-2xl bg-slate-200/80"></div>
      </div>
      <div class="space-y-4 lg:col-span-8">
        <div class="h-44 rounded-2xl bg-slate-200/80"></div>
        <div class="h-64 rounded-2xl bg-slate-200/80"></div>
      </div>
    </div>
  </div>
{:else if variant === "table"}
  <div class="animate-pulse space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
    <div class="h-8 w-1/3 rounded-lg bg-slate-200"></div>
    {#each Array.from({ length: rows }) as _}
      <div class="flex items-center gap-4 border-t border-slate-100 pt-3">
        <div class="h-6 w-16 rounded bg-slate-200"></div>
        <div class="h-6 flex-1 rounded bg-slate-200"></div>
        <div class="h-6 w-24 rounded bg-slate-200"></div>
        <div class="h-6 w-20 rounded bg-slate-200"></div>
      </div>
    {/each}
  </div>
{:else if variant === "document"}
  <div class="animate-pulse space-y-4 rounded-2xl border border-slate-200 bg-white p-8">
    <div class="h-6 w-32 rounded-lg bg-slate-200"></div>
    <div class="h-8 w-2/3 rounded-lg bg-slate-200"></div>
    <div class="h-24 rounded-xl bg-slate-100"></div>
    <div class="h-32 rounded-xl bg-slate-100"></div>
  </div>
{:else}
  <div class="animate-pulse space-y-3">
    {#each Array.from({ length: rows }) as _}
      <div class="h-20 rounded-2xl bg-slate-200/80"></div>
    {/each}
  </div>
{/if}
