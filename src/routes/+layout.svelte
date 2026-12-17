<script lang="ts">
  import "../app.css";
  import type { Snippet } from "svelte";
  import Navbar from "$lib/components/Navbar.svelte";
  import ToastContainer from "$lib/components/ToastContainer.svelte";

  interface Props {
    children: Snippet;
  }

  let { children }: Props = $props();
</script>

<Navbar />
<main class="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
  {@render children()}
</main>
<ToastContainer />
