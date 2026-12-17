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
  <span class="inline-flex rounded-full bg-emerald-100 font-semibold text-emerald-700 {sizeClass}">
    มาทันเวลา
  </span>
{:else if status === "late"}
  <span class="inline-flex rounded-full bg-amber-100 font-semibold text-amber-700 {sizeClass}">
    มาสาย
  </span>
{:else if status === "leave"}
  <span class="inline-flex rounded-full bg-sky-100 font-semibold text-sky-700 {sizeClass}">
    แจ้งลา
  </span>
{:else if status === "absent"}
  <span class="inline-flex rounded-full bg-rose-100 font-semibold text-rose-700 {sizeClass}">
    ขาดประชุม
  </span>
{:else}
  <span class="inline-flex rounded-full bg-slate-100 font-medium text-slate-500 {sizeClass}">
    รอเช็คชื่อ
  </span>
{/if}
