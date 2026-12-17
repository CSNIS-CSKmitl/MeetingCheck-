<script lang="ts">
  import { formatThaiDateShort } from "$lib/date-thai";
  import type { MeetingWithCounts } from "$types";

  interface Props {
    meetings: MeetingWithCounts[];
    selectedDate: string | null;
    selectedMeetingId: number | null;
    onselectMeeting: (id: number) => void;
    onclearDate: () => void;
    oncreateNew: () => void;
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

<div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
  <div class="mb-3 flex items-center justify-between">
    <h2 class="text-sm font-bold text-slate-900">
      {selectedDate
        ? `ประชุมวันที่ ${formatThaiDateShort(selectedDate)}`
        : `รายการประชุมทั้งหมด (${meetings.length})`}
    </h2>
    {#if selectedDate}
      <button type="button" onclick={onclearDate} class="text-xs text-slate-500 hover:text-slate-800">
        ล้างตัวกรอง
      </button>
    {/if}
  </div>

  {#if meetings.length === 0}
    <div class="rounded-xl bg-slate-50 p-6 text-center">
      <p class="text-xs text-slate-500">ไม่มีการประชุมในวันที่เลือก</p>
      <button type="button" onclick={oncreateNew} class="mt-2.5 text-xs font-semibold text-indigo-600 hover:underline">
        + สร้างนัดประชุมในวันนี้
      </button>
    </div>
  {:else}
    <div class="max-h-[460px] space-y-2.5 overflow-y-auto pr-1">
      {#each meetings as m (m.id)}
        {@const active = m.id === selectedMeetingId}
        {@const hasMinutes = Boolean(m.summary?.trim()) || Boolean(m.action_items?.trim())}
        <button
          type="button"
          onclick={() => onselectMeeting(m.id)}
          class="w-full rounded-xl border p-3.5 text-left transition-all {active
            ? 'border-indigo-600 bg-indigo-50/60 shadow-sm ring-1 ring-indigo-600'
            : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50'}"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-semibold text-indigo-600">
              {formatThaiDateShort(m.meeting_date)} • {m.start_time} น.
            </span>
            {#if m.is_checkin_open === 1}
              <span class="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                เปิดเช็คชื่อ
              </span>
            {:else if hasMinutes}
              <span class="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                จดบันทึกแล้ว
              </span>
            {:else}
              <span class="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                ปิดเช็คชื่อ
              </span>
            {/if}
          </div>
          <p class="mt-1 line-clamp-1 text-sm font-bold text-slate-900">{m.title}</p>
          <div class="mt-2 flex items-center justify-between text-xs text-slate-500">
            <span class="truncate">{m.location || "ไม่ระบุสถานที่"}</span>
            <span class="shrink-0 font-medium text-slate-700">
              เข้า {m.present_count + m.late_count}/{m.total_members}
            </span>
          </div>
        </button>
      {/each}
    </div>
  {/if}
</div>
