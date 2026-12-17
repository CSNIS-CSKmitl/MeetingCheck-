<script lang="ts">
  import { toast } from "$lib/stores/toast";
  import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from "lucide-svelte";
  import { fly } from "svelte/transition";
</script>

<div
  class="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0 print:hidden"
  aria-live="polite"
>
  {#each $toast as item (item.id)}
    <div
      transition:fly={{ x: 40, duration: 200 }}
      class="pointer-events-auto flex items-start gap-2.5 rounded-xl border border-white/10 bg-[#18181b]/95 p-3.5 text-zinc-100 shadow-2xl backdrop-blur-md"
    >
      <div class="mt-0.5 shrink-0">
        {#if item.type === "success"}
          <CheckCircle2 class="h-4 w-4 text-emerald-400" />
        {:else if item.type === "error"}
          <AlertCircle class="h-4 w-4 text-rose-400" />
        {:else if item.type === "warning"}
          <AlertTriangle class="h-4 w-4 text-amber-400" />
        {:else}
          <Info class="h-4 w-4 text-zinc-300" />
        {/if}
      </div>

      <div class="min-w-0 flex-1">
        {#if item.title}
          <p class="text-xs font-semibold text-zinc-100">{item.title}</p>
        {/if}
        <p class="text-xs leading-relaxed text-zinc-300">{item.message}</p>
      </div>

      <button
        type="button"
        onclick={() => toast.dismiss(item.id)}
        class="shrink-0 rounded-md p-1 text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-200"
        aria-label="ปิดการแจ้งเตือน"
      >
        <X class="h-3.5 w-3.5" />
      </button>
    </div>
  {/each}
</div>
