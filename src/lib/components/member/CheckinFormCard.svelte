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
    if (mode === "attend" && !pinCode.trim()) {
      errorMsg = "กรุณากรอกรหัส OTP ประชุม (สอบถามได้จากประธาน)";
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

<div class="rounded-xl border border-white/[0.08] bg-zinc-900/50 p-5 sm:p-6">
  <div class="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-4">
    <div>
      <span class="text-[11px] font-medium text-zinc-500">รอบการประชุมที่เลือก</span>
      <h2 class="mt-0.5 text-base font-semibold text-zinc-100">{meeting.title}</h2>
    </div>
    {#if meeting.is_checkin_open === 1}
      <span class="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-400">
        <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400"></span>
        เปิดรับเช็คชื่ออยู่
      </span>
    {:else}
      <span class="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-400">
        ปิดรับเช็คชื่อแล้ว
      </span>
    {/if}
  </div>

  {#if meeting.is_checkin_open !== 1}
    <div class="rounded-lg border border-amber-500/20 bg-amber-500/10 p-5 text-center">
      <AlertCircle class="mx-auto mb-2 h-6 w-6 text-amber-400" />
      <p class="text-sm font-medium text-amber-200">
        การประชุมรอบนี้ปิดรับเช็คชื่อแล้ว (หรือยังไม่ถึงเวลาเปิด)
      </p>
      <p class="mt-1 text-xs text-amber-300/70">
        สามารถอ่านวาระและสรุปบันทึกการประชุมทางด้านขวา หรือไปที่เมนู &ldquo;บันทึกย้อนหลัง&rdquo;
      </p>
    </div>
  {:else}
    <form onsubmit={handleSubmit} class="space-y-5">
      <div>
        <span class="mb-2 block text-xs font-medium text-zinc-400">
          1. ประเภทการเช็คชื่อ
        </span>
        <div class="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onclick={() => (mode = "attend")}
            class="flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-medium transition {mode ===
            'attend'
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
              : 'border-white/[0.08] bg-zinc-950/60 text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200'}"
          >
            <UserCheck class="h-4 w-4" />
            เข้าร่วมประชุม
          </button>
          <button
            type="button"
            onclick={() => (mode = "leave")}
            class="flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-medium transition {mode ===
            'leave'
              ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
              : 'border-white/[0.08] bg-zinc-950/60 text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200'}"
          >
            <UserX class="h-4 w-4" />
            แจ้งลาประชุม
          </button>
        </div>
      </div>

      {#if initialMemberId && selectedMember}
        {@const existingRec = rosterMap.get(selectedMember.id)}
        <div>
          <span class="mb-2 block text-xs font-medium text-zinc-400">
            2. ชื่อผู้เข้าประชุม (บัญชีที่เข้าสู่ระบบ)
          </span>
          <div class="flex items-center justify-between rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-4 py-3">
            <div>
              <div class="flex items-center gap-2">
                <span class="rounded border border-emerald-500/30 bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-300">
                  {selectedMember.member_code}
                </span>
                <span class="text-sm font-medium text-zinc-100">{selectedMember.full_name}</span>
              </div>
              <p class="mt-0.5 text-xs text-zinc-400">
                {selectedMember.year_level} · {selectedMember.department}
              </p>
            </div>

            {#if existingRec}
              <span
                class="shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium {existingRec.status === 'present'
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : existingRec.status === 'late'
                    ? 'bg-amber-500/20 text-amber-300'
                    : 'bg-sky-500/20 text-sky-300'}"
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
          <label for="member-search" class="mb-2 block text-xs font-medium text-zinc-400">
            2. ค้นหาและเลือกชื่อของตัวเอง
          </label>
          <div class="relative mb-2.5">
            <Search class="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input
              id="member-search"
              type="text"
              bind:value={searchQuery}
              placeholder="พิมพ์ชื่อเล่น, ชื่อจริง, รหัส หรือฝ่าย..."
              class="w-full rounded-lg border border-white/10 bg-zinc-950 py-2 pl-9 pr-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
            />
          </div>

          <div class="max-h-56 space-y-1.5 overflow-y-auto rounded-lg border border-white/[0.06] bg-zinc-950/60 p-2">
            {#if filteredMembers.length === 0}
              <p class="py-6 text-center text-xs text-zinc-500">ไม่พบรายชื่อที่ค้นหา</p>
            {:else}
              {#each filteredMembers as mem (mem.id)}
                {@const existingRec = rosterMap.get(mem.id)}
                {@const isSelected = selectedMemberId === mem.id}
                <button
                  type="button"
                  onclick={() => (selectedMemberId = mem.id)}
                  class="flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left transition {isSelected
                    ? 'border-white/25 bg-zinc-800 text-zinc-100'
                    : 'border-transparent bg-zinc-900/60 text-zinc-300 hover:bg-zinc-800/60'}"
                >
                  <div>
                    <div class="flex items-center gap-2">
                      <span class="rounded border border-white/10 bg-zinc-950 px-1.5 py-0.5 font-mono text-[11px] text-zinc-400">
                        {mem.member_code}
                      </span>
                      <span class="text-sm font-medium text-zinc-100">น้อง{mem.nickname}</span>
                      <span class="text-xs text-zinc-500">({mem.full_name})</span>
                    </div>
                    <p class="mt-0.5 text-[11px] text-zinc-500">
                      {mem.year_level} · {mem.department}
                    </p>
                  </div>

                  {#if existingRec}
                    <span
                      class="shrink-0 rounded-md px-2 py-0.5 text-[10px] font-medium {existingRec.status === 'present'
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : existingRec.status === 'late'
                          ? 'bg-amber-500/15 text-amber-400'
                          : 'bg-sky-500/15 text-sky-400'}"
                    >
                      {existingRec.status === "present"
                        ? "เช็คชื่อแล้ว"
                        : existingRec.status === "late"
                          ? "สาย"
                          : "แจ้งลาแล้ว"}
                    </span>
                  {/if}
                </button>
              {/each}
            {/if}
          </div>

          {#if selectedMember}
            <p class="mt-2 text-xs font-medium text-emerald-400">
              เลือกแล้ว: น้อง{selectedMember.nickname} — {selectedMember.full_name} ({selectedMember.member_code})
            </p>
          {/if}
        </div>
      {/if}

      <div class="grid gap-4 sm:grid-cols-2">
        {#if mode === "attend"}
          <div>
            <label for="checkin-otp" class="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-zinc-400">
              <KeyRound class="h-3.5 w-3.5 text-zinc-500" />
              รหัส OTP ประชุม <span class="text-rose-400">*</span>
            </label>
            <input
              id="checkin-otp"
              type="text"
              inputmode="numeric"
              maxlength={10}
              bind:value={pinCode}
              placeholder="กรอกรหัส OTP 6 หลัก"
              class="w-full rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-center font-mono text-base font-semibold tracking-widest text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
            />
          </div>
        {/if}

        <div class={mode === "attend" ? "" : "sm:col-span-2"}>
          <label for="checkin-note" class="mb-1.5 block text-xs font-medium text-zinc-400">
            {#if mode === "leave"}
              เหตุผลการลาประชุม <span class="text-rose-400">*</span>
            {:else}
              หมายเหตุเพิ่มเติม (ถ้ามี)
            {/if}
          </label>
          <input
            id="checkin-note"
            type="text"
            bind:value={note}
            placeholder={mode === "leave" ? "เช่น ติดสอบย่อย, ลาป่วย..." : "เช่น ตามมาช่วง 17:00 น."}
            class="w-full rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
          />
        </div>
      </div>

      {#if errorMsg}
        <div class="flex items-start gap-2 rounded-lg border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-300">
          <AlertCircle class="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{errorMsg}</span>
        </div>
      {/if}

      {#if successResult}
        <div class="flex items-start gap-2.5 rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-3.5 text-emerald-200">
          <CheckCircle2 class="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          <div>
            <p class="text-sm font-medium">{successResult.message}</p>
            <p class="mt-0.5 text-xs text-emerald-400/80">
              บันทึกเวลา {successResult.time_display} น. เรียบร้อยแล้ว
            </p>
          </div>
        </div>
      {/if}

      <button
        type="submit"
        disabled={submitting}
        class="flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-100 px-5 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-white disabled:opacity-50"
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
