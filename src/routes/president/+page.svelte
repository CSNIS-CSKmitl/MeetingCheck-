<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/state";
  import { goto } from "$app/navigation";
  import { BookOpen, Plus } from "lucide-svelte";
  import PresidentGuard from "$lib/components/PresidentGuard.svelte";
  import SkeletonLoader from "$lib/components/SkeletonLoader.svelte";
  import LazySection from "$lib/components/LazySection.svelte";
  import MeetingCalendar from "$lib/components/president/MeetingCalendar.svelte";
  import MeetingListSidebar from "$lib/components/president/MeetingListSidebar.svelte";
  import MeetingControlCard from "$lib/components/president/MeetingControlCard.svelte";
  import MinutesRecorderCard from "$lib/components/president/MinutesRecorderCard.svelte";
  import AttendanceRosterCard from "$lib/components/president/AttendanceRosterCard.svelte";
  import MeetingFormModal from "$lib/components/president/MeetingFormModal.svelte";
  import { getTodayBangkok } from "$lib/date-thai";
  import { toast } from "$lib/stores/toast";
  import { logError } from "$lib/logger";
  import type {
    AttendanceStatus,
    CreateMeetingPayload,
    MeetingWithCounts,
    RosterItem,
  } from "$types";

  const today = getTodayBangkok();

  let meetings = $state<MeetingWithCounts[]>([]);
  let selectedDate = $state<string | null>(null);
  let selectedMeetingId = $state<number | null>(null);
  let meetingDetail = $state<MeetingWithCounts | null>(null);
  let roster = $state<RosterItem[]>([]);
  let loading = $state(true);

  let copiedLink = $state(false);
  let modalOpen = $state(false);
  let editingMeeting = $state<MeetingWithCounts | null>(null);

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
      logError("PresidentPage:loadMeetings", "Failed to load meetings", err);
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
      logError("PresidentPage:loadMeetingDetail", `Failed to load meeting #${id}`, err);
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
      const targetPath = `/president/${selectedMeetingId}`;
      if (page.url.pathname !== targetPath) {
        goto(targetPath, { replaceState: true, noScroll: true, keepFocus: true });
      }
    } else {
      meetingDetail = null;
      roster = [];
    }
  });

  const visibleMeetings = $derived(
    selectedDate ? meetings.filter((m) => m.meeting_date === selectedDate) : meetings
  );

  async function handleSaveMeeting(payload: CreateMeetingPayload): Promise<boolean> {
    try {
      if (editingMeeting) {
        const res = await fetch(`/api/meetings/${editingMeeting.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        toast.success("อัปเดตการประชุมเรียบร้อยแล้ว");
        await loadMeetings(editingMeeting.id);
        await loadMeetingDetail(editingMeeting.id);
      } else {
        const res = await fetch("/api/meetings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        selectedDate = null;
        toast.success("สร้างนัดประชุมใหม่เรียบร้อยแล้ว");
        await loadMeetings(data.id);
      }
      return true;
    } catch (err) {
      logError("PresidentPage:handleSaveMeeting", "Failed to save meeting", err);
      toast.error("ไม่สามารถบันทึกการประชุมได้");
      return false;
    }
  }

  async function handleToggleCheckinOpen() {
    if (!meetingDetail) return;
    const nextOpen = meetingDetail.is_checkin_open !== 1;
    try {
      const res = await fetch(`/api/meetings/${meetingDetail.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_checkin_open: nextOpen }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      toast.info(nextOpen ? "เปิดรับเช็คชื่อสมาชิกแล้ว" : "ปิดรับเช็คชื่อแล้ว");
      await Promise.all([
        loadMeetings(meetingDetail.id),
        loadMeetingDetail(meetingDetail.id),
      ]);
    } catch (err) {
      logError("PresidentPage:handleToggleCheckinOpen", "Failed to toggle check-in", err);
      toast.error("ไม่สามารถเปลี่ยนสถานะเช็คชื่อได้");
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
      logError("PresidentPage:handleSaveMinutes", "Failed to save minutes", err);
      toast.error("ไม่สามารถบันทึกการประชุมได้");
      return false;
    }
  }

  async function handleDeleteMeeting() {
    if (!meetingDetail) return;
    if (!window.confirm(`ต้องการลบการประชุม "${meetingDetail.title}" ใช่หรือไม่?`)) return;
    try {
      const res = await fetch(`/api/meetings/${meetingDetail.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      toast.success("ลบการประชุมเรียบร้อยแล้ว");
      await loadMeetings(null);
    } catch (err) {
      logError("PresidentPage:handleDeleteMeeting", "Failed to delete meeting", err);
      toast.error("ไม่สามารถลบการประชุมได้");
    }
  }

  async function handleManualStatus(memberId: number, status: AttendanceStatus | "clear") {
    if (!meetingDetail) return;
    try {
      const res = await fetch("/api/attendances", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          meeting_id: meetingDetail.id,
          member_id: memberId,
          status,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      toast.success("อัปเดตสถานะเช็คชื่อแล้ว");
      await Promise.all([
        loadMeetings(meetingDetail.id),
        loadMeetingDetail(meetingDetail.id),
      ]);
    } catch (err) {
      logError("PresidentPage:handleManualStatus", "Failed to update attendance status", err);
      toast.error("ไม่สามารถปรับสถานะเช็คชื่อได้");
    }
  }

  function handleCopyMemberLink() {
    if (!meetingDetail) return;
    const url = `${window.location.origin}/member/${meetingDetail.id}`;
    navigator.clipboard.writeText(url);
    copiedLink = true;
    toast.success("คัดลอกลิงก์หน้าสมาชิกเรียบร้อยแล้ว");
    setTimeout(() => (copiedLink = false), 2000);
  }
</script>

<PresidentGuard>
  {#if loading}
    <SkeletonLoader variant="dashboard" />
  {:else}
    <div class="space-y-6">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 class="text-2xl font-bold text-slate-900">
            จัดการนัดประชุม & จดบันทึกการประชุม
          </h1>
          <p class="text-sm text-slate-500">
            เปิดรหัส PIN ให้สมาชิกเช็คชื่อ จดบันทึกมติที่ประชุมในแต่ละวัน และดูรายชื่อผู้เข้าร่วม
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <a
            href="/president/minutes"
            class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
          >
            <BookOpen class="h-4 w-4 text-indigo-600" />
            ดูคลังบันทึกย้อนหลัง
          </a>
          <button
            type="button"
            onclick={() => {
              editingMeeting = null;
              modalOpen = true;
            }}
            class="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Plus class="h-4 w-4" />
            สร้างนัดประชุมใหม่
          </button>
        </div>
      </div>

      <div class="grid gap-6 lg:grid-cols-12">
        <div class="space-y-5 lg:col-span-4">
          <MeetingCalendar
            {meetings}
            {selectedDate}
            {today}
            onselectDate={(d) => (selectedDate = d)}
          />
          <MeetingListSidebar
            meetings={visibleMeetings}
            {selectedDate}
            {selectedMeetingId}
            onselectMeeting={(id) => (selectedMeetingId = id)}
            onclearDate={() => (selectedDate = null)}
            oncreateNew={() => {
              editingMeeting = null;
              modalOpen = true;
            }}
          />
        </div>

        <div class="space-y-6 lg:col-span-8">
          {#if !meetingDetail}
            <div class="rounded-2xl border border-slate-200 bg-white p-12 text-center text-slate-500">
              เลือกการประชุมทางซ้าย หรือกด &ldquo;สร้างนัดประชุมใหม่&rdquo; เพื่อเริ่มต้น
            </div>
          {:else}
            <MeetingControlCard
              meeting={meetingDetail}
              {copiedLink}
              onedit={() => {
                editingMeeting = meetingDetail;
                modalOpen = true;
              }}
              ondelete={handleDeleteMeeting}
              ontoggleCheckin={handleToggleCheckinOpen}
              oncopyLink={handleCopyMemberLink}
              onrefresh={() => loadMeetingDetail(meetingDetail!.id)}
            />

            <MinutesRecorderCard
              meeting={meetingDetail}
              onsaveMinutes={handleSaveMinutes}
            />

            <LazySection skeletonVariant="table" rows={5}>
              <AttendanceRosterCard
                meetingId={meetingDetail.id}
                {roster}
                onrefresh={() => loadMeetingDetail(meetingDetail!.id)}
                onmanualStatus={handleManualStatus}
              />
            </LazySection>
          {/if}
        </div>
      </div>

      <MeetingFormModal
        open={modalOpen}
        {editingMeeting}
        defaultDate={selectedDate ?? today}
        onclose={() => (modalOpen = false)}
        onsave={handleSaveMeeting}
      />
    </div>
  {/if}
</PresidentGuard>
