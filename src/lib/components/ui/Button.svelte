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
      ? "bg-slate-100 text-slate-900 hover:bg-slate-200"
      : variant === "outline"
        ? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
        : variant === "destructive"
          ? "bg-rose-600 text-white hover:bg-rose-700"
          : variant === "ghost"
            ? "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            : "bg-indigo-600 text-white shadow-sm hover:bg-indigo-700"
  );

  const sizeClasses = $derived(
    size === "sm"
      ? "px-3 py-1.5 text-xs rounded-lg"
      : size === "lg"
        ? "px-5 py-3 text-sm rounded-xl"
        : "px-4 py-2 text-xs sm:text-sm rounded-xl"
  );
</script>

<button
  {type}
  {disabled}
  {onclick}
  class={cn(
    "inline-flex items-center justify-center gap-1.5 font-semibold transition-all disabled:pointer-events-none disabled:opacity-50",
    variantClasses,
    sizeClasses,
    className
  )}
>
  {@render children()}
</button>
