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
        <h1 class="text-2xl font-bold text-slate-900">บันทึกการประชุมย้อนหลัง</h1>
        <p class="text-sm text-slate-500">
          {role === "president"
            ? "ค้นหา เปิดอ่าน แก้ไขบันทึกมติที่ประชุมย้อนหลัง และสั่งพิมพ์รายงานการประชุมได้ทันที"
            : "เลือกวันที่หรือค้นหาหัวข้อประชุม เพื่ออ่านสรุปเนื้อหา มติที่ประชุม และงานที่ได้รับมอบหมาย"}
        </p>
      </div>

      {#if selectedMeeting}
        <button
          type="button"
          onclick={() => window.print()}
          class="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 sm:self-auto"
        >
          <Printer class="h-4 w-4 text-indigo-600" />
          พิมพ์ / บันทึก PDF
        </button>
      {/if}
    </div>

    <div class="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm print:hidden sm:grid-cols-12">
      <div class="relative sm:col-span-6">
        <Search class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          bind:value={searchQuery}
          placeholder="ค้นหาคำในบันทึกประชุม หัวข้อ งานที่มอบหมาย หรือสถานที่..."
          class="w-full rounded-xl border border-slate-200 py-2 pl-10 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
        />
      </div>

      <div class="sm:col-span-3">
        <select
          bind:value={monthFilter}
          class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        >
          <option value="all">ทุกเดือน ({meetings.length} ครั้ง)</option>
          {#each availableMonths as ym}
            {@const [y, m] = ym.split("-").map(Number)}
            <option value={ym}>เดือน {m}/{y + 543}</option>
          {/each}
        </select>
      </div>

      <label class="flex cursor-pointer items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 sm:col-span-3">
        <input
          type="checkbox"
          bind:checked={onlyRecorded}
          class="h-4 w-4 rounded border-slate-300 text-indigo-600"
        />
        เฉพาะที่มีบันทึกสรุปแล้ว
      </label>
    </div>

    <div class="grid gap-6 lg:grid-cols-12">
      <div class="space-y-3 print:hidden lg:col-span-4">
        <h2 class="text-xs font-bold uppercase tracking-wider text-slate-500">
          รายการประชุม ({filteredMeetings.length} รายการ)
        </h2>

        {#if filteredMeetings.length === 0}
          <div class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
            ไม่พบบันทึกการประชุมที่ตรงกับคำค้นหา
          </div>
        {:else}
          <div class="max-h-[640px] space-y-2.5 overflow-y-auto pr-1">
            {#each filteredMeetings as m (m.id)}
              {@const isSelected = m.id === selectedId}
              {@const hasMinutes = Boolean(m.summary?.trim()) || Boolean(m.action_items?.trim())}
              <button
                type="button"
                onclick={() => (selectedId = m.id)}
                class="w-full rounded-2xl border p-4 text-left transition-all {isSelected
                  ? role === 'member'
                    ? 'border-emerald-600 bg-emerald-50/50 shadow-sm ring-1 ring-emerald-600'
                    : 'border-indigo-600 bg-indigo-50/50 shadow-sm ring-1 ring-indigo-600'
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'}"
              >
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs font-bold text-slate-600">
                    {formatThaiDateShort(m.meeting_date)}
                  </span>
                  {#if hasMinutes}
                    <span class="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      <CheckCircle2 class="h-3 w-3" />
                      มีบันทึกประชุม
                    </span>
                  {:else}
                    <span class="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                      รอจดสรุป
                    </span>
                  {/if}
                </div>
                <h3 class="mt-1.5 font-bold text-slate-900">{m.title}</h3>
                <p class="mt-1.5 line-clamp-2 text-xs {m.summary ? 'text-slate-600' : 'text-slate-400'}">
                  {m.summary || "ยังไม่มีสรุปผลการประชุม"}
                </p>
                <div class="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
                  <span>เวลา {m.start_time} - {m.end_time} น.</span>
                  <span>เข้าร่วม {m.present_count + m.late_count}/{m.total_members} คน</span>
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
          <div class="rounded-2xl border border-slate-200 bg-white p-12 text-center text-slate-500">
            เลือกรายการประชุมทางด้านซ้ายเพื่อเปิดอ่านบันทึกการประชุม
          </div>
        {:else}
          <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm print:border-0 print:p-0 print:shadow-none sm:p-8">
            <div class="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div class="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                  <BookOpen class="h-3.5 w-3.5 text-indigo-600" />
                  รายงานบันทึกการประชุม
                </div>
                <h2 class="mt-2.5 text-xl font-bold text-slate-900 sm:text-2xl">
                  {selectedMeeting.title}
                </h2>
                <div class="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-600 sm:text-sm">
                  <span class="inline-flex items-center gap-1.5">
                    <Calendar class="h-4 w-4 text-indigo-600" />
                    {formatThaiDateFull(selectedMeeting.meeting_date)}
                  </span>
                  <span class="inline-flex items-center gap-1.5">
                    <Clock class="h-4 w-4 text-indigo-600" />
                    {selectedMeeting.start_time} - {selectedMeeting.end_time} น.
                  </span>
                  {#if selectedMeeting.location}
                    <span class="inline-flex items-center gap-1.5">
                      <MapPin class="h-4 w-4 text-indigo-600" />
                      {selectedMeeting.location}
                    </span>
                  {/if}
                </div>
              </div>

              {#if role === "president" && !editing}
                <button
                  type="button"
                  onclick={() => (editing = true)}
                  class="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-700 print:hidden"
                >
                  <Edit3 class="h-3.5 w-3.5" />
                  แก้ไข / จดบันทึกประชุม
                </button>
              {/if}
            </div>

            {#if role === "president" && editing}
              <form onsubmit={handleSaveMinutes} class="mt-6 space-y-5">
                <div>
                  <label for="m-agenda" class="mb-1.5 block text-sm font-bold text-slate-800">
                    1. วาระการประชุม (Agenda)
                  </label>
                  <textarea
                    id="m-agenda"
                    rows={4}
                    bind:value={draftAgenda}
                    class="w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-indigo-500 focus:outline-none"
                  ></textarea>
                </div>

                <div>
                  <span class="mb-1.5 block text-sm font-bold text-slate-800">
                    2. บันทึกรายละเอียด / สรุปมติที่ประชุม
                  </span>
                  <WysiwygEditor
                    value={draftSummary}
                    onchange={(html) => (draftSummary = html)}
                  />
                </div>

                <div>
                  <span class="mb-1.5 block text-sm font-bold text-slate-800">
                    3. งานที่มอบหมาย / สิ่งที่ต้องทำต่อ (Action Items)
                  </span>
                  <WysiwygEditor
                    value={draftActionItems}
                    minHeight="min-h-[160px]"
                    onchange={(html) => (draftActionItems = html)}
                  />
                </div>

                <div>
                  <label for="m-recorder" class="mb-1.5 block text-sm font-bold text-slate-800">
                    ผู้จดบันทึกการประชุม
                  </label>
                  <input
                    id="m-recorder"
                    type="text"
                    bind:value={draftRecorder}
                    class="w-full max-w-sm rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div class="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onclick={() => (editing = false)}
                    class="inline-flex items-center gap-1 rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                  >
                    <X class="h-4 w-4" />
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    class="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
                  >
                    <Save class="h-4 w-4" />
                    {saving ? "กำลังบันทึก..." : "บันทึกรายงานการประชุม"}
                  </button>
                </div>
              </form>
            {:else}
              <div class="mt-6 space-y-6">
                <section>
                  <h3 class="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <FileText class="h-4 w-4 text-indigo-600" />
                    1. วาระการประชุม
                  </h3>
                  <div class="mt-2 whitespace-pre-line rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
                    {selectedMeeting.agenda || "ไม่ได้ระบุวาระการประชุม"}
                  </div>
                </section>

                <section>
                  <h3 class="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <BookOpen class="h-4 w-4 text-indigo-600" />
                    2. บันทึกผลการประชุม / มติที่ประชุม
                  </h3>
                  {#if selectedMeeting.summary}
                    <div class="prose prose-sm mt-2 max-w-none rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 text-sm leading-relaxed text-slate-800 [&_h1]:text-base [&_h1]:font-bold [&_h2]:text-sm [&_h2]:font-bold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5">
                      {@html selectedMeeting.summary}
                    </div>
                  {:else}
                    <div class="mt-2 rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
                      ยังไม่มีการจดบันทึกสรุปผลการประชุมในรอบนี้
                    </div>
                  {/if}
                </section>

                <section>
                  <h3 class="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <CheckSquare class="h-4 w-4 text-emerald-600" />
                    3. งานที่มอบหมาย / สิ่งที่ต้องดำเนินการต่อ
                  </h3>
                  {#if selectedMeeting.action_items}
                    <div class="prose prose-sm mt-2 max-w-none rounded-xl border border-emerald-100 bg-emerald-50/40 p-4 text-sm leading-relaxed text-slate-800 [&_h1]:text-base [&_h1]:font-bold [&_h2]:text-sm [&_h2]:font-bold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5">
                      {@html selectedMeeting.action_items}
                    </div>
                  {:else}
                    <div class="mt-2 rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">
                      ไม่มีรายการงานที่มอบหมายเพิ่มเติม
                    </div>
                  {/if}
                </section>

                <LazySection skeletonVariant="list" rows={2}>
                  <section class="border-t border-slate-100 pt-5">
                    <h3 class="flex items-center gap-2 text-sm font-bold text-slate-900">
                      <Users class="h-4 w-4 text-indigo-600" />
                      4. สรุปผู้เข้าร่วมประชุม ({attendedMembers.length}/{roster.length} คน)
                    </h3>

                    <div class="mt-3 flex flex-wrap gap-2">
                      {#if attendedMembers.length === 0}
                        <span class="text-xs text-slate-400">ยังไม่มีข้อมูลผู้เช็คชื่อเข้าร่วม</span>
                      {:else}
                        {#each attendedMembers as r (r.member_id)}
                          <span class="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                            <span class="font-bold text-slate-900">น้อง{r.nickname}</span>
                            <span class="text-slate-500">({r.department})</span>
                            {#if r.status === "late"}
                              <span class="text-[10px] font-semibold text-amber-600">• สาย</span>
                            {/if}
                          </span>
                        {/each}
                      {/if}
                    </div>

                    {#if leaveMembers.length > 0}
                      <p class="mt-2.5 text-xs text-slate-500">
                        <span class="font-semibold text-slate-700">แจ้งลา ({leaveMembers.length} คน): </span>
                        {leaveMembers.map((r) => `น้อง${r.nickname}${r.note ? ` (${r.note})` : ""}`).join(", ")}
                      </p>
                    {/if}
                  </section>
                </LazySection>

                {#if selectedMeeting.recorder_name || selectedMeeting.minutes_updated_at}
                  <div class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-xs text-slate-400">
                    <span class="inline-flex items-center gap-1.5">
                      <User class="h-3.5 w-3.5" />
                      ผู้จดบันทึก: <strong class="text-slate-600">{selectedMeeting.recorder_name || "ไม่ได้ระบุ"}</strong>
                    </span>
                    {#if selectedMeeting.minutes_updated_at}
                      <span>
                        อัปเดตบันทึกล่าสุด: {formatThaiDateShort(selectedMeeting.minutes_updated_at.slice(0, 10))}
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
