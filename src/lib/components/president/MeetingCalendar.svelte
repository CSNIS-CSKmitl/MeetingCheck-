<script lang="ts">
  import { ChevronLeft, ChevronRight } from "lucide-svelte";
  import { formatThaiMonthYear } from "$lib/date-thai";
  import type { MeetingWithCounts } from "$types";

  interface Props {
    meetings: MeetingWithCounts[];
    selectedDate: string | null;
    today: string;
    onselectDate: (dateStr: string | null) => void;
  }

  let { meetings, selectedDate, today, onselectDate }: Props = $props();

  const WEEKDAYS_SHORT = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."];
  let calYear = $state(Number(today.slice(0, 4)));
  let calMonth0 = $state(Number(today.slice(5, 7)) - 1);

  const meetingsByDate = $derived.by(() => {
    const map = new Map<string, MeetingWithCounts[]>();
    for (const m of meetings) {
      const arr = map.get(m.meeting_date) ?? [];
      arr.push(m);
      map.set(m.meeting_date, arr);
    }
    return map;
  });

  const calendarDays = $derived.by(() => {
    const firstDay = new Date(Date.UTC(calYear, calMonth0, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(calYear, calMonth0 + 1, 0)).getUTCDate();
    const cells: Array<{ dateStr: string | null; dayNum: number | null }> = [];
    for (let i = 0; i < firstDay; i++) cells.push({ dateStr: null, dayNum: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(calMonth0 + 1).padStart(2, "0");
      const dd = String(d).padStart(2, "0");
      cells.push({ dateStr: `${calYear}-${mm}-${dd}`, dayNum: d });
    }
    return cells;
  });

  function prevMonth() {
    if (calMonth0 === 0) {
      calMonth0 = 11;
      calYear -= 1;
    } else {
      calMonth0 -= 1;
    }
  }

  function nextMonth() {
    if (calMonth0 === 11) {
      calMonth0 = 0;
      calYear += 1;
    } else {
      calMonth0 += 1;
    }
  }
</script>

<div class="rounded-xl border border-white/[0.08] bg-zinc-900/50 p-4">
  <div class="mb-3 flex items-center justify-between">
    <button
      type="button"
      onclick={prevMonth}
      class="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
      aria-label="เดือนก่อนหน้า"
    >
      <ChevronLeft class="h-4 w-4" />
    </button>
    <span class="text-sm font-semibold tracking-tight text-zinc-100">
      {formatThaiMonthYear(calYear, calMonth0)}
    </span>
    <button
      type="button"
      onclick={nextMonth}
      class="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
      aria-label="เดือนถัดไป"
    >
      <ChevronRight class="h-4 w-4" />
    </button>
  </div>

  <div class="mb-1 grid grid-cols-7 text-center text-[11px] font-medium text-zinc-500">
    {#each WEEKDAYS_SHORT as w}
      <div class="py-1">{w}</div>
    {/each}
  </div>

  <div class="grid grid-cols-7 gap-1 text-center text-xs tabular-nums">
    {#each calendarDays as cell, idx (idx)}
      {#if !cell.dateStr || !cell.dayNum}
        <div class="h-8"></div>
      {:else}
        {@const dayMeetings = meetingsByDate.get(cell.dateStr) ?? []}
        {@const hasOpen = dayMeetings.some((m) => m.is_checkin_open === 1)}
        {@const isSelected = selectedDate === cell.dateStr}
        {@const isToday = cell.dateStr === today}
        <button
          type="button"
          onclick={() => onselectDate(isSelected ? null : cell.dateStr!)}
          class="relative flex h-8 flex-col items-center justify-center rounded-lg font-medium transition {isSelected
            ? 'bg-zinc-100 font-semibold text-zinc-950'
            : isToday
              ? 'bg-zinc-800 font-semibold text-zinc-100 ring-1 ring-white/20'
              : dayMeetings.length > 0
                ? 'bg-zinc-800/40 text-zinc-200 hover:bg-zinc-800'
                : 'text-zinc-500 hover:bg-zinc-800/50 hover:text-zinc-300'}"
        >
          <span>{cell.dayNum}</span>
          {#if dayMeetings.length > 0}
            <span
              class="mt-0.5 h-1 w-1 rounded-full {isSelected
                ? 'bg-zinc-950'
                : hasOpen
                  ? 'bg-emerald-400'
                  : 'bg-zinc-400'}"
            ></span>
          {/if}
        </button>
      {/if}
    {/each}
  </div>

  <div class="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-2.5 text-[11px]">
    <div class="flex items-center gap-3 text-zinc-500">
      <span class="inline-flex items-center gap-1.5">
        <span class="h-1.5 w-1.5 rounded-full bg-emerald-400"></span> เปิดเช็คชื่อ
      </span>
      <span class="inline-flex items-center gap-1.5">
        <span class="h-1.5 w-1.5 rounded-full bg-zinc-400"></span> มีนัดประชุม
      </span>
    </div>
    {#if selectedDate}
      <button
        type="button"
        onclick={() => onselectDate(null)}
        class="font-medium text-zinc-300 hover:text-white"
      >
        ดูทุกวัน
      </button>
    {/if}
  </div>
</div>
