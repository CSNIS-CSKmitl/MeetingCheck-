<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/state";
  import { goto } from "$app/navigation";
  import { BookOpen, Calendar, Clock, MapPin, Users } from "lucide-svelte";
  import PresidentGuard from "$lib/components/PresidentGuard.svelte";
  import SkeletonLoader from "$lib/components/SkeletonLoader.svelte";
  import MeetingCalendar from "$lib/components/president/MeetingCalendar.svelte";
  import MeetingListSidebar from "$lib/components/president/MeetingListSidebar.svelte";
  import MinutesRecorderCard from "$lib/components/president/MinutesRecorderCard.svelte";
  import { formatThaiDateFull, getTodayBangkok } from "$lib/date-thai";
  import { toast } from "$lib/stores/toast";
  import { logError } from "$lib/logger";
  import type { MeetingWithCounts, RosterItem } from "$types";

  const today = getTodayBangkok();

  let meetings = $state<MeetingWithCounts[]>([]);
  let selectedDate = $state<string | null>(null);
  let selectedMeetingId = $state<number | null>(null);
  let meetingDetail = $state<MeetingWithCounts | null>(null);
  let roster = $state<RosterItem[]>([]);
  let loading = $state(true);

  async function loadMeetings(keepSelectedId?: number | null) {
    try {
      const res = await fetch("/api/meetings");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const list: MeetingWithCounts[] = data.meetings ?? [];
      meetings = list;

      if (keepSelectedId && list.some((m) => m.id === keepSelectedId)) {
        selectedMeetingId = keepSelectedId;
      } else if (list.length > 0) {
        const todayMeeting = list.find((m) => m.meeting_date === today);
        const openMeeting = list.find((m) => m.is_checkin_open === 1);
        selectedMeetingId = todayMeeting?.id ?? openMeeting?.id ?? list[0].id;
      } else {
        selectedMeetingId = null;
      }
    } catch (err) {
      logError("PresidentNotesPage:loadMeetings", "Failed to load meetings", err);
      toast.error("ไม่สามารถโหลดรายการประชุมได้");
    } finally {
      loading = false;
    }
  }

  async function loadMeetingDetail(id: number) {
    try {
      const res = await fetch(`/api/meetings/${id}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      meetingDetail = data.meeting;
      roster = data.roster ?? [];
    } catch (err) {
      logError("PresidentNotesPage:loadMeetingDetail", `Failed to load meeting #${id}`, err);
      toast.error("ไม่สามารถโหลดรายละเอียดการประชุมได้");
    }
  }

  onMount(() => {
    const paramId = page.params.id ? Number(page.params.id) : null;
    loadMeetings(paramId);
  });

  $effect(() => {
    if (selectedMeetingId) {
      loadMeetingDetail(selectedMeetingId);
      const targetPath = `/president/notes/${selectedMeetingId}`;
      if (page.url.pathname !== targetPath) {
        goto(targetPath, { replaceState: true, noScroll: true, keepFocus: true });
      }
    } else {
      meetingDetail = null;
      roster = [];
    }
  });

  const attendedCount = $derived(
    roster.filter((r) => r.status === "present" || r.status === "late").length
  );

  const visibleMeetings = $derived(
    selectedDate ? meetings.filter((m) => m.meeting_date === selectedDate) : meetings
  );

  function handleSelectDate(dateStr: string | null) {
    selectedDate = dateStr;
    if (dateStr) {
      const dayMeetings = meetings.filter((m) => m.meeting_date === dateStr);
      if (dayMeetings.length > 0 && !dayMeetings.some((m) => m.id === selectedMeetingId)) {
        selectedMeetingId = dayMeetings[0].id;
      } else if (dayMeetings.length === 0) {
        selectedMeetingId = null;
      }
    }
  }

  async function handleSaveMinutes(payload: {
    agenda: string;
    summary: string;
    action_items: string;
    recorder_name: string;
  }): Promise<boolean> {
    if (!meetingDetail) return false;
    try {
      const res = await fetch(`/api/meetings/${meetingDetail.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await Promise.all([
        loadMeetings(meetingDetail.id),
        loadMeetingDetail(meetingDetail.id),
      ]);
      toast.success("บันทึกรายงานการประชุมเรียบร้อย สมาชิกเปิดอ่านย้อนหลังได้ทันที");
      return true;
    } catch (err) {
      logError("PresidentNotesPage:handleSaveMinutes", "Failed to save minutes", err);
      toast.error("ไม่สามารถบันทึกการประชุมได้");
      return false;
    }
  }
</script>

<PresidentGuard>
  {#if loading}
    <SkeletonLoader variant="dashboard" />
  {:else}
    <div class="space-y-6">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 class="text-xl font-semibold tracking-tight text-zinc-100 sm:text-2xl">
            จดบันทึกการประชุม
          </h1>
          <p class="mt-0.5 text-xs text-zinc-400">
            เลือกวันที่และการประชุมที่ต้องการจดบันทึกวาระ สรุปมติที่ประชุม และงานที่มอบหมาย
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <a
            href="/president/minutes"
            class="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800"
          >
            <BookOpen class="h-3.5 w-3.5 text-zinc-400" />
            ดูคลังบันทึกย้อนหลัง
          </a>
        </div>
      </div>

      <div class="grid gap-6 lg:grid-cols-12">
        <div class="space-y-5 lg:col-span-4">
          <MeetingCalendar
            {meetings}
            {selectedDate}
            {today}
            onselectDate={handleSelectDate}
          />
          <MeetingListSidebar
            meetings={visibleMeetings}
            {selectedDate}
            {selectedMeetingId}
            onselectMeeting={(id) => (selectedMeetingId = id)}
            onclearDate={() => (selectedDate = null)}
          />
        </div>

        <div class="space-y-6 lg:col-span-8">
          {#if !meetingDetail}
            <div class="rounded-xl border border-dashed border-white/10 bg-zinc-900/30 p-12 text-center text-zinc-500">
              <p class="text-sm font-medium text-zinc-300">
                เลือกวันที่และการประชุมทางซ้ายเพื่อเริ่มจดบันทึก
              </p>
              <p class="mt-1 text-xs text-zinc-500">
                หากยังไม่มีการประชุมในวันที่ต้องการ สามารถเพิ่มได้ที่หน้า
                <a href="/president" class="font-medium text-zinc-200 hover:underline">จัดการประชุม</a>
              </p>
            </div>
          {:else}
            <div class="rounded-xl border border-white/[0.08] bg-zinc-900/50 p-5">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span class="inline-flex items-center gap-1 rounded-md border border-white/10 bg-zinc-800/80 px-2 py-0.5 text-[11px] font-medium text-zinc-300">
                    กำลังจดบันทึกการประชุม
                  </span>
                  <h2 class="mt-2 text-lg font-semibold tracking-tight text-zinc-100">
                    {meetingDetail.title}
                  </h2>
                  <div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-zinc-400">
                    <span class="inline-flex items-center gap-1.5">
                      <Calendar class="h-3.5 w-3.5 text-zinc-500" />
                      {formatThaiDateFull(meetingDetail.meeting_date)}
                    </span>
                    <span class="inline-flex items-center gap-1.5 tabular-nums">
                      <Clock class="h-3.5 w-3.5 text-zinc-500" />
                      {meetingDetail.start_time} น.
                    </span>
                    <span class="inline-flex items-center gap-1.5">
                      <MapPin class="h-3.5 w-3.5 text-zinc-500" />
                      {meetingDetail.location || "ไม่ระบุสถานที่"}
                    </span>
                    <span class="inline-flex items-center gap-1.5 tabular-nums">
                      <Users class="h-3.5 w-3.5 text-zinc-500" />
                      ผู้เข้าร่วม {attendedCount}/{roster.length} คน
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <MinutesRecorderCard
              meeting={meetingDetail}
              onsaveMinutes={handleSaveMinutes}
            />
          {/if}
        </div>
      </div>
    </div>
  {/if}
</PresidentGuard>
