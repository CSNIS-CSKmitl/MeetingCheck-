<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/state";
  import { goto } from "$app/navigation";
  import { Sparkles } from "lucide-svelte";
  import SkeletonLoader from "$lib/components/SkeletonLoader.svelte";
  import LazySection from "$lib/components/LazySection.svelte";
  import CheckinFormCard from "$lib/components/member/CheckinFormCard.svelte";
  import MeetingDetailCard from "$lib/components/member/MeetingDetailCard.svelte";
  import LiveCheckedInCard from "$lib/components/member/LiveCheckedInCard.svelte";
  import { formatThaiDateShort, getTodayBangkok } from "$lib/date-thai";
  import { toast } from "$lib/stores/toast";
  import { logError } from "$lib/logger";
  import type { CheckinMode, MeetingWithCounts, MemberStat, RosterItem } from "$types";

  let meetings = $state<MeetingWithCounts[]>([]);
  let members = $state<MemberStat[]>([]);
  let selectedMeetingId = $state<number | null>(null);
  let roster = $state<RosterItem[]>([]);
  let loading = $state(true);

  async function loadInitialData() {
    loading = true;
    try {
      const [mRes, memRes] = await Promise.all([
        fetch("/api/meetings?public=1"),
        fetch("/api/members"),
      ]);
      if (!mRes.ok || !memRes.ok) {
        throw new Error(`HTTP error: meetings=${mRes.status}, members=${memRes.status}`);
      }
      const mData = await mRes.json();
      const memData = await memRes.json();

      const loadedMeetings: MeetingWithCounts[] = mData.meetings ?? [];
      meetings = loadedMeetings;
      members = memData.members ?? [];

      const meetingParam = page.params.id ?? page.url.searchParams.get("meeting");
      const paramId = meetingParam ? Number(meetingParam) : null;
      if (paramId && loadedMeetings.some((m) => m.id === paramId)) {
        selectedMeetingId = paramId;
      } else {
        const today = getTodayBangkok();
        const openToday = loadedMeetings.find(
          (m) => m.is_checkin_open === 1 && m.meeting_date === today
        );
        const anyOpen = loadedMeetings.find((m) => m.is_checkin_open === 1);
        selectedMeetingId = openToday?.id ?? anyOpen?.id ?? loadedMeetings[0]?.id ?? null;
      }
    } catch (err) {
      logError("MemberPage:loadInitialData", "Failed to load initial data", err);
      toast.error("ไม่สามารถโหลดข้อมูลการประชุมได้");
    } finally {
      loading = false;
    }
  }

  async function loadMeetingRoster(mId: number) {
    try {
      const res = await fetch(`/api/meetings/${mId}?public=1`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      roster = data.roster ?? [];
    } catch (err) {
      logError("MemberPage:loadMeetingRoster", `Failed to load roster for meeting #${mId}`, err);
    }
  }

  onMount(() => {
    loadInitialData();
  });

  $effect(() => {
    if (selectedMeetingId) {
      loadMeetingRoster(selectedMeetingId);
      const targetPath = `/member/${selectedMeetingId}`;
      if (page.url.pathname !== targetPath) {
        goto(targetPath, { replaceState: true, noScroll: true, keepFocus: true });
      }
    }
  });

  const currentUser = $derived(page.data?.user ?? null);

  const matchedMemberId = $derived.by(() => {
    if (!currentUser) return null;
    const uEmail = String(currentUser.email ?? "").toLowerCase();
    const uName = String(currentUser.name ?? "").toLowerCase();
    const uUsername = String(currentUser.username ?? "").toLowerCase();
    const found = members.find(
      (m) =>
        (uEmail && m.email?.toLowerCase() === uEmail) ||
        (uUsername && m.member_code.toLowerCase() === uUsername) ||
        (uName && (m.full_name.toLowerCase().includes(uName) || m.nickname.toLowerCase() === uName))
    );
    return found?.id ?? null;
  });

  const selectedMeeting = $derived(
    meetings.find((m) => m.id === selectedMeetingId) ?? null
  );

  async function handleCheckinSubmit(payload: {
    member_id: number;
    pin_code: string;
    mode: CheckinMode;
    note: string;
  }) {
    if (!selectedMeeting) return { ok: false, error: "กรุณาเลือกรอบการประชุม" };
    try {
      const res = await fetch("/api/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          meeting_id: selectedMeeting.id,
          ...payload,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        const errText = data.error ?? "เช็คชื่อไม่สำเร็จ";
        toast.error(errText);
        return { ok: false, error: errText };
      }

      toast.success(data.message);
      await Promise.all([
        loadMeetingRoster(selectedMeeting.id),
        fetch("/api/meetings?public=1")
          .then((r) => r.json())
          .then((d) => {
            meetings = d.meetings ?? [];
          }),
      ]);
      return { ok: true, message: data.message, time_display: data.time_display };
    } catch (err) {
      logError("MemberPage:handleCheckinSubmit", "Check-in submission failed", err);
      const errText = "เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์";
      toast.error(errText);
      return { ok: false, error: errText };
    }
  }
</script>

{#if loading}
  <SkeletonLoader variant="dashboard" />
{:else}
  <div class="space-y-6">
    <div class="rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 p-6 text-white shadow-md sm:p-8">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div class="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-emerald-50">
            <Sparkles class="h-3.5 w-3.5" />
            หน้าต่างสำหรับสมาชิก (Member Portal)
          </div>
          <h1 class="text-2xl font-bold sm:text-3xl">เช็คชื่อเข้าร่วมประชุม</h1>
          {#if currentUser}
            <p class="mt-1 text-sm font-medium text-emerald-100">
              สวัสดีคุณ <strong>{currentUser.name}</strong> ({currentUser.email}) — ระบบเลือกชื่อของคุณให้อัตโนมัติแล้ว
            </p>
          {:else}
            <p class="mt-1 text-sm text-emerald-50/90">
              เลือกชื่อของตัวเอง กรอกรหัส PIN จากประธาน หรือกดดูบันทึกการประชุมย้อนหลังได้จากแถบด้านบน
            </p>
          {/if}
        </div>

        {#if meetings.length > 0}
          <div class="min-w-[250px]">
            <label for="member-meeting-select" class="mb-1 block text-xs font-medium text-emerald-100">
              เลือกรอบการประชุม
            </label>
            <select
              id="member-meeting-select"
              bind:value={selectedMeetingId}
              class="w-full rounded-xl border border-white/25 bg-white/15 px-3.5 py-2.5 text-sm font-medium text-white backdrop-blur focus:border-white focus:outline-none"
            >
              {#each meetings as m (m.id)}
                <option value={m.id} class="text-slate-900">
                  {m.is_checkin_open ? "🟢 [เปิดเช็คชื่อ] " : "⚪ "}
                  {formatThaiDateShort(m.meeting_date)} — {m.title}
                </option>
              {/each}
            </select>
          </div>
        {/if}
      </div>
    </div>

    {#if !selectedMeeting}
      <div class="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">
        ยังไม่มีรายการประชุมในระบบ
      </div>
    {:else}
      <div class="grid gap-6 lg:grid-cols-12">
        <div class="lg:col-span-7">
          <CheckinFormCard
            meeting={selectedMeeting}
            {members}
            {roster}
            initialMemberId={matchedMemberId}
            onsubmitCheckin={handleCheckinSubmit}
          />
        </div>

        <div class="space-y-5 lg:col-span-5">
          <MeetingDetailCard meeting={selectedMeeting} />

          <LazySection skeletonVariant="list" rows={2}>
            <LiveCheckedInCard {roster} totalMembers={members.length} />
          </LazySection>
        </div>
      </div>
    {/if}
  </div>
{/if}
