<script lang="ts">
  import {
    AlertCircle,
    CheckCircle2,
    KeyRound,
    Search,
    Send,
    UserCheck,
    UserX,
  } from "lucide-svelte";
  import type { CheckinMode, MeetingWithCounts, MemberStat, RosterItem } from "$types";

  interface Props {
    meeting: MeetingWithCounts;
    members: MemberStat[];
    roster: RosterItem[];
    initialMemberId?: number | null;
    onsubmitCheckin: (payload: {
      member_id: number;
      pin_code: string;
      mode: CheckinMode;
      note: string;
    }) => Promise<{ ok: boolean; error?: string; message?: string; time_display?: string }>;
  }

  let { meeting, members, roster, initialMemberId = null, onsubmitCheckin }: Props = $props();

  let searchQuery = $state("");
  let selectedMemberId = $state<number | null>(null);
  let mode = $state<CheckinMode>("attend");
  let pinCode = $state("");
  let note = $state("");
  let submitting = $state(false);
  let errorMsg = $state("");
  let successResult = $state<{ message: string; time_display: string } | null>(null);

  $effect(() => {
    if (initialMemberId && !selectedMemberId) {
      selectedMemberId = initialMemberId;
    }
  });

  $effect(() => {
    void meeting.id;
    errorMsg = "";
    successResult = null;
  });

  const filteredMembers = $derived.by(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.nickname.toLowerCase().includes(q) ||
        m.full_name.toLowerCase().includes(q) ||
        m.member_code.toLowerCase().includes(q) ||
        m.department.toLowerCase().includes(q)
    );
  });

  const selectedMember = $derived(
    members.find((m) => m.id === selectedMemberId) ?? null
  );

  const rosterMap = $derived.by(() => {
    const map = new Map<number, RosterItem>();
    for (const r of roster) {
      if (r.status) map.set(r.member_id, r);
    }
    return map;
  });

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    errorMsg = "";
    successResult = null;

    if (!selectedMemberId) {
      errorMsg = "กรุณาเลือกชื่อของตัวเองก่อนกดยืนยัน";
      return;
    }
    if (meeting.requires_pin && !pinCode.trim()) {
      errorMsg = "กรุณากรอกรหัส PIN ประชุม (สอบถามได้จากประธาน)";
      return;
    }
    if (mode === "leave" && !note.trim()) {
      errorMsg = "กรุณาระบุเหตุผลการลาประชุมด้วยนะครับ";
      return;
    }

    submitting = true;
    try {
      const res = await onsubmitCheckin({
        member_id: selectedMemberId,
        pin_code: pinCode.trim(),
        mode,
        note: note.trim(),
      });
      if (!res.ok) {
        errorMsg = res.error ?? "เช็คชื่อไม่สำเร็จ";
      } else {
        successResult = {
          message: res.message ?? "เช็คชื่อสำเร็จ",
          time_display: res.time_display ?? "",
        };
        note = "";
      }
    } finally {
      submitting = false;
    }
  }
</script>

