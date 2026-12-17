import { logError, logInfo } from "$lib/logger";

function stripHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<\/li>/gi, "\n")
    .replace(/<li>/gi, "• ")
    .replace(/<[^>]+>/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export interface DiscordEmbedPayload {
  title: string;
  description?: string;
  color?: number;
  fields?: Array<{ name: string; value: string; inline?: boolean }>;
  footer?: { text: string };
  timestamp?: string;
}

export async function sendDiscordWebhook(
  webhookUrl: string,
  embed: DiscordEmbedPayload
): Promise<{ ok: boolean; error?: string }> {
  if (!webhookUrl || !webhookUrl.startsWith("https://discord.com/api/webhooks/")) {
    return { ok: false, error: "URL ของ Discord Webhook ไม่ถูกต้อง" };
  }

  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "MeetingCheck Bot",
        embeds: [
          {
            ...embed,
            timestamp: embed.timestamp ?? new Date().toISOString(),
          },
        ],
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      logError("DiscordWebhook", `Discord API returned ${res.status}`, text);
      return { ok: false, error: `Discord ตอบกลับสถานะ ${res.status}` };
    }

    logInfo("DiscordWebhook", `Sent Discord notification: ${embed.title}`);
    return { ok: true };
  } catch (error) {
    logError("DiscordWebhook", "Failed to send Discord webhook", error);
    return { ok: false, error: "ไม่สามารถเชื่อมต่อ Discord Webhook ได้" };
  }
}

export function buildMeetingAnnouncementEmbed(meeting: {
  title: string;
  meeting_date: string;
  start_time: string;
  end_time: string;
  location: string;
  agenda: string;
  pin_code: string;
  otp_code: string;
}): DiscordEmbedPayload {
  const fields: Array<{ name: string; value: string; inline?: boolean }> = [
    { name: "📅 วันที่", value: meeting.meeting_date, inline: true },
    { name: "⏰ เวลา", value: `${meeting.start_time} - ${meeting.end_time} น.`, inline: true },
    { name: "📍 สถานที่", value: meeting.location || "ไม่ระบุ", inline: false },
  ];

  if (meeting.pin_code) {
    fields.push({ name: "🔑 PIN เช็คชื่อ", value: `\`${meeting.pin_code}\``, inline: true });
  }
  if (meeting.otp_code) {
    fields.push({ name: "⏱️ OTP (มาทีหลัง)", value: `\`${meeting.otp_code}\``, inline: true });
  }
  if (meeting.agenda) {
    fields.push({
      name: "📋 วาระการประชุม",
      value: stripHtml(meeting.agenda).slice(0, 1000) || "-",
      inline: false,
    });
  }

  return {
    title: `📢 แจ้งเตือนการประชุม: ${meeting.title}`,
    description: "ขอเชิญสมาชิกทุกท่านเข้าร่วมประชุมตามวันและเวลาดังกล่าว",
    color: 0x4f46e5,
    fields,
    footer: { text: "MeetingCheck Notification" },
  };
}

export function buildMeetingSummaryEmbed(
  meeting: {
    title: string;
    meeting_date: string;
    summary: string;
    action_items: string;
    recorder_name: string;
  },
  counts: { present: number; late: number; leave: number; total: number }
): DiscordEmbedPayload {
  const fields: Array<{ name: string; value: string; inline?: boolean }> = [
    {
      name: "👥 สรุปผู้เข้าร่วม",
      value: `มา ${counts.present} | สาย ${counts.late} | ลา ${counts.leave} (จากทั้งหมด ${counts.total} คน)`,
      inline: false,
    },
    {
      name: "📝 สรุปมติที่ประชุม",
      value: stripHtml(meeting.summary).slice(0, 1000) || "ไม่ได้ระบุ",
      inline: false,
    },
  ];

  if (meeting.action_items) {
    fields.push({
      name: "✅ งานที่มอบหมาย (Action Items)",
      value: stripHtml(meeting.action_items).slice(0, 1000),
      inline: false,
    });
  }

  return {
    title: `📄 สรุปบันทึกการประชุม: ${meeting.title}`,
    description: `วันที่ ${meeting.meeting_date} • ผู้จดบันทึก: ${meeting.recorder_name || "ประธาน"}`,
    color: 0x059669,
    fields,
    footer: { text: "MeetingCheck Minutes Archive" },
  };
}
