<script lang="ts">
  import { formatThaiDateShort } from "$lib/date-thai";
  import type { MeetingWithCounts } from "$types";

  interface Props {
    meetings: MeetingWithCounts[];
    selectedDate: string | null;
    selectedMeetingId: number | null;
    onselectMeeting: (id: number) => void;
    onclearDate: () => void;
    oncreateNew?: () => void;
  }

  let {
    meetings,
    selectedDate,
    selectedMeetingId,
    onselectMeeting,
    onclearDate,
    oncreateNew,
  }: Props = $props();
</script>

<div class="rounded-xl border border-white/[0.08] bg-zinc-900/50 p-4">
  <div class="mb-3 flex items-center justify-between">
    <h2 class="text-xs font-semibold uppercase tracking-wider text-zinc-400">
      {selectedDate
        ? `วันที่ ${formatThaiDateShort(selectedDate)}`
        : `รายการประชุม (${meetings.length})`}
    </h2>
    {#if selectedDate}
      <button type="button" onclick={onclearDate} class="text-xs text-zinc-400 hover:text-zinc-100">
        ล้างตัวกรอง
      </button>
    {/if}
  </div>

  {#if meetings.length === 0}
    <div class="rounded-lg border border-dashed border-white/10 bg-zinc-950/50 p-6 text-center">
      <p class="text-xs text-zinc-500">ไม่มีการประชุมในวันที่เลือก</p>
      {#if oncreateNew}
        <button type="button" onclick={oncreateNew} class="mt-2.5 text-xs font-medium text-zinc-200 hover:underline">
          + สร้างนัดประชุมในวันนี้
        </button>
      {:else}
        <a href="/president" class="mt-2.5 inline-block text-xs font-medium text-zinc-200 hover:underline">
          ไปหน้าจัดการประชุมเพื่อเพิ่มนัดหมาย
        </a>
      {/if}
    </div>
  {:else}
    <div class="max-h-[460px] space-y-2 overflow-y-auto pr-1">
      {#each meetings as m (m.id)}
        {@const active = m.id === selectedMeetingId}
        {@const hasMinutes = Boolean(m.summary?.trim()) || Boolean(m.action_items?.trim())}
        <button
          type="button"
          onclick={() => onselectMeeting(m.id)}
          class="w-full rounded-lg border p-3 text-left transition-colors {active
            ? 'border-white/25 bg-zinc-800/80'
            : 'border-white/[0.06] bg-zinc-950/40 hover:border-white/15 hover:bg-zinc-800/40'}"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-medium tabular-nums text-zinc-400">
              {formatThaiDateShort(m.meeting_date)} · {m.start_time} น.
            </span>
            {#if m.is_checkin_open === 1}
              <span class="inline-flex items-center gap-1 rounded-md border border-emerald-500/20 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-400">
                เปิดเช็คชื่อ
              </span>
            {:else if hasMinutes}
              <span class="rounded-md border border-white/10 bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-zinc-300">
                จดบันทึกแล้ว
              </span>
            {:else}
              <span class="text-[10px] text-zinc-500">ปิดเช็คชื่อ</span>
            {/if}
          </div>
          <p class="mt-1 line-clamp-1 text-sm font-medium text-zinc-100">{m.title}</p>
          <div class="mt-1.5 flex items-center justify-between text-[11px] text-zinc-500">
            <span class="truncate">{m.location || "ไม่ระบุสถานที่"}</span>
            <span class="shrink-0 tabular-nums text-zinc-400">
              {m.present_count + m.late_count}/{m.total_members}
            </span>
          </div>
        </button>
      {/each}
    </div>
  {/if}
</div>
