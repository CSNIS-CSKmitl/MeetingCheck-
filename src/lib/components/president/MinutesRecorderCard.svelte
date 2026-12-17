<script lang="ts">
  import { BookOpen, CheckSquare, ClipboardEdit, Edit3, FileText, Save } from "lucide-svelte";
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

<div class="rounded-2xl border-2 border-indigo-100 bg-white p-5 shadow-sm sm:p-6">
  <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
    <div class="flex items-center gap-2.5">
      <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
        <ClipboardEdit class="h-5 w-5" />
      </div>
      <div>
        <h3 class="text-base font-bold text-slate-900">บันทึกการประชุม (Meeting Minutes)</h3>
        <p class="text-xs text-slate-500">
          เมื่อบันทึกแล้ว สมาชิกทุกคนจะสามารถเปิดอ่านย้อนหลังได้ในหน้าต่างสมาชิกทันที
        </p>
      </div>
    </div>

    {#if !editMode}
      <button
        type="button"
        onclick={() => (editMode = true)}
        class="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-700"
      >
        <Edit3 class="h-3.5 w-3.5" />
        {meeting.summary || meeting.action_items
          ? "แก้ไขบันทึกการประชุม"
          : "เริ่มจดบันทึกการประชุมวันนี้"}
      </button>
    {/if}
  </div>

  {#if editMode}
    <form onsubmit={handleSubmit} class="mt-5 space-y-4">
      <div>
        <label for="p-agenda" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
          1. วาระการประชุม (Agenda)
        </label>
        <textarea
          id="p-agenda"
          rows={3}
          bind:value={agendaDraft}
          class="w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-indigo-500 focus:outline-none"
        ></textarea>
      </div>

      <div>
        <span class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-indigo-700">
          2. บันทึกรายละเอียด / สรุปมติที่ประชุม (WYSIWYG Editor)
        </span>
        <WysiwygEditor
          value={summaryDraft}
          onchange={(html) => (summaryDraft = html)}
        />
      </div>

      <div>
        <span class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-emerald-700">
          3. งานที่มอบหมาย / สิ่งที่ต้องทำต่อ (Action Items)
        </span>
        <WysiwygEditor
          value={actionItemsDraft}
          minHeight="min-h-[160px]"
          onchange={(html) => (actionItemsDraft = html)}
        />
      </div>

      <div class="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-center gap-2">
          <label for="p-rec" class="text-xs font-semibold text-slate-600">ผู้จดบันทึก:</label>
          <input
            id="p-rec"
            type="text"
            bind:value={recorderDraft}
            class="rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div class="flex justify-end gap-2">
          <button
            type="button"
            onclick={() => (editMode = false)}
            class="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            disabled={saving}
            class="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
          >
            <Save class="h-4 w-4" />
            {saving ? "กำลังบันทึก..." : "บันทึกรายงานการประชุม"}
          </button>
        </div>
      </div>
    </form>
  {:else}
    <div class="mt-4 grid gap-4 md:grid-cols-3">
      <div class="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
        <h4 class="flex items-center gap-1.5 text-xs font-bold text-slate-600">
          <FileText class="h-3.5 w-3.5 text-indigo-600" />
          1. วาระการประชุม
        </h4>
        <p class="mt-2 whitespace-pre-line text-xs leading-relaxed text-slate-700">
          {meeting.agenda || "ไม่ได้ระบุวาระการประชุม"}
        </p>
      </div>

      <div class="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3.5">
        <h4 class="flex items-center gap-1.5 text-xs font-bold text-indigo-800">
          <BookOpen class="h-3.5 w-3.5 text-indigo-600" />
          2. บันทึกมติที่ประชุม
        </h4>
        {#if meeting.summary}
          <div class="prose prose-sm mt-2 max-w-none text-xs leading-relaxed text-slate-800 [&_h2]:text-sm [&_h2]:font-bold [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4">
            {@html meeting.summary}
          </div>
        {:else}
          <p class="mt-2 text-xs text-slate-500">ยังไม่ได้จดสรุปผลการประชุม</p>
        {/if}
      </div>

      <div class="rounded-xl border border-emerald-100 bg-emerald-50/40 p-3.5">
        <h4 class="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
          <CheckSquare class="h-3.5 w-3.5 text-emerald-600" />
          3. งานที่มอบหมาย
        </h4>
        {#if meeting.action_items}
          <div class="prose prose-sm mt-2 max-w-none text-xs leading-relaxed text-slate-800 [&_h1]:text-sm [&_h2]:text-xs [&_h2]:font-bold [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4">
            {@html meeting.action_items}
          </div>
        {:else}
          <p class="mt-2 text-xs text-slate-500">ยังไม่มีงานที่มอบหมาย</p>
        {/if}
      </div>
    </div>
  {/if}
</div>
