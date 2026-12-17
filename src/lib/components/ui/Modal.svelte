<script lang="ts">
  import type { Snippet } from "svelte";
  import { X } from "lucide-svelte";

  interface Props {
    open: boolean;
    title: string;
    maxWidth?: "sm" | "md" | "lg" | "xl";
    onclose: () => void;
    children: Snippet;
  }

  let { open, title, maxWidth = "md", onclose, children }: Props = $props();

  const widthClass = $derived(
    maxWidth === "sm"
      ? "max-w-sm"
      : maxWidth === "lg"
        ? "max-w-lg"
        : maxWidth === "xl"
          ? "max-w-xl"
          : "max-w-md"
  );
</script>

{#if open}
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
    <div class="max-h-[90vh] w-full {widthClass} overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
      <div class="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
        <h2 class="text-lg font-bold text-slate-900">{title}</h2>
        <button
          type="button"
          onclick={onclose}
          class="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          aria-label="ปิดหน้าต่าง"
        >
          <X class="h-5 w-5" />
        </button>
      </div>
      {@render children()}
    </div>
  </div>
{/if}
