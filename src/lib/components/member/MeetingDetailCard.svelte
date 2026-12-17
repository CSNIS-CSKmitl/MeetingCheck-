<script lang="ts">
  import { ArrowRight, BookOpen, Calendar, CheckSquare, Clock, MapPin } from "lucide-svelte";
  import { formatThaiDateFull } from "$lib/date-thai";
  import type { MeetingWithCounts } from "$types";

  interface Props {
    meeting: MeetingWithCounts;
  }

  let { meeting }: Props = $props();
</script>

<div class="rounded-xl border border-white/[0.08] bg-zinc-900/50 p-5 sm:p-6">
  <h3 class="mb-4 text-sm font-semibold tracking-tight text-zinc-100">
    รายละเอียดการประชุมรอบนี้
  </h3>

  <div class="space-y-2 text-xs text-zinc-300">
    <div class="flex items-start gap-2.5">
      <Calendar class="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" />
      <span>{formatThaiDateFull(meeting.meeting_date)}</span>
    </div>
    <div class="flex items-start gap-2.5 tabular-nums">
      <Clock class="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" />
      <span>
        เวลา {meeting.start_time} - {meeting.end_time} น.
        <span class="ml-1 text-zinc-500">(สายหลัง {meeting.late_after_minutes} นาที)</span>
      </span>
    </div>
    {#if meeting.location}
      <div class="flex items-start gap-2.5">
        <MapPin class="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" />
        <span>{meeting.location}</span>
      </div>
    {/if}
  </div>

  <div class="mt-4 space-y-3 border-t border-white/[0.06] pt-4">
    <div>
      <h4 class="text-[11px] font-medium uppercase tracking-wider text-zinc-500">วาระการประชุม</h4>
      <p class="mt-1.5 whitespace-pre-line rounded-lg border border-white/[0.06] bg-zinc-950/50 p-3 text-xs leading-relaxed text-zinc-300">
        {meeting.agenda || "ไม่ได้ระบุวาระการประชุม"}
      </p>
    </div>

    {#if meeting.summary}
      <div>
        <h4 class="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
          บันทึกผลการประชุม
        </h4>
        <div class="prose prose-sm prose-invert mt-1.5 max-w-none rounded-lg border border-white/[0.06] bg-zinc-950/50 p-3 text-xs leading-relaxed text-zinc-300">
          {@html meeting.summary}
        </div>
      </div>
    {/if}

    {#if meeting.action_items}
      <div>
        <h4 class="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-emerald-400/80">
          <CheckSquare class="h-3 w-3" />
          งานที่มอบหมาย
        </h4>
        <div class="prose prose-sm prose-invert mt-1.5 max-w-none rounded-lg border border-white/[0.06] bg-zinc-950/50 p-3 text-xs leading-relaxed text-zinc-300">
          {@html meeting.action_items}
        </div>
      </div>
    {/if}
  </div>

  <div class="mt-4 border-t border-white/[0.06] pt-4">
    <a
      href="/member/minutes"
      class="flex items-center justify-between rounded-lg border border-white/10 bg-zinc-900 px-3.5 py-2.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800"
    >
      <span class="inline-flex items-center gap-2">
        <BookOpen class="h-3.5 w-3.5 text-zinc-400" />
        เปิดอ่านบันทึกการประชุมย้อนหลังทั้งหมด
      </span>
      <ArrowRight class="h-3.5 w-3.5 text-zinc-500" />
    </a>
  </div>
</div>
