<script lang="ts">
  import Modal from "$lib/components/ui/Modal.svelte";
  import type { CreateMeetingPayload, MeetingWithCounts } from "$types";

  interface Props {
    open: boolean;
    editingMeeting: MeetingWithCounts | null;
    defaultDate: string;
    onclose: () => void;
    onsave: (payload: CreateMeetingPayload) => Promise<boolean>;
  }

  let { open, editingMeeting, defaultDate, onclose, onsave }: Props = $props();

  let formTitle = $state("");
  let formDate = $state("");
  let formStartTime = $state("17:00");
  let formEndTime = $state("18:30");
  let formLateMinutes = $state(15);
  let formLocation = $state("");
  let formAgenda = $state("");
  let formOpen = $state(true);
  let saving = $state(false);

  $effect(() => {
    if (!open) return;
    if (editingMeeting) {
      formTitle = editingMeeting.title;
      formDate = editingMeeting.meeting_date;
      formStartTime = editingMeeting.start_time;
      formEndTime = editingMeeting.end_time;
      formLateMinutes = editingMeeting.late_after_minutes;
      formLocation = editingMeeting.location;
      formAgenda = editingMeeting.agenda;
      formOpen = editingMeeting.is_checkin_open === 1;
    } else {
      formTitle = "";
      formDate = defaultDate;
      formStartTime = "17:00";
      formEndTime = "18:30";
      formLateMinutes = 15;
      formLocation = "";
      formAgenda = "";
      formOpen = true;
    }
  });

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    if (!formTitle.trim() || !formDate) return;
    saving = true;
    try {
      const ok = await onsave({
        title: formTitle.trim(),
        meeting_date: formDate,
        start_time: formStartTime,
        end_time: formEndTime,
        late_after_minutes: Number(formLateMinutes),
        location: formLocation.trim(),
        agenda: formAgenda.trim(),
        pin_code: "",
        is_checkin_open: formOpen,
      });
      if (ok) onclose();
    } finally {
      saving = false;
    }
  }
</script>

<Modal
  {open}
  title={editingMeeting ? "แก้ไขตั้งค่าการประชุม" : "สร้างนัดประชุมใหม่"}
  maxWidth="xl"
  {onclose}
>
  <form onsubmit={handleSubmit} class="space-y-4 text-sm">
    <div>
      <label for="f-title" class="mb-1.5 block text-xs font-medium text-zinc-300">
        หัวข้อการประชุม <span class="text-rose-400">*</span>
      </label>
      <input
        id="f-title"
        type="text"
        required
        bind:value={formTitle}
        class="w-full rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-zinc-500 focus:outline-none"
      />
    </div>

    <div class="grid gap-3 sm:grid-cols-3">
      <div>
        <label for="f-date" class="mb-1.5 block text-xs font-medium text-zinc-300">วันที่ประชุม</label>
        <input
          id="f-date"
          type="date"
          required
          bind:value={formDate}
          class="w-full rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-zinc-500 focus:outline-none"
        />
      </div>
      <div>
        <label for="f-start" class="mb-1.5 block text-xs font-medium text-zinc-300">เวลาเริ่ม</label>
        <input
          id="f-start"
          type="time"
          bind:value={formStartTime}
          class="w-full rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-zinc-500 focus:outline-none"
        />
      </div>
      <div>
        <label for="f-end" class="mb-1.5 block text-xs font-medium text-zinc-300">เวลาเลิก</label>
        <input
          id="f-end"
          type="time"
          bind:value={formEndTime}
          class="w-full rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-zinc-500 focus:outline-none"
        />
      </div>
    </div>

    <div class="grid gap-3 sm:grid-cols-3">
      <div class="sm:col-span-2">
        <label for="f-loc" class="mb-1.5 block text-xs font-medium text-zinc-300">สถานที่ / ลิงก์ออนไลน์</label>
        <input
          id="f-loc"
          type="text"
          bind:value={formLocation}
          class="w-full rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-zinc-500 focus:outline-none"
        />
      </div>
      <div>
        <label for="f-late" class="mb-1.5 block text-xs font-medium text-zinc-300">สายหลัง (นาที)</label>
        <input
          id="f-late"
          type="number"
          min={0}
          bind:value={formLateMinutes}
          class="w-full rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-zinc-500 focus:outline-none"
        />
      </div>
    </div>

    <div>
      <label for="f-agenda" class="mb-1.5 block text-xs font-medium text-zinc-300">วาระการประชุมเบื้องต้น</label>
      <textarea
        id="f-agenda"
        rows={3}
        bind:value={formAgenda}
        class="w-full rounded-lg border border-white/10 bg-zinc-950 p-3 text-sm text-zinc-100 focus:border-zinc-500 focus:outline-none"
      ></textarea>
    </div>

    <label class="flex cursor-pointer items-center gap-2.5 rounded-lg border border-white/[0.06] bg-zinc-950/60 p-3">
      <input type="checkbox" bind:checked={formOpen} class="h-4 w-4 rounded border-zinc-700 bg-zinc-900 accent-zinc-100" />
      <span class="text-xs font-medium text-zinc-300">เปิดให้สมาชิกกดเช็คชื่อเข้าประชุมนี้ได้ทันที</span>
    </label>

    <div class="flex justify-end gap-2 border-t border-white/[0.08] pt-4">
      <button
        type="button"
        onclick={onclose}
        class="rounded-lg px-3.5 py-2 text-xs font-medium text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
      >
        ยกเลิก
      </button>
      <button
        type="submit"
        disabled={saving}
        class="rounded-lg bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-white disabled:opacity-50"
      >
        {saving ? "กำลังบันทึก..." : "บันทึกการประชุม"}
      </button>
    </div>
  </form>
</Modal>
