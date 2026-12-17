<script lang="ts">
  import {
    Bell,
    Calendar as CalendarIcon,
    CalendarPlus,
    Check,
    Clock,
    Copy,
    Edit3,
    Eye,
    EyeOff,
    KeyRound,
    MapPin,
    Power,
    RefreshCw,
    Send,
    Settings2,
    ShieldAlert,
    Trash2,
  } from "lucide-svelte";
  import Modal from "$lib/components/ui/Modal.svelte";
  import { formatThaiDateFull } from "$lib/date-thai";
  import { toast } from "$lib/stores/toast";
  import { logError } from "$lib/logger";
  import type { MeetingWithCounts } from "$types";

  interface Props {
    meeting: MeetingWithCounts;
    copiedLink: boolean;
    onedit: () => void;
    ondelete: () => void;
    ontoggleCheckin: () => void;
    oncopyLink: () => void;
    onrefresh?: () => void;
  }

  let {
    meeting,
    copiedLink,
    onedit,
    ondelete,
    ontoggleCheckin,
    oncopyLink,
    onrefresh,
  }: Props = $props();

  let showPin = $state(true);
  let generatingOtp = $state(false);
  let sendingDiscord = $state(false);
  let openingGcal = $state(false);

  let webhookModalOpen = $state(false);
  let webhookUrl = $state("");
  let savingWebhook = $state(false);

  async function handleGenerateOtp() {
    generatingOtp = true;
    try {
      const res = await fetch(`/api/meetings/${meeting.id}/otp`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
      toast.success(data.message);
      onrefresh?.();
    } catch (err) {
      logError("MeetingControlCard:handleGenerateOtp", "Failed to generate OTP", err);
      toast.error("ไม่สามารถสร้างรหัส OTP ได้");
    } finally {
      generatingOtp = false;
    }
  }

  async function handleSendDiscord(type: "announcement" | "summary") {
    sendingDiscord = true;
    try {
      const res = await fetch("/api/discord", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ meeting_id: meeting.id, type }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 400) {
          await openWebhookModal();
        }
        toast.error(data.error ?? "ส่ง Discord ไม่สำเร็จ");
        return;
      }
      toast.success(data.message);
    } catch (err) {
      logError("MeetingControlCard:handleSendDiscord", "Failed to send Discord", err);
      toast.error("ไม่สามารถเชื่อมต่อ Discord Webhook ได้");
    } finally {
      sendingDiscord = false;
    }
  }

  async function openWebhookModal() {
    try {
      const res = await fetch("/api/discord");
      if (res.ok) {
        const data = await res.json();
        webhookUrl = data.webhook_url ?? "";
      }
    } catch (err) {
      logError("MeetingControlCard:openWebhookModal", "Failed to load webhook URL", err);
    }
    webhookModalOpen = true;
  }

  async function handleSaveWebhook(e: SubmitEvent) {
    e.preventDefault();
    savingWebhook = true;
    try {
      const res = await fetch("/api/discord", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save_url", webhook_url: webhookUrl.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
      toast.success(data.message);
      webhookModalOpen = false;
    } catch (err) {
      logError("MeetingControlCard:handleSaveWebhook", "Failed to save webhook URL", err);
      toast.error("ไม่สามารถบันทึก Discord Webhook URL ได้");
    } finally {
      savingWebhook = false;
    }
  }

  async function handleOpenGoogleCalendar() {
    openingGcal = true;
    try {
      const res = await fetch(`/api/calendar?meetingId=${meeting.id}&format=url`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
      toast.info(`ดึงอีเมลสมาชิก ${data.attendee_count} คน ลง Google Calendar แล้ว`);
      window.open(data.google_calendar_url, "_blank", "noopener,noreferrer");
    } catch (err) {
      logError("MeetingControlCard:handleOpenGoogleCalendar", "Failed to build Google Calendar URL", err);
      toast.error("ไม่สามารถสร้างลิงก์ Google Calendar ได้");
    } finally {
      openingGcal = false;
    }
  }
</script>

<div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
  <div class="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-start sm:justify-between">
    <div>
      <div class="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
        <CalendarIcon class="h-3.5 w-3.5" />
        {formatThaiDateFull(meeting.meeting_date)}
      </div>
      <h2 class="mt-2 text-xl font-bold text-slate-900 sm:text-2xl">{meeting.title}</h2>
      <div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-600">
        <span class="inline-flex items-center gap-1.5">
          <Clock class="h-4 w-4 text-slate-400" />
          {meeting.start_time} - {meeting.end_time} น.
          <span class="text-xs text-slate-400">(สายหลัง {meeting.late_after_minutes} นาที)</span>
        </span>
        {#if meeting.location}
          <span class="inline-flex items-center gap-1.5">
            <MapPin class="h-4 w-4 text-slate-400" />
            {meeting.location}
          </span>
        {/if}
      </div>
    </div>

    <div class="flex shrink-0 items-center gap-2">
      <button
        type="button"
        onclick={onedit}
        class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
      >
        <Edit3 class="h-3.5 w-3.5" />
        ตั้งค่านัดประชุม
      </button>
      <button
        type="button"
        onclick={ondelete}
        class="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
        title="ลบการประชุม"
      >
        <Trash2 class="h-3.5 w-3.5" />
      </button>
    </div>
  </div>

  <!-- PIN, OTP & Check-in Toggle -->
  <div class="mt-5 flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 lg:flex-row lg:items-center lg:justify-between">
    <div class="flex flex-wrap items-center gap-4">
      <div>
        <span class="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          สถานะรับเช็คชื่อ
        </span>
        <button
          type="button"
          onclick={ontoggleCheckin}
          class="mt-1 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition {meeting.is_checkin_open ===
          1
            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
            : 'bg-slate-200 text-slate-700 hover:bg-slate-300'}"
        >
          <Power class="h-3.5 w-3.5" />
          {meeting.is_checkin_open === 1 ? "เปิดเช็คชื่ออยู่" : "ปิดรับเช็คชื่อ"}
        </button>
      </div>

      <div class="hidden h-8 w-px bg-slate-200 sm:block"></div>

      <div>
        <span class="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          รหัส PIN ประจำรอบ
        </span>
        <div class="mt-1 flex items-center gap-1.5">
          <span class="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1 font-mono text-sm font-bold tracking-widest text-indigo-700 ring-1 ring-slate-200">
            <KeyRound class="h-3.5 w-3.5 text-indigo-500" />
            {meeting.pin_code ? (showPin ? meeting.pin_code : "••••") : "ไม่ใช้ PIN"}
          </span>
          {#if meeting.pin_code}
            <button
              type="button"
              onclick={() => (showPin = !showPin)}
              class="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200"
              aria-label={showPin ? "ซ่อน PIN" : "แสดง PIN"}
            >
              {#if showPin}
                <EyeOff class="h-4 w-4" />
              {:else}
                <Eye class="h-4 w-4" />
              {/if}
            </button>
          {/if}
        </div>
      </div>

      <div class="hidden h-8 w-px bg-slate-200 sm:block"></div>

      <div>
        <span class="block text-[11px] font-semibold uppercase tracking-wider text-amber-700">
          OTP สำหรับคนมาทีหลัง (15 นาที)
        </span>
        <div class="mt-1 flex items-center gap-2">
          <span class="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-1 font-mono text-sm font-bold tracking-widest text-amber-800 ring-1 ring-amber-200">
            <ShieldAlert class="h-3.5 w-3.5 text-amber-600" />
            {meeting.otp_code || "ยังไม่ได้เจน"}
          </span>
          <button
            type="button"
            disabled={generatingOtp}
            onclick={handleGenerateOtp}
            class="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-700 disabled:opacity-60"
          >
            <RefreshCw class="h-3 w-3 {generatingOtp ? 'animate-spin' : ''}" />
            เจน OTP
          </button>
        </div>
      </div>
    </div>

    <button
      type="button"
      onclick={oncopyLink}
      class="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-100"
    >
      {#if copiedLink}
        <Check class="h-4 w-4 text-emerald-600" />
        คัดลอกลิงก์แล้ว!
      {:else}
        <Copy class="h-4 w-4 text-indigo-600" />
        คัดลอกลิงก์เช็คชื่อ
      {/if}
    </button>
  </div>

  <!-- Discord Webhook & Google Calendar Action Bar -->
  <div class="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-100 bg-indigo-50/40 px-4 py-3">
    <div class="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={sendingDiscord}
        onclick={() => handleSendDiscord("announcement")}
        class="inline-flex items-center gap-1.5 rounded-lg bg-[#5865F2] px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#4752C4] disabled:opacity-60"
      >
        <Bell class="h-3.5 w-3.5" />
        แจ้งเตือนนัดประชุม Discord
      </button>

      <button
        type="button"
        disabled={sendingDiscord}
        onclick={() => handleSendDiscord("summary")}
        class="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-60"
      >
        <Send class="h-3.5 w-3.5" />
        ส่งสรุปประชุมเข้า Discord
      </button>

      <button
        type="button"
        onclick={openWebhookModal}
        class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
        title="ตั้งค่า Discord Webhook URL"
      >
        <Settings2 class="h-3.5 w-3.5" />
        ตั้งค่า Webhook
      </button>
    </div>

    <div class="flex items-center gap-2">
      <button
        type="button"
        disabled={openingGcal}
        onclick={handleOpenGoogleCalendar}
        class="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 shadow-xs transition hover:bg-blue-50"
      >
        <CalendarPlus class="h-3.5 w-3.5" />
        ลง Google Calendar (ดึงเมลสมาชิก)
      </button>
      <a
        href="/api/calendar?meetingId={meeting.id}&format=ics"
        class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
        title="ดาวน์โหลดไฟล์ .ics"
      >
        .ICS
      </a>
    </div>
  </div>
</div>

<Modal
  open={webhookModalOpen}
  title="ตั้งค่า Discord Webhook URL"
  maxWidth="md"
  onclose={() => (webhookModalOpen = false)}
>
  <form onsubmit={handleSaveWebhook} class="space-y-4 text-sm">
    <p class="text-xs leading-relaxed text-slate-600">
      นำลิงก์ Webhook จากช่อง Discord (Server Settings → Integrations → Webhooks) มาวางที่นี่
      เพื่อใช้ส่งแจ้งเตือนนัดประชุมและสรุปผลการประชุม
    </p>
    <div>
      <label for="discord-url" class="mb-1 block font-semibold text-slate-800">
        Discord Webhook URL
      </label>
      <input
        id="discord-url"
        type="url"
        required
        bind:value={webhookUrl}
        placeholder="https://discord.com/api/webhooks/..."
        class="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
      />
    </div>
    <div class="flex justify-end gap-2 border-t border-slate-100 pt-3">
      <button
        type="button"
        onclick={() => (webhookModalOpen = false)}
        class="rounded-xl px-4 py-2 font-semibold text-slate-600 hover:bg-slate-100"
      >
        ยกเลิก
      </button>
      <button
        type="submit"
        disabled={savingWebhook}
        class="rounded-xl bg-[#5865F2] px-5 py-2 font-semibold text-white shadow-sm hover:bg-[#4752C4] disabled:opacity-60"
      >
        {savingWebhook ? "กำลังบันทึก..." : "บันทึก Webhook"}
      </button>
    </div>
  </form>
</Modal>
