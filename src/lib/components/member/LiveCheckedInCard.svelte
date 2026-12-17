<script lang="ts">
  import StatusBadge from "$lib/components/ui/StatusBadge.svelte";
  import { formatTimeFromIso } from "$lib/date-thai";
  import type { RosterItem } from "$types";

  interface Props {
    roster: RosterItem[];
    totalMembers: number;
  }

  let { roster, totalMembers }: Props = $props();

  const checkedInList = $derived(
    roster.filter((r) => r.status === "present" || r.status === "late" || r.status === "leave")
  );
</script>

<div class="rounded-xl border border-white/[0.08] bg-zinc-900/50 p-5 sm:p-6">
  <div class="mb-3 flex items-center justify-between">
    <h3 class="text-sm font-semibold text-zinc-100">
      เช็คชื่อแล้ว <span class="font-normal tabular-nums text-zinc-400">({checkedInList.length}/{totalMembers})</span>
    </h3>
    <span class="text-[11px] text-zinc-500">เรียลไทม์</span>
  </div>

  {#if checkedInList.length === 0}
    <p class="py-4 text-center text-xs text-zinc-500">ยังไม่มีผู้เช็คชื่อในรอบนี้</p>
  {:else}
    <div class="max-h-56 space-y-1.5 overflow-y-auto pr-1">
      {#each checkedInList as item (item.member_id)}
        <div class="flex items-center justify-between rounded-lg border border-white/[0.06] bg-zinc-950/50 px-3 py-2 text-xs">
          <div>
            <span class="font-medium text-zinc-200">น้อง{item.nickname}</span>
            <span class="text-zinc-500"> ({item.department})</span>
          </div>
          <div class="flex items-center gap-2">
            <span class="font-mono text-[11px] text-zinc-500">{formatTimeFromIso(item.checked_in_at)}</span>
            <StatusBadge status={item.status} size="xs" />
          </div>
        </div>
      {/each}
    </div>
  {/if}
</div>
