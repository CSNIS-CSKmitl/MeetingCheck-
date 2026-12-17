<script lang="ts">
  import {
    Bell,
    Calendar as CalendarIcon,
    CalendarPlus,
    Check,
    Clock,
    Copy,
    Edit3,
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

<div class="rounded-xl border border-white/[0.08] bg-zinc-900/50 p-5 sm:p-6">
  <div class="flex flex-col gap-4 border-b border-white/[0.06] pb-5 sm:flex-row sm:items-start sm:justify-between">
    <div>
      <div class="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400">
        <CalendarIcon class="h-3.5 w-3.5 text-zinc-500" />
        {formatThaiDateFull(meeting.meeting_date)}
      </div>
      <h2 class="mt-1.5 text-lg font-semibold tracking-tight text-zinc-100 sm:text-xl">{meeting.title}</h2>
      <div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400">
        <span class="inline-flex items-center gap-1.5 tabular-nums">
          <Clock class="h-3.5 w-3.5 text-zinc-500" />
          {meeting.start_time} - {meeting.end_time} น.
          <span class="text-zinc-500">(สายหลัง {meeting.late_after_minutes} นาที)</span>
        </span>
        {#if meeting.location}
          <span class="inline-flex items-center gap-1.5">
            <MapPin class="h-3.5 w-3.5 text-zinc-500" />
            {meeting.location}
          </span>
        {/if}
      </div>
    </div>

    <div class="flex shrink-0 items-center gap-2">
      <button
        type="button"
        onclick={onedit}
        class="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800"
      >
        <Edit3 class="h-3.5 w-3.5 text-zinc-400" />
        ตั้งค่า
      </button>
      <button
        type="button"
        onclick={ondelete}
        class="inline-flex items-center gap-1 rounded-lg border border-rose-500/20 bg-rose-500/10 p-1.5 text-xs text-rose-400 transition hover:bg-rose-500/20"
        title="ลบการประชุม"
      >
        <Trash2 class="h-3.5 w-3.5" />
      </button>
    </div>
  </div>

  <!-- OTP & Check-in Toggle -->
  <div class="mt-5 flex flex-col gap-4 rounded-lg border border-white/[0.06] bg-zinc-950/60 p-4 lg:flex-row lg:items-center lg:justify-between">
    <div class="flex flex-wrap items-center gap-5">
      <div>
        <span class="block text-[11px] font-medium text-zinc-500">สถานะเช็คชื่อ</span>
        <button
          type="button"
          onclick={ontoggleCheckin}
          class="mt-1.5 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition {meeting.is_checkin_open ===
          1
            ? 'border border-emerald-500/30 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
            : 'border border-white/10 bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'}"
        >
          <Power class="h-3.5 w-3.5" />
          {meeting.is_checkin_open === 1 ? "เปิดเช็คชื่ออยู่" : "ปิดรับเช็คชื่อ"}
        </button>
      </div>

      <div class="hidden h-8 w-px bg-white/[0.08] sm:block"></div>

      <div>
        <span class="block text-[11px] font-medium text-zinc-500">รหัส OTP เช็คชื่อ (ใช้ได้ 15 นาที)</span>
        <div class="mt-1.5 flex items-center gap-2">
          <span class="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-1 font-mono text-sm font-semibold tracking-widest text-amber-300 tabular-nums">
            <ShieldAlert class="h-3.5 w-3.5 text-amber-400" />
            {meeting.otp_code || "ยังไม่ได้เจน"}
          </span>
          <button
            type="button"
            disabled={generatingOtp}
            onclick={handleGenerateOtp}
            class="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-white disabled:opacity-50"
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
      class="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800"
    >
      {#if copiedLink}
        <Check class="h-3.5 w-3.5 text-emerald-400" />
        คัดลอกลิงก์แล้ว
      {:else}
        <Copy class="h-3.5 w-3.5 text-zinc-400" />
        คัดลอกลิงก์เช็คชื่อ
      {/if}
    </button>
  </div>

  <!-- Discord Webhook & Google Calendar Action Bar -->
  <div class="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
    <div class="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        disabled={sendingDiscord}
        onclick={() => handleSendDiscord("announcement")}
        class="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800 disabled:opacity-50"
      >
        <Bell class="h-3.5 w-3.5 text-indigo-400" />
        แจ้งเตือน Discord
      </button>

      <button
        type="button"
        disabled={sendingDiscord}
        onclick={() => handleSendDiscord("summary")}
        class="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800 disabled:opacity-50"
      >
        <Send class="h-3.5 w-3.5 text-emerald-400" />
        ส่งสรุป Discord
      </button>

      <button
        type="button"
        onclick={openWebhookModal}
        class="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-200"
        title="ตั้งค่า Discord Webhook URL"
      >
        <Settings2 class="h-3.5 w-3.5" />
        Webhook
      </button>
    </div>

    <div class="flex items-center gap-1.5">
      <button
        type="button"
        disabled={openingGcal}
        onclick={handleOpenGoogleCalendar}
        class="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800"
      >
        <CalendarPlus class="h-3.5 w-3.5 text-sky-400" />
        Google Calendar
      </button>
      <a
        href="/api/calendar?meetingId={meeting.id}&format=ics"
        class="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-200"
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
    <p class="text-xs leading-relaxed text-zinc-400">
      นำลิงก์ Webhook จากช่อง Discord (Server Settings → Integrations → Webhooks) มาวางที่นี่
      เพื่อใช้ส่งแจ้งเตือนนัดประชุมและสรุปผลการประชุม
    </p>
    <div>
      <label for="discord-url" class="mb-1.5 block text-xs font-medium text-zinc-300">
        Discord Webhook URL
      </label>
      <input
        id="discord-url"
        type="url"
        required
        bind:value={webhookUrl}
        placeholder="https://discord.com/api/webhooks/..."
        class="w-full rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
      />
    </div>
    <div class="flex justify-end gap-2 border-t border-white/[0.08] pt-3">
      <button
        type="button"
        onclick={() => (webhookModalOpen = false)}
        class="rounded-lg px-3.5 py-2 text-xs font-medium text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
      >
        ยกเลิก
      </button>
      <button
        type="submit"
        disabled={savingWebhook}
        class="rounded-lg bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-white disabled:opacity-50"
      >
        {savingWebhook ? "กำลังบันทึก..." : "บันทึก Webhook"}
      </button>
    </div>
  </form>
</Modal>
