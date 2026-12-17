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
  let formPin = $state("");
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
      formPin = editingMeeting.pin_code;
      formOpen = editingMeeting.is_checkin_open === 1;
    } else {
      formTitle = "";
      formDate = defaultDate;
      formStartTime = "17:00";
      formEndTime = "18:30";
      formLateMinutes = 15;
      formLocation = "";
      formAgenda = "";
      formPin = String(Math.floor(1000 + Math.random() * 9000));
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
        pin_code: formPin.trim(),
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
      <label for="f-title" class="mb-1 block font-semibold text-slate-800">
        หัวข้อการประชุม <span class="text-rose-500">*</span>
      </label>
      <input
        id="f-title"
        type="text"
        required
        bind:value={formTitle}
        class="w-full rounded-xl border border-slate-300 px-3.5 py-2 focus:border-indigo-500 focus:outline-none"
      />
    </div>

    <div class="grid gap-3 sm:grid-cols-3">
      <div>
        <label for="f-date" class="mb-1 block font-semibold text-slate-800">วันที่ประชุม</label>
        <input
          id="f-date"
          type="date"
          required
          bind:value={formDate}
          class="w-full rounded-xl border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none"
        />
      </div>
      <div>
        <label for="f-start" class="mb-1 block font-semibold text-slate-800">เวลาเริ่ม</label>
        <input
          id="f-start"
          type="time"
          bind:value={formStartTime}
          class="w-full rounded-xl border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none"
        />
      </div>
      <div>
        <label for="f-end" class="mb-1 block font-semibold text-slate-800">เวลาเลิก</label>
        <input
          id="f-end"
          type="time"
          bind:value={formEndTime}
          class="w-full rounded-xl border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none"
        />
      </div>
    </div>

    <div class="grid gap-3 sm:grid-cols-2">
      <div>
        <label for="f-loc" class="mb-1 block font-semibold text-slate-800">สถานที่ / ลิงก์ออนไลน์</label>
        <input
          id="f-loc"
          type="text"
          bind:value={formLocation}
          class="w-full rounded-xl border border-slate-300 px-3.5 py-2 focus:border-indigo-500 focus:outline-none"
        />
      </div>
      <div class="grid grid-cols-2 gap-2">
        <div>
          <label for="f-pin" class="mb-1 block font-semibold text-slate-800">รหัส PIN</label>
          <input
            id="f-pin"
            type="text"
            bind:value={formPin}
            class="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono font-bold focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div>
          <label for="f-late" class="mb-1 block font-semibold text-slate-800">สายหลัง (นาที)</label>
          <input
            id="f-late"
            type="number"
            min={0}
            bind:value={formLateMinutes}
            class="w-full rounded-xl border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>
    </div>

    <div>
      <label for="f-agenda" class="mb-1 block font-semibold text-slate-800">วาระการประชุมเบื้องต้น</label>
      <textarea
        id="f-agenda"
        rows={3}
        bind:value={formAgenda}
        class="w-full rounded-xl border border-slate-300 p-3 focus:border-indigo-500 focus:outline-none"
      ></textarea>
    </div>

    <label class="flex cursor-pointer items-center gap-2.5 rounded-xl bg-slate-50 p-3">
      <input type="checkbox" bind:checked={formOpen} class="h-4 w-4 rounded border-slate-300 text-indigo-600" />
      <span class="font-medium text-slate-800">เปิดให้สมาชิกกดเช็คชื่อเข้าประชุมนี้ได้ทันที</span>
    </label>

    <div class="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
      <button
        type="button"
        onclick={onclose}
        class="rounded-xl px-4 py-2 font-semibold text-slate-600 hover:bg-slate-100"
      >
        ยกเลิก
      </button>
      <button
        type="submit"
        disabled={saving}
        class="rounded-xl bg-indigo-600 px-5 py-2 font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
      >
        {saving ? "กำลังบันทึก..." : "บันทึกการประชุม"}
      </button>
    </div>
  </form>
</Modal>