<div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
  <div class="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
    <div>
      <span class="text-xs font-medium text-slate-500">รอบการประชุมที่เลือก</span>
      <h2 class="text-lg font-bold text-slate-900">{meeting.title}</h2>
    </div>
    {#if meeting.is_checkin_open === 1}
      <span class="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
        <span class="h-2 w-2 animate-pulse rounded-full bg-emerald-500"></span>
        เปิดรับเช็คชื่ออยู่
      </span>
    {:else}
      <span class="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
        ปิดรับเช็คชื่อแล้ว
      </span>
    {/if}
  </div>

  {#if meeting.is_checkin_open !== 1}
    <div class="rounded-xl border border-amber-200 bg-amber-50 p-5 text-center">
      <AlertCircle class="mx-auto mb-2 h-8 w-8 text-amber-600" />
      <p class="font-semibold text-amber-900">
        การประชุมรอบนี้ปิดรับเช็คชื่อแล้ว (หรือยังไม่ถึงเวลาเปิด)
      </p>
      <p class="mt-1 text-xs text-amber-700">
        คุณสามารถอ่านวาระการประชุมและสรุปบันทึกการประชุมทางด้านขวา หรือไปที่เมนู &ldquo;ดูบันทึกประชุมย้อนหลัง&rdquo; ได้เลยครับ
      </p>
    </div>
  {:else}
    <form onsubmit={handleSubmit} class="space-y-5">
      <div>
        <span class="mb-2 block text-sm font-semibold text-slate-800">
          1. เลือกประเภทการเช็คชื่อ
        </span>
        <div class="grid grid-cols-2 gap-3">
          <button
            type="button"
            onclick={() => (mode = "attend")}
            class="flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-all {mode ===
            'attend'
              ? 'border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-600/20'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}"
          >
            <UserCheck class="h-4 w-4" />
            เข้าร่วมประชุม
          </button>
          <button
            type="button"
            onclick={() => (mode = "leave")}
            class="flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-all {mode ===
            'leave'
              ? 'border-amber-500 bg-amber-50 text-amber-800 ring-2 ring-amber-500/20'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}"
          >
            <UserX class="h-4 w-4" />
            แจ้งลาประชุม
          </button>
        </div>
      </div>

      {#if initialMemberId && selectedMember}
        {@const existingRec = rosterMap.get(selectedMember.id)}
        <div>
          <span class="mb-2 block text-sm font-semibold text-slate-800">
            2. ชื่อผู้เข้าประชุม (บัญชีที่เข้าสู่ระบบ)
          </span>
          <div class="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
            <div>
              <div class="flex items-center gap-2">
                <span class="rounded bg-emerald-600 px-1.5 py-0.5 text-[11px] font-bold text-white">
                  {selectedMember.member_code}
                </span>
                <span class="text-sm font-bold text-slate-900">{selectedMember.full_name}</span>
              </div>
              <p class="mt-0.5 text-xs text-slate-500">
                {selectedMember.year_level} • {selectedMember.department}
              </p>
            </div>

            {#if existingRec}
              <span
                class="shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold {existingRec.status === 'present'
                  ? 'bg-emerald-100 text-emerald-700'
                  : existingRec.status === 'late'
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-sky-100 text-sky-700'}"
              >
                {existingRec.status === "present"
                  ? "เช็คชื่อแล้ว"
                  : existingRec.status === "late"
                    ? "เช็คชื่อแล้ว (สาย)"
                    : "แจ้งลาแล้ว"}
              </span>
            {/if}
          </div>
        </div>
      {:else}
      <div>
        <label for="member-search" class="mb-2 block text-sm font-semibold text-slate-800">
          2. ค้นหาและเลือกชื่อของตัวเอง
        </label>
        <div class="relative mb-2.5">
          <Search class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="member-search"
            type="text"
            bind:value={searchQuery}
            placeholder="พิมพ์ชื่อเล่น, ชื่อจริง, รหัสน้อง (เช่น N003) หรือฝ่าย..."
            class="w-full rounded-xl border border-slate-300 bg-slate-50/70 py-2.5 pl-10 pr-4 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>

        <div class="max-h-56 space-y-1.5 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-2">
          {#if filteredMembers.length === 0}
            <p class="py-6 text-center text-xs text-slate-500">ไม่พบรายชื่อที่ค้นหา</p>
          {:else}
            {#each filteredMembers as mem (mem.id)}
              {@const existingRec = rosterMap.get(mem.id)}
              {@const isSelected = selectedMemberId === mem.id}
              <button
                type="button"
                onclick={() => (selectedMemberId = mem.id)}
                class="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left transition-all {isSelected
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-white text-slate-800 hover:bg-emerald-50'}"
              >
                <div>
                  <div class="flex items-center gap-2">
                    <span
                      class="rounded px-1.5 py-0.5 text-[11px] font-bold {isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 text-slate-600'}"
                    >
                      {mem.member_code}
                    </span>
                    <span class="text-sm font-bold">น้อง{mem.nickname}</span>
                    <span class="text-xs {isSelected ? 'text-emerald-100' : 'text-slate-500'}">
                      ({mem.full_name})
                    </span>
                  </div>
                  <p class="mt-0.5 text-xs {isSelected ? 'text-emerald-100' : 'text-slate-500'}">
                    {mem.year_level} • {mem.department}
                  </p>
                </div>

                {#if existingRec}
                  <span
                    class="shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold {isSelected
                      ? 'bg-white/20 text-white'
                      : existingRec.status === 'present'
                        ? 'bg-emerald-100 text-emerald-700'
                        : existingRec.status === 'late'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-sky-100 text-sky-700'}"
                  >
                    {existingRec.status === "present"
                      ? "เช็คชื่อแล้ว"
                      : existingRec.status === "late"
                        ? "เช็คแล้ว (สาย)"
                        : "แจ้งลาแล้ว"}
                  </span>
                {/if}
              </button>
            {/each}
          {/if}
        </div>

        {#if selectedMember}
          <p class="mt-2 text-xs font-semibold text-emerald-700">
            เลือกแล้ว: น้อง{selectedMember.nickname} — {selectedMember.full_name} ({selectedMember.member_code})
          </p>
        {/if}
      </div>
      {/if}

      <div class="grid gap-4 sm:grid-cols-2">
        {#if meeting.requires_pin}
          <div>
            <label for="checkin-pin" class="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-800">
              <KeyRound class="h-4 w-4 text-emerald-600" />
              รหัส PIN ประชุม <span class="text-rose-500">*</span>
            </label>
            <input
              id="checkin-pin"
              type="text"
              inputmode="numeric"
              maxlength={10}
              bind:value={pinCode}
              placeholder="กรอกรหัส PIN จากประธาน"
              class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-center text-base font-bold tracking-widest focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>
        {/if}

        <div class={meeting.requires_pin ? "" : "sm:col-span-2"}>
          <label for="checkin-note" class="mb-1.5 block text-sm font-semibold text-slate-800">
            {#if mode === "leave"}
              เหตุผลการลาประชุม <span class="text-rose-500">*</span>
            {:else}
              หมายเหตุเพิ่มเติม (ถ้ามี)
            {/if}
          </label>
          <input
            id="checkin-note"
            type="text"
            bind:value={note}
            placeholder={mode === "leave" ? "เช่น ติดสอบย่อย, ลาป่วย..." : "เช่น ตามมาช่วง 17:00 น."}
            class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>
      </div>

      {#if errorMsg}
        <div class="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">
          <AlertCircle class="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      {/if}

      {#if successResult}
        <div class="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
          <CheckCircle2 class="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          <div>
            <p class="font-bold">{successResult.message}</p>
            <p class="mt-0.5 text-xs text-emerald-700">
              บันทึกเวลา {successResult.time_display} น. เรียบร้อยแล้ว
            </p>
          </div>
        </div>
      {/if}

      <button
        type="submit"
        disabled={submitting}
        class="flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold text-white shadow-sm transition-all disabled:opacity-60 {mode ===
        'leave'
          ? 'bg-amber-600 hover:bg-amber-700'
          : 'bg-emerald-600 hover:bg-emerald-700'}"
      >
        <Send class="h-4 w-4" />
        {submitting
          ? "กำลังบันทึกข้อมูล..."
          : mode === "leave"
            ? "ยืนยันการแจ้งลาประชุม"
            : "ยืนยันเช็คชื่อเข้าประชุม"}
      </button>
    </form>
  {/if}
</div>
