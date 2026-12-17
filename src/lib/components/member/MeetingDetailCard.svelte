<script lang="ts">
  import { ArrowRight, BookOpen, Calendar, CheckSquare, Clock, FileText, MapPin } from "lucide-svelte";
  import { formatThaiDateFull } from "$lib/date-thai";
  import type { MeetingWithCounts } from "$types";

  interface Props {
    meeting: MeetingWithCounts;
  }

  let { meeting }: Props = $props();
</script>

<div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
  <h3 class="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
    <FileText class="h-5 w-5 text-emerald-600" />
    รายละเอียดการประชุมรอบนี้
  </h3>

  <div class="space-y-2.5 text-sm">
    <div class="flex items-start gap-2.5 text-slate-700">
      <Calendar class="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
      <span class="font-medium">{formatThaiDateFull(meeting.meeting_date)}</span>
    </div>
    <div class="flex items-start gap-2.5 text-slate-700">
      <Clock class="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
      <span>
        เวลา {meeting.start_time} - {meeting.end_time} น.
        <span class="ml-1.5 text-xs text-slate-500">
          (สายหลังเริ่ม {meeting.late_after_minutes} นาที)
        </span>
      </span>
    </div>
    {#if meeting.location}
      <div class="flex items-start gap-2.5 text-slate-700">
        <MapPin class="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
        <span>{meeting.location}</span>
      </div>
    {/if}
  </div>

  <div class="mt-4 space-y-3 border-t border-slate-100 pt-4">
    <div>
      <h4 class="text-xs font-bold uppercase tracking-wider text-slate-500">วาระการประชุม</h4>
      <p class="mt-1.5 whitespace-pre-line rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
        {meeting.agenda || "ไม่ได้ระบุวาระการประชุม"}
      </p>
    </div>

    {#if meeting.summary}
      <div>
        <h4 class="text-xs font-bold uppercase tracking-wider text-emerald-700">
          บันทึกผลการประชุม / มติที่ประชุม
        </h4>
        <p class="mt-1.5 whitespace-pre-line rounded-xl bg-emerald-50/70 p-3 text-sm text-slate-800">
          {meeting.summary}
        </p>
      </div>
    {/if}

    {#if meeting.action_items}
      <div>
        <h4 class="flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-slate-600">
          <CheckSquare class="h-3.5 w-3.5 text-emerald-600" />
          งานที่มอบหมาย
        </h4>
        <p class="mt-1.5 whitespace-pre-line rounded-xl bg-slate-50 p-3 text-sm text-slate-800">
          {meeting.action_items}
        </p>
      </div>
    {/if}
  </div>

  <div class="mt-4 border-t border-slate-100 pt-4">
    <a
      href="/member/minutes"
      class="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
    >
      <span class="inline-flex items-center gap-2">
        <BookOpen class="h-4 w-4 text-emerald-600" />
        เปิดอ่านบันทึกการประชุมย้อนหลังทั้งหมด
      </span>
      <ArrowRight class="h-4 w-4" />
    </a>
  </div>
</div>
