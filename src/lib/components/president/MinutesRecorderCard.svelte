<script lang="ts">
  import { BookOpen, CheckSquare, Edit3, FileText, Save } from "lucide-svelte";
  import WysiwygEditor from "$lib/components/ui/WysiwygEditor.svelte";
  import type { MeetingWithCounts } from "$types";

  interface Props {
    meeting: MeetingWithCounts;
    onsaveMinutes: (payload: {
      agenda: string;
      summary: string;
      action_items: string;
      recorder_name: string;
    }) => Promise<boolean>;
  }

  let { meeting, onsaveMinutes }: Props = $props();

  let editMode = $state(false);
  let agendaDraft = $state("");
  let summaryDraft = $state("");
  let actionItemsDraft = $state("");
  let recorderDraft = $state("");
  let saving = $state(false);

  $effect(() => {
    agendaDraft = meeting.agenda ?? "";
    summaryDraft = meeting.summary ?? "";
    actionItemsDraft = meeting.action_items ?? "";
    recorderDraft = meeting.recorder_name || "ประธาน";
    editMode = false;
  });

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    saving = true;
    try {
      const ok = await onsaveMinutes({
        agenda: agendaDraft,
        summary: summaryDraft,
        action_items: actionItemsDraft,
        recorder_name: recorderDraft,
      });
      if (ok) {
        editMode = false;
      }
    } finally {
      saving = false;
    }
  }
</script>

<div class="rounded-xl border border-white/[0.08] bg-zinc-900/50 p-5 sm:p-6">
  <div class="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
    <div>
      <h3 class="text-base font-semibold tracking-tight text-zinc-100">บันทึกการประชุม</h3>
      <p class="mt-0.5 text-xs text-zinc-500">
        เมื่อบันทึกแล้ว สมาชิกสามารถเปิดอ่านย้อนหลังได้ทันที
      </p>
    </div>

    {#if !editMode}
      <button
        type="button"
        onclick={() => (editMode = true)}
        class="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-white"
      >
        <Edit3 class="h-3.5 w-3.5" />
        {meeting.summary || meeting.action_items
          ? "แก้ไขบันทึก"
          : "เริ่มจดบันทึก"}
      </button>
    {/if}
  </div>

  {#if editMode}
    <form onsubmit={handleSubmit} class="mt-5 space-y-5">
      <div>
        <label for="p-agenda" class="mb-1.5 block text-xs font-medium text-zinc-400">
          1. วาระการประชุม (Agenda)
        </label>
        <textarea
          id="p-agenda"
          rows={3}
          bind:value={agendaDraft}
          class="w-full rounded-xl border border-white/10 bg-zinc-950/80 p-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
        ></textarea>
      </div>

      <div>
        <span class="mb-1.5 block text-xs font-medium text-zinc-400">
          2. บันทึกรายละเอียด / สรุปมติที่ประชุม
        </span>
        <WysiwygEditor
          value={summaryDraft}
          onchange={(html) => (summaryDraft = html)}
        />
      </div>

      <div>
        <span class="mb-1.5 block text-xs font-medium text-zinc-400">
          3. งานที่มอบหมาย / สิ่งที่ต้องทำต่อ (Action Items)
        </span>
        <WysiwygEditor
          value={actionItemsDraft}
          minHeight="min-h-[160px]"
          onchange={(html) => (actionItemsDraft = html)}
        />
      </div>

      <div class="flex flex-col gap-3 border-t border-white/[0.06] pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-center gap-2">
          <label for="p-rec" class="text-xs font-medium text-zinc-400">ผู้จดบันทึก:</label>
          <input
            id="p-rec"
            type="text"
            bind:value={recorderDraft}
            class="rounded-lg border border-white/10 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-100 focus:border-zinc-500 focus:outline-none"
          />
        </div>
        <div class="flex justify-end gap-2">
          <button
            type="button"
            onclick={() => (editMode = false)}
            class="rounded-lg px-3.5 py-2 text-xs font-medium text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-200"
          >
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
      </div>
    </form>
  {:else}
    <div class="mt-4 grid gap-4 md:grid-cols-3">
      <div class="rounded-lg border border-white/[0.06] bg-zinc-950/50 p-4">
        <h4 class="flex items-center gap-1.5 text-xs font-medium text-zinc-400">
          <FileText class="h-3.5 w-3.5 text-zinc-500" />
          1. วาระการประชุม
        </h4>
        <p class="mt-2.5 whitespace-pre-line text-xs leading-relaxed text-zinc-300">
          {meeting.agenda || "ไม่ได้ระบุวาระการประชุม"}
        </p>
      </div>

      <div class="rounded-lg border border-white/[0.06] bg-zinc-950/50 p-4">
        <h4 class="flex items-center gap-1.5 text-xs font-medium text-zinc-400">
          <BookOpen class="h-3.5 w-3.5 text-zinc-500" />
          2. บันทึกมติที่ประชุม
        </h4>
        {#if meeting.summary}
          <div class="prose prose-sm prose-invert mt-2.5 max-w-none text-xs leading-relaxed text-zinc-300 [&_h2]:text-sm [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4">
            {@html meeting.summary}
          </div>
        {:else}
          <p class="mt-2.5 text-xs text-zinc-500">ยังไม่ได้จดสรุปผลการประชุม</p>
        {/if}
      </div>

      <div class="rounded-lg border border-white/[0.06] bg-zinc-950/50 p-4">
        <h4 class="flex items-center gap-1.5 text-xs font-medium text-zinc-400">
          <CheckSquare class="h-3.5 w-3.5 text-emerald-400/80" />
          3. งานที่มอบหมาย
        </h4>
        {#if meeting.action_items}
          <div class="prose prose-sm prose-invert mt-2.5 max-w-none text-xs leading-relaxed text-zinc-300 [&_h1]:text-sm [&_h2]:text-xs [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4">
            {@html meeting.action_items}
          </div>
        {:else}
          <p class="mt-2.5 text-xs text-zinc-500">ยังไม่มีงานที่มอบหมาย</p>
        {/if}
      </div>
    </div>
  {/if}
</div>
