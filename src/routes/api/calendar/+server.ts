import { json } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import { getDb } from "$lib/server/db";
import { logError, logInfo } from "$lib/logger";

function toGoogleDateTime(dateStr: string, timeStr: string): string {
  // Format: YYYYMMDDTHHMMSS (local time)
  const d = dateStr.replace(/-/g, "");
  const t = timeStr.replace(/:/g, "").padEnd(4, "0") + "00";
  return `${d}T${t}`;
}

export const GET: RequestHandler = async ({ url }) => {
  try {
    const meetingId = Number(url.searchParams.get("meetingId"));
    const format = url.searchParams.get("format") ?? "url";
    const db = getDb();

    const meeting = db.prepare("SELECT * FROM meetings WHERE id = ?").get(meetingId);
    if (!meeting) {
      return json({ error: "ไม่พบข้อมูลการประชุมนี้" }, { status: 404 });
    }

    const members = db
      .prepare("SELECT email, nickname, full_name FROM members WHERE active = 1 AND email != ''")
      .all() as Array<{ email: string; nickname: string; full_name: string }>;

    const emails = members.map((m) => m.email.trim()).filter(Boolean);
    const startDt = toGoogleDateTime(String(meeting.meeting_date), String(meeting.start_time));
    const endDt = toGoogleDateTime(String(meeting.meeting_date), String(meeting.end_time));
    const details = String(meeting.agenda ?? "").replace(/<[^>]+>/g, "").trim();

    if (format === "ics") {
      const attendees = emails
        .map((email) => `ATTENDEE;CN=${email};RSVP=TRUE:mailto:${email}`)
        .join("\r\n");

      const ics = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//MeetingCheck//TH",
        "BEGIN:VEVENT",
        `UID:meeting-${meetingId}@meetingcheck.local`,
        `DTSTART;TZID=Asia/Bangkok:${startDt}`,
        `DTEND;TZID=Asia/Bangkok:${endDt}`,
        `SUMMARY:${String(meeting.title)}`,
        `LOCATION:${String(meeting.location ?? "")}`,
        `DESCRIPTION:${details.replace(/\r?\n/g, "\\n")}`,
        attendees,
        "END:VEVENT",
        "END:VCALENDAR",
      ]
        .filter(Boolean)
        .join("\r\n");

      return new Response(ics, {
        headers: {
          "Content-Type": "text/calendar; charset=utf-8",
          "Content-Disposition": `attachment; filename="meeting_${meetingId}.ics"`,
        },
      });
    }

    const gcalUrl = new URL("https://calendar.google.com/calendar/render");
    gcalUrl.searchParams.set("action", "TEMPLATE");
    gcalUrl.searchParams.set("text", String(meeting.title));
    gcalUrl.searchParams.set("dates", `${startDt}/${endDt}`);
    gcalUrl.searchParams.set("ctz", "Asia/Bangkok");
    if (meeting.location) gcalUrl.searchParams.set("location", String(meeting.location));
    if (details) gcalUrl.searchParams.set("details", details);
    if (emails.length > 0) gcalUrl.searchParams.set("add", emails.join(","));

    logInfo("API:GET /api/calendar", `Generated Google Calendar URL for meeting #${meetingId} with ${emails.length} member emails`);

    return json({
      google_calendar_url: gcalUrl.toString(),
      attendee_count: emails.length,
      emails,
    });
  } catch (error) {
    logError("API:GET /api/calendar", "Failed to generate Google Calendar event", error);
    return json({ error: "ไม่สามารถสร้างลิงก์ Google Calendar ได้" }, { status: 500 });
  }
};
