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

<div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
  <div class="mb-3 flex items-center justify-between">
    <h3 class="text-sm font-bold text-slate-900">
      สมาชิกที่เช็คชื่อแล้ว ({checkedInList.length}/{totalMembers} คน)
    </h3>
    <span class="text-xs text-slate-400">เรียลไทม์</span>
  </div>

  {#if checkedInList.length === 0}
    <p class="py-4 text-center text-xs text-slate-500">ยังไม่มีผู้เช็คชื่อในรอบนี้</p>
  {:else}
    <div class="max-h-56 space-y-2 overflow-y-auto pr-1">
      {#each checkedInList as item (item.member_id)}
        <div class="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs">
          <div>
            <span class="font-bold text-slate-800">น้อง{item.nickname}</span>
            <span class="text-slate-500"> ({item.department})</span>
          </div>
          <div class="flex items-center gap-2">
            <span class="text-slate-400">{formatTimeFromIso(item.checked_in_at)}</span>
            <StatusBadge status={item.status} size="xs" />
          </div>
        </div>
      {/each}
    </div>
  {/if}
</div>
