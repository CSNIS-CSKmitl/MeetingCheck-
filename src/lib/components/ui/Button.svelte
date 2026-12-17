<script lang="ts">
  import type { Snippet } from "svelte";
  import { cn } from "$lib/utils";

  interface Props {
    variant?: "default" | "secondary" | "outline" | "destructive" | "ghost";
    size?: "sm" | "md" | "lg";
    type?: "button" | "submit" | "reset";
    disabled?: boolean;
    class?: string;
    onclick?: (e: MouseEvent) => void;
    children: Snippet;
  }

  let {
    variant = "default",
    size = "md",
    type = "button",
    disabled = false,
    class: className = "",
    onclick,
    children,
  }: Props = $props();

  const variantClasses = $derived(
    variant === "secondary"
      ? "bg-zinc-800 text-zinc-100 hover:bg-zinc-700"
      : variant === "outline"
        ? "border border-white/10 bg-zinc-900/60 text-zinc-200 hover:bg-zinc-800"
        : variant === "destructive"
          ? "border border-rose-500/30 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25"
          : variant === "ghost"
            ? "text-zinc-400 hover:bg-zinc-800/80 hover:text-zinc-100"
            : "bg-zinc-100 text-zinc-950 hover:bg-white"
  );

  const sizeClasses = $derived(
    size === "sm"
      ? "px-3 py-1.5 text-xs rounded-lg"
      : size === "lg"
        ? "px-5 py-2.5 text-sm rounded-xl"
        : "px-3.5 py-2 text-xs sm:text-sm rounded-lg"
  );
</script>

<button
  {type}
  {disabled}
  {onclick}
  class={cn(
    "inline-flex items-center justify-center gap-1.5 font-medium transition-colors disabled:pointer-events-none disabled:opacity-50",
    variantClasses,
    sizeClasses,
    className
  )}
>
  {@render children()}
</button>
