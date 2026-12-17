<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/state";
  import { goto } from "$app/navigation";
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
    <div class="rounded-xl border border-white/[0.08] bg-zinc-900/50 p-5 sm:p-6">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 class="text-xl font-semibold tracking-tight text-zinc-100 sm:text-2xl">เช็คชื่อเข้าร่วมประชุม</h1>
          {#if currentUser}
            <p class="mt-1 text-xs text-zinc-400">
              สวัสดีคุณ <span class="font-medium text-zinc-200">{currentUser.name}</span> ({currentUser.email}){#if matchedMemberId} — ระบบเลือกชื่อของคุณให้อัตโนมัติแล้ว{/if}
            </p>
          {:else}
            <p class="mt-1 text-xs text-zinc-400">
              เลือกชื่อของตัวเอง กรอกรหัส OTP จากประธาน หรือกดดูบันทึกการประชุมย้อนหลังได้จากแถบด้านบน
            </p>
          {/if}
        </div>

        {#if meetings.length > 0}
          <div class="min-w-[250px]">
            <label for="member-meeting-select" class="mb-1.5 block text-[11px] font-medium text-zinc-400">
              เลือกรอบการประชุม
            </label>
            <select
              id="member-meeting-select"
              bind:value={selectedMeetingId}
              class="w-full rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-xs font-medium text-zinc-100 focus:border-zinc-500 focus:outline-none"
            >
              {#each meetings as m (m.id)}
                <option value={m.id} class="bg-zinc-950 text-zinc-100">
                  {m.is_checkin_open ? "● [เปิด] " : "○ "}
                  {formatThaiDateShort(m.meeting_date)} — {m.title}
                </option>
              {/each}
            </select>
          </div>
        {/if}
      </div>
    </div>

    {#if !selectedMeeting}
      <div class="rounded-xl border border-dashed border-white/10 bg-zinc-900/30 p-10 text-center text-xs text-zinc-500">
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
