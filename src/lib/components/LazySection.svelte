<script lang="ts">
  import { onMount } from "svelte";
  import type { Snippet } from "svelte";
  import SkeletonLoader from "./SkeletonLoader.svelte";

  interface Props {
    skeletonVariant?: "dashboard" | "list" | "table" | "document";
    rows?: number;
    children: Snippet;
  }

  let { skeletonVariant = "list", rows = 3, children }: Props = $props();

  let containerEl: HTMLDivElement | undefined = $state();
  let isVisible = $state(false);

  onMount(() => {
    if (!containerEl || typeof IntersectionObserver === "undefined") {
      isVisible = true;
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          isVisible = true;
          observer.disconnect();
        }
      },
      { rootMargin: "120px" }
    );

    observer.observe(containerEl);
    return () => observer.disconnect();
  });
</script>

<div bind:this={containerEl}>
  {#if isVisible}
    {@render children()}
  {:else}
    <SkeletonLoader variant={skeletonVariant} {rows} />
  {/if}
</div>
