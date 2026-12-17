<script lang="ts">
  import { toast } from "$lib/stores/toast";
  import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from "lucide-svelte";
  import { fly } from "svelte/transition";
</script>

<div
  class="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0 print:hidden"
  aria-live="polite"
>
  {#each $toast as item (item.id)}
    <div
      transition:fly={{ x: 40, duration: 220 }}
      class="pointer-events-auto flex items-start gap-3 rounded-2xl border p-4 shadow-lg backdrop-blur-md {item.type ===
      'success'
        ? 'border-emerald-200 bg-emerald-50/95 text-emerald-900'
        : item.type === 'error'
          ? 'border-rose-200 bg-rose-50/95 text-rose-900'
          : item.type === 'warning'
            ? 'border-amber-200 bg-amber-50/95 text-amber-900'
            : 'border-indigo-200 bg-indigo-50/95 text-indigo-900'}"
    >
      <div class="mt-0.5 shrink-0">
        {#if item.type === "success"}
          <CheckCircle2 class="h-5 w-5 text-emerald-600" />
        {:else if item.type === "error"}
          <AlertCircle class="h-5 w-5 text-rose-600" />
        {:else if item.type === "warning"}
          <AlertTriangle class="h-5 w-5 text-amber-600" />
        {:else}
          <Info class="h-5 w-5 text-indigo-600" />
        {/if}
      </div>

      <div class="min-w-0 flex-1">
        {#if item.title}
          <p class="text-xs font-bold">{item.title}</p>
        {/if}
        <p class="text-xs leading-relaxed opacity-90">{item.message}</p>
      </div>

      <button
        type="button"
        onclick={() => toast.dismiss(item.id)}
        class="shrink-0 rounded-lg p-1 opacity-60 transition hover:bg-black/5 hover:opacity-100"
        aria-label="ปิดการแจ้งเตือน"
      >
        <X class="h-4 w-4" />
      </button>
    </div>
  {/each}
</div>
