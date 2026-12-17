import { json } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import { getDb } from "$lib/server/db";
import {
  buildMeetingAnnouncementEmbed,
  buildMeetingSummaryEmbed,
  sendDiscordWebhook,
} from "$lib/server/discord";
import { logError, logInfo } from "$lib/logger";

export const GET: RequestHandler = async () => {
  try {
    const db = getDb();
    const row = db
      .prepare("SELECT value FROM app_settings WHERE key = 'discord_webhook_url'")
      .get();
    return json({ webhook_url: String(row?.value ?? "") });
  } catch (error) {
    logError("API:GET /api/discord", "Failed to read discord webhook URL", error);
    return json({ error: "ไม่สามารถอ่านค่า Discord Webhook ได้" }, { status: 500 });
  }
};

export const POST: RequestHandler = async ({ request }) => {
  try {
    const db = getDb();
    const body = await request.json();
    const action = String(body.action ?? "send");

    if (action === "save_url") {
      const url = String(body.webhook_url ?? "").trim();
      db.prepare(
        "INSERT OR REPLACE INTO app_settings (key, value) VALUES ('discord_webhook_url', ?)"
      ).run(url);
      logInfo("API:POST /api/discord", "Updated Discord webhook URL");
      return json({ message: "บันทึก Discord Webhook URL เรียบร้อยแล้ว" });
    }

    const meetingId = Number(body.meeting_id);
    const type = body.type === "summary" ? "summary" : "announcement";

    const urlRow = db
      .prepare("SELECT value FROM app_settings WHERE key = 'discord_webhook_url'")
      .get();
    const webhookUrl = String(body.webhook_url ?? urlRow?.value ?? "").trim();

    if (!webhookUrl) {
      return json(
        { error: "กรุณาตั้งค่า Discord Webhook URL ก่อนส่งแจ้งเตือน" },
        { status: 400 }
      );
    }

    const meeting = db.prepare("SELECT * FROM meetings WHERE id = ?").get(meetingId);
    if (!meeting) {
      return json({ error: "ไม่พบข้อมูลการประชุมนี้" }, { status: 404 });
    }

    let embed;
    if (type === "summary") {
      const countsRow = db
        .prepare(
          `SELECT
            COALESCE(SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END), 0) AS present_cnt,
            COALESCE(SUM(CASE WHEN status = 'late' THEN 1 ELSE 0 END), 0) AS late_cnt,
            COALESCE(SUM(CASE WHEN status = 'leave' THEN 1 ELSE 0 END), 0) AS leave_cnt
          FROM attendances WHERE meeting_id = ?`
        )
        .get(meetingId);
      const totalRow = db
        .prepare("SELECT COUNT(*) as cnt FROM members WHERE active = 1")
        .get();

      embed = buildMeetingSummaryEmbed(
        {
          title: String(meeting.title),
          meeting_date: String(meeting.meeting_date),
          summary: String(meeting.summary ?? ""),
          action_items: String(meeting.action_items ?? ""),
          recorder_name: String(meeting.recorder_name ?? ""),
        },
        {
          present: Number(countsRow?.present_cnt ?? 0),
          late: Number(countsRow?.late_cnt ?? 0),
          leave: Number(countsRow?.leave_cnt ?? 0),
          total: Number(totalRow?.cnt ?? 0),
        }
      );
    } else {
      embed = buildMeetingAnnouncementEmbed({
        title: String(meeting.title),
        meeting_date: String(meeting.meeting_date),
        start_time: String(meeting.start_time),
        end_time: String(meeting.end_time),
        location: String(meeting.location ?? ""),
        agenda: String(meeting.agenda ?? ""),
        pin_code: String(meeting.pin_code ?? ""),
        otp_code: String(meeting.otp_code ?? ""),
      });
    }

    const result = await sendDiscordWebhook(webhookUrl, embed);
    if (!result.ok) {
      return json({ error: result.error ?? "ส่ง Discord ไม่สำเร็จ" }, { status: 502 });
    }

    return json({
      message:
        type === "summary"
          ? "ส่งสรุปผลการประชุมเข้า Discord เรียบร้อยแล้ว!"
          : "ส่งแจ้งเตือนนัดประชุมเข้า Discord เรียบร้อยแล้ว!",
    });
  } catch (error) {
    logError("API:POST /api/discord", "Failed to send Discord notification", error);
    return json({ error: "เกิดข้อผิดพลาดในการส่ง Discord" }, { status: 500 });
  }
};
