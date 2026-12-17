<script lang="ts">
  import type { AttendanceStatus } from "$types";

  interface Props {
    status: AttendanceStatus | null;
    size?: "sm" | "xs";
  }

  let { status, size = "sm" }: Props = $props();

  const sizeClass = $derived(size === "xs" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-0.5 text-xs");
</script>

{#if status === "present"}
  <span class="inline-flex items-center gap-1 rounded-md border border-emerald-500/20 bg-emerald-500/10 font-medium text-emerald-400 {sizeClass}">
    มาทันเวลา
  </span>
{:else if status === "late"}
  <span class="inline-flex items-center gap-1 rounded-md border border-amber-500/20 bg-amber-500/10 font-medium text-amber-400 {sizeClass}">
    มาสาย
  </span>
{:else if status === "leave"}
  <span class="inline-flex items-center gap-1 rounded-md border border-sky-500/20 bg-sky-500/10 font-medium text-sky-400 {sizeClass}">
    แจ้งลา
  </span>
{:else if status === "absent"}
  <span class="inline-flex items-center gap-1 rounded-md border border-rose-500/20 bg-rose-500/10 font-medium text-rose-400 {sizeClass}">
    ขาดประชุม
  </span>
{:else}
  <span class="inline-flex items-center gap-1 rounded-md border border-white/[0.06] bg-zinc-800/70 font-medium text-zinc-400 {sizeClass}">
    รอเช็คชื่อ
  </span>
{/if}
