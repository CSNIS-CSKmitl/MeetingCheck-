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
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
    <div class="max-h-[90vh] w-full {widthClass} overflow-y-auto rounded-xl border border-white/10 bg-[#121215] p-6 shadow-2xl">
      <div class="mb-5 flex items-center justify-between border-b border-white/[0.08] pb-3.5">
        <h2 class="text-base font-semibold tracking-tight text-zinc-100">{title}</h2>
        <button
          type="button"
          onclick={onclose}
          class="rounded-lg p-1 text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-200"
          aria-label="ปิดหน้าต่าง"
        >
          <X class="h-4 w-4" />
        </button>
      </div>
      {@render children()}
    </div>
  </div>
{/if}
