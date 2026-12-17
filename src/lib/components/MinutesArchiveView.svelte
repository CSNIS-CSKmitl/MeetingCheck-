<script lang="ts">
  import { onMount } from "svelte";
  import {
    BookOpen,
    Calendar,
    CheckCircle2,
    CheckSquare,
    Clock,
    Edit3,
    FileText,
    MapPin,
    Printer,
    Save,
    Search,
    User,
    Users,
    X,
  } from "lucide-svelte";
  import SkeletonLoader from "./SkeletonLoader.svelte";
  import LazySection from "./LazySection.svelte";
  import WysiwygEditor from "./ui/WysiwygEditor.svelte";
  import {
    formatThaiDateFull,
    formatThaiDateShort,
    formatTimeFromIso,
  } from "$lib/date-thai";
  import { toast } from "$lib/stores/toast";
  import { logError } from "$lib/logger";
  import type { MeetingWithCounts, PortalRole, RosterItem } from "$types";

  interface Props {
    role: PortalRole;
  }

  let { role }: Props = $props();

  let meetings = $state<MeetingWithCounts[]>([]);
  let selectedId = $state<number | null>(null);
  let roster = $state<RosterItem[]>([]);
  let loading = $state(true);
  let detailLoading = $state(false);

  let searchQuery = $state("");
  let monthFilter = $state("all");
  let onlyRecorded = $state(false);

  let editing = $state(false);
  let draftAgenda = $state("");
  let draftSummary = $state("");
  let draftActionItems = $state("");
  let draftRecorder = $state("");
  let saving = $state(false);

  async function loadMeetings(keepId?: number | null) {
    try {
      const url = role === "member" ? "/api/meetings?public=1" : "/api/meetings";
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const list: MeetingWithCounts[] = data.meetings ?? [];
      meetings = list;

      if (keepId && list.some((m) => m.id === keepId)) {
        selectedId = keepId;
      } else if (list.length > 0) {
        const firstWithMinutes = list.find(
          (m) => Boolean(m.summary?.trim()) || Boolean(m.action_items?.trim())
        );
        selectedId = firstWithMinutes?.id ?? list[0].id;
      }
    } catch (err) {
      logError("MinutesArchiveView:loadMeetings", "Failed to load meetings", err);
      toast.error("ไม่สามารถโหลดรายการบันทึกการประชุมได้");
    } finally {
      loading = false;
    }
  }

  async function loadDetail(id: number) {
    detailLoading = true;
    try {
      const url =
        role === "member" ? `/api/meetings/${id}?public=1` : `/api/meetings/${id}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = await res.json();
      roster = d.roster ?? [];
      if (d.meeting) {
        draftAgenda = d.meeting.agenda ?? "";
        draftSummary = d.meeting.summary ?? "";
        draftActionItems = d.meeting.action_items ?? "";
        draftRecorder = d.meeting.recorder_name ?? "";
      }
      editing = false;
    } catch (err) {
      logError("MinutesArchiveView:loadDetail", `Failed to load meeting #${id}`, err);
      toast.error("ไม่สามารถโหลดรายละเอียดบันทึกการประชุมได้");
    } finally {
      detailLoading = false;
    }
  }

  onMount(() => {
    loadMeetings();
  });

  $effect(() => {
    if (selectedId) {
      loadDetail(selectedId);
    }
  });

  const availableMonths = $derived.by(() => {
    const set = new Set<string>();
    for (const m of meetings) {
      if (m.meeting_date?.length >= 7) {
        set.add(m.meeting_date.slice(0, 7));
      }
    }
    return Array.from(set).sort().reverse();
  });

  const filteredMeetings = $derived.by(() => {
    const q = searchQuery.trim().toLowerCase();
    return meetings.filter((m) => {
      if (monthFilter !== "all" && !m.meeting_date.startsWith(monthFilter)) return false;
      const hasMinutes = Boolean(m.summary?.trim()) || Boolean(m.action_items?.trim());
      if (onlyRecorded && !hasMinutes) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.agenda.toLowerCase().includes(q) ||
        m.summary.toLowerCase().includes(q) ||
        (m.action_items ?? "").toLowerCase().includes(q) ||
        m.location.toLowerCase().includes(q) ||
        m.meeting_date.includes(q)
      );
    });
  });

  const selectedMeeting = $derived(
    meetings.find((m) => m.id === selectedId) ?? null
  );

  const attendedMembers = $derived(
    roster.filter((r) => r.status === "present" || r.status === "late")
  );
  const leaveMembers = $derived(roster.filter((r) => r.status === "leave"));

  async function handleSaveMinutes(e: SubmitEvent) {
    e.preventDefault();
    if (!selectedMeeting) return;
    saving = true;
    try {
      const res = await fetch(`/api/meetings/${selectedMeeting.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agenda: draftAgenda,
          summary: draftSummary,
          action_items: draftActionItems,
          recorder_name: draftRecorder,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await loadMeetings(selectedMeeting.id);
      editing = false;
      toast.success("บันทึกรายงานการประชุมเรียบร้อยแล้ว");
    } catch (err) {
      logError("MinutesArchiveView:handleSaveMinutes", "Failed to save minutes", err);
      toast.error("ไม่สามารถบันทึกรายงานการประชุมได้");
    } finally {
      saving = false;
    }
  }
</script>

{#if loading}
  <SkeletonLoader variant="dashboard" />
{:else}
  <div class="space-y-6">
    <div class="flex flex-col gap-4 print:hidden sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 class="text-xl font-semibold tracking-tight text-zinc-100 sm:text-2xl">บันทึกการประชุมย้อนหลัง</h1>
        <p class="mt-0.5 text-xs text-zinc-400">
          {role === "president"
            ? "ค้นหา เปิดอ่าน แก้ไขบันทึกมติที่ประชุมย้อนหลัง และสั่งพิมพ์รายงานการประชุม"
            : "เลือกวันที่หรือค้นหาหัวข้อประชุม เพื่ออ่านสรุปเนื้อหา มติที่ประชุม และงานที่ได้รับมอบหมาย"}
        </p>
      </div>

      {#if selectedMeeting}
        <button
          type="button"
          onclick={() => window.print()}
          class="inline-flex items-center gap-1.5 self-start rounded-lg border border-white/10 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800 sm:self-auto"
        >
          <Printer class="h-3.5 w-3.5 text-zinc-400" />
          พิมพ์ / PDF
        </button>
      {/if}
    </div>

    <div class="grid gap-3 rounded-xl border border-white/[0.08] bg-zinc-900/50 p-3.5 print:hidden sm:grid-cols-12">
      <div class="relative sm:col-span-6">
        <Search class="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
        <input
          type="text"
          bind:value={searchQuery}
          placeholder="ค้นหาคำในบันทึกประชุม หัวข้อ งานที่มอบหมาย..."
          class="w-full rounded-lg border border-white/10 bg-zinc-950 py-2 pl-9 pr-3 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
        />
      </div>

      <div class="sm:col-span-3">
        <select
          bind:value={monthFilter}
          class="w-full rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 focus:border-zinc-500 focus:outline-none"
        >
          <option value="all">ทุกเดือน ({meetings.length} ครั้ง)</option>
          {#each availableMonths as ym}
            {@const [y, m] = ym.split("-").map(Number)}
            <option value={ym}>เดือน {m}/{y + 543}</option>
          {/each}
        </select>
      </div>

      <label class="flex cursor-pointer items-center gap-2 rounded-lg border border-white/[0.06] bg-zinc-950/60 px-3 py-2 text-xs font-medium text-zinc-300 sm:col-span-3">
        <input
          type="checkbox"
          bind:checked={onlyRecorded}
          class="h-3.5 w-3.5 rounded border-zinc-700 bg-zinc-900 accent-zinc-100"
        />
        เฉพาะที่มีบันทึกสรุปแล้ว
      </label>
    </div>

    <div class="grid gap-6 lg:grid-cols-12">
      <div class="space-y-3 print:hidden lg:col-span-4">
        <h2 class="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          รายการประชุม ({filteredMeetings.length})
        </h2>

        {#if filteredMeetings.length === 0}
          <div class="rounded-xl border border-dashed border-white/10 bg-zinc-900/30 p-8 text-center text-xs text-zinc-500">
            ไม่พบบันทึกการประชุมที่ตรงกับคำค้นหา
          </div>
        {:else}
          <div class="max-h-[640px] space-y-2 overflow-y-auto pr-1">
            {#each filteredMeetings as m (m.id)}
              {@const isSelected = m.id === selectedId}
              {@const hasMinutes = Boolean(m.summary?.trim()) || Boolean(m.action_items?.trim())}
              <button
                type="button"
                onclick={() => (selectedId = m.id)}
                class="w-full rounded-xl border p-3.5 text-left transition-colors {isSelected
                  ? 'border-white/25 bg-zinc-800/80'
                  : 'border-white/[0.06] bg-zinc-900/40 hover:border-white/15 hover:bg-zinc-800/40'}"
              >
                <div class="flex items-center justify-between gap-2">
                  <span class="text-[11px] font-medium tabular-nums text-zinc-400">
                    {formatThaiDateShort(m.meeting_date)}
                  </span>
                  {#if hasMinutes}
                    <span class="inline-flex items-center gap-1 rounded-md border border-emerald-500/20 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-400">
                      <CheckCircle2 class="h-3 w-3" />
                      มีบันทึก
                    </span>
                  {:else}
                    <span class="text-[10px] text-zinc-500">รอจดสรุป</span>
                  {/if}
                </div>
                <h3 class="mt-1.5 text-sm font-medium text-zinc-100">{m.title}</h3>
                <div class="mt-2 flex items-center justify-between text-[11px] tabular-nums text-zinc-500">
                  <span>{m.start_time} - {m.end_time} น.</span>
                  <span>{m.present_count + m.late_count}/{m.total_members} คน</span>
                </div>
              </button>
            {/each}
          </div>
        {/if}
      </div>

      <div class="lg:col-span-8 print:col-span-12">
        {#if detailLoading}
          <SkeletonLoader variant="document" />
        {:else if !selectedMeeting}
          <div class="rounded-xl border border-dashed border-white/10 bg-zinc-900/30 p-12 text-center text-xs text-zinc-500">
            เลือกรายการประชุมทางด้านซ้ายเพื่อเปิดอ่านบันทึกการประชุม
          </div>
        {:else}
          <div class="rounded-xl border border-white/[0.08] bg-zinc-900/50 p-6 print:border-0 print:bg-white print:p-0 print:text-black sm:p-7">
            <div class="flex flex-col gap-4 border-b border-white/[0.08] pb-5 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div class="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                  <BookOpen class="h-3.5 w-3.5" />
                  รายงานบันทึกการประชุม
                </div>
                <h2 class="mt-1.5 text-xl font-semibold tracking-tight text-zinc-100">
                  {selectedMeeting.title}
                </h2>
                <div class="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-zinc-400">
                  <span class="inline-flex items-center gap-1.5">
                    <Calendar class="h-3.5 w-3.5 text-zinc-500" />
                    {formatThaiDateFull(selectedMeeting.meeting_date)}
                  </span>
                  <span class="inline-flex items-center gap-1.5 tabular-nums">
                    <Clock class="h-3.5 w-3.5 text-zinc-500" />
                    {selectedMeeting.start_time} - {selectedMeeting.end_time} น.
                  </span>
                  {#if selectedMeeting.location}
                    <span class="inline-flex items-center gap-1.5">
                      <MapPin class="h-3.5 w-3.5 text-zinc-500" />
                      {selectedMeeting.location}
                    </span>
                  {/if}
                </div>
              </div>

              {#if role === "president" && !editing}
                <button
                  type="button"
                  onclick={() => (editing = true)}
                  class="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-zinc-100 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-white print:hidden"
                >
                  <Edit3 class="h-3.5 w-3.5" />
                  แก้ไขบันทึก
                </button>
              {/if}
            </div>

            {#if role === "president" && editing}
              <form onsubmit={handleSaveMinutes} class="mt-6 space-y-5">
                <div>
                  <label for="m-agenda" class="mb-1.5 block text-xs font-medium text-zinc-400">
                    1. วาระการประชุม (Agenda)
                  </label>
                  <textarea
                    id="m-agenda"
                    rows={4}
                    bind:value={draftAgenda}
                    class="w-full rounded-xl border border-white/10 bg-zinc-950/80 p-3 text-sm text-zinc-100 focus:border-zinc-500 focus:outline-none"
                  ></textarea>
                </div>

                <div>
                  <span class="mb-1.5 block text-xs font-medium text-zinc-400">
                    2. บันทึกรายละเอียด / สรุปมติที่ประชุม
                  </span>
                  <WysiwygEditor
                    value={draftSummary}
                    onchange={(html) => (draftSummary = html)}
                  />
                </div>

                <div>
                  <span class="mb-1.5 block text-xs font-medium text-zinc-400">
                    3. งานที่มอบหมาย / สิ่งที่ต้องทำต่อ (Action Items)
                  </span>
                  <WysiwygEditor
                    value={draftActionItems}
                    minHeight="min-h-[160px]"
                    onchange={(html) => (draftActionItems = html)}
                  />
                </div>

                <div>
                  <label for="m-recorder" class="mb-1.5 block text-xs font-medium text-zinc-400">
                    ผู้จดบันทึกการประชุม
                  </label>
                  <input
                    id="m-recorder"
                    type="text"
                    bind:value={draftRecorder}
                    class="w-full max-w-sm rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-zinc-500 focus:outline-none"
                  />
                </div>

                <div class="flex justify-end gap-2 border-t border-white/[0.08] pt-4">
                  <button
                    type="button"
                    onclick={() => (editing = false)}
                    class="inline-flex items-center gap-1 rounded-lg px-3.5 py-2 text-xs font-medium text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
                  >
                    <X class="h-3.5 w-3.5" />
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    class="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-white disabled:opacity-50"
                  >
                    <Save class="h-3.5 w-3.5" />
                    {saving ? "กำลังบันทึก..." : "บันทึกรายงาน"}
                  </button>
                </div>
              </form>
            {:else}
              <div class="mt-6 space-y-6">
                <section>
                  <h3 class="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    <FileText class="h-3.5 w-3.5 text-zinc-500" />
                    1. วาระการประชุม
                  </h3>
                  <div class="mt-2 whitespace-pre-line rounded-lg border border-white/[0.06] bg-zinc-950/50 p-4 text-sm leading-relaxed text-zinc-300">
                    {selectedMeeting.agenda || "ไม่ได้ระบุวาระการประชุม"}
                  </div>
                </section>

                <section>
                  <h3 class="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    <BookOpen class="h-3.5 w-3.5 text-zinc-500" />
                    2. บันทึกผลการประชุม / มติที่ประชุม
                  </h3>
                  {#if selectedMeeting.summary}
                    <div class="prose prose-sm prose-invert mt-2 max-w-none rounded-lg border border-white/[0.06] bg-zinc-950/50 p-4 text-sm leading-relaxed text-zinc-200 [&_h1]:text-base [&_h1]:font-semibold [&_h2]:text-sm [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5">
                      {@html selectedMeeting.summary}
                    </div>
                  {:else}
                    <div class="mt-2 rounded-lg border border-dashed border-white/10 p-6 text-center text-xs text-zinc-500">
                      ยังไม่มีการจดบันทึกสรุปผลการประชุมในรอบนี้
                    </div>
                  {/if}
                </section>

                <section>
                  <h3 class="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    <CheckSquare class="h-3.5 w-3.5 text-emerald-400/80" />
                    3. งานที่มอบหมาย / สิ่งที่ต้องดำเนินการต่อ
                  </h3>
                  {#if selectedMeeting.action_items}
                    <div class="prose prose-sm prose-invert mt-2 max-w-none rounded-lg border border-white/[0.06] bg-zinc-950/50 p-4 text-sm leading-relaxed text-zinc-200 [&_h1]:text-base [&_h1]:font-semibold [&_h2]:text-sm [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5">
                      {@html selectedMeeting.action_items}
                    </div>
                  {:else}
                    <div class="mt-2 rounded-lg border border-dashed border-white/10 p-4 text-center text-xs text-zinc-500">
                      ไม่มีรายการงานที่มอบหมายเพิ่มเติม
                    </div>
                  {/if}
                </section>

                <LazySection skeletonVariant="list" rows={2}>
                  <section class="border-t border-white/[0.06] pt-5">
                    <h3 class="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                      <Users class="h-3.5 w-3.5 text-zinc-500" />
                      4. ผู้เข้าร่วมประชุม ({attendedMembers.length}/{roster.length} คน)
                    </h3>

                    <div class="mt-3 flex flex-wrap gap-1.5">
                      {#if attendedMembers.length === 0}
                        <span class="text-xs text-zinc-500">ยังไม่มีข้อมูลผู้เช็คชื่อเข้าร่วม</span>
                      {:else}
                        {#each attendedMembers as r (r.member_id)}
                          <span class="inline-flex items-center gap-1 rounded-md border border-white/[0.06] bg-zinc-950/70 px-2.5 py-1 text-xs text-zinc-300">
                            <span class="font-medium text-zinc-100">น้อง{r.nickname}</span>
                            <span class="text-zinc-500">({r.department})</span>
                            {#if r.status === "late"}
                              <span class="text-[10px] font-medium text-amber-400">· สาย</span>
                            {/if}
                          </span>
                        {/each}
                      {/if}
                    </div>

                    {#if leaveMembers.length > 0}
                      <p class="mt-2.5 text-xs text-zinc-500">
                        <span class="font-medium text-zinc-300">แจ้งลา ({leaveMembers.length} คน): </span>
                        {leaveMembers.map((r) => `น้อง${r.nickname}${r.note ? ` (${r.note})` : ""}`).join(", ")}
                      </p>
                    {/if}
                  </section>
                </LazySection>

                {#if selectedMeeting.recorder_name || selectedMeeting.minutes_updated_at}
                  <div class="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-4 text-xs text-zinc-500">
                    <span class="inline-flex items-center gap-1.5">
                      <User class="h-3.5 w-3.5" />
                      ผู้จดบันทึก: <span class="font-medium text-zinc-300">{selectedMeeting.recorder_name || "ไม่ได้ระบุ"}</span>
                    </span>
                    {#if selectedMeeting.minutes_updated_at}
                      <span class="tabular-nums">
                        อัปเดตล่าสุด: {formatThaiDateShort(selectedMeeting.minutes_updated_at.slice(0, 10))}
                        เวลา {formatTimeFromIso(selectedMeeting.minutes_updated_at)}
                      </span>
                    {/if}
                  </div>
                {/if}
              </div>
            {/if}
          </div>
        {/if}
      </div>
    </div>
  </div>
{/if}
