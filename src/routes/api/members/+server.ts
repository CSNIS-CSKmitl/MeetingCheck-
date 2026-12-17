import { json } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import { env } from "$env/dynamic/private";
import { getDb, type SqliteDatabase } from "$lib/server/db";
import { logError, logInfo, logWarn } from "$lib/logger";

function getPbUrl(): string {
  return env.POCKETBASE_URL || process.env.POCKETBASE_URL || "http://127.0.0.1:8090";
}

function getBangkokDateString(): string {
  const bangkok = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return bangkok.toISOString().slice(0, 10);
}

function generateNextMemberCode(db: SqliteDatabase): string {
  const rows = db
    .prepare("SELECT member_code FROM members")
    .all() as Array<{ member_code: string }>;
  let maxNum = 0;
  for (const r of rows) {
    const match = /^N(\d+)$/i.exec(r.member_code);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `N${String(maxNum + 1).padStart(3, "0")}`;
}

export const GET: RequestHandler = async ({ locals }) => {
  try {
    const db = getDb();
    const today = getBangkokDateString();

    // Sync real users from PocketBase if available
    try {
      const headers: Record<string, string> = {};
      if (locals.pbToken) {
        headers["Authorization"] = `Bearer ${locals.pbToken}`;
      }
      const pbRes = await fetch(
        `${getPbUrl()}/api/collections/users/records?perPage=500&expand=user_type`,
        { headers }
      );
      if (pbRes.ok) {
        const pbData = (await pbRes.json()) as {
          items?: Array<Record<string, unknown>>;
        };
        const items = pbData.items ?? [];
        const upsertStmt = db.prepare(`
          INSERT INTO members (member_code, full_name, nickname, email, year_level, department, active, created_at)
          VALUES (?, ?, ?, ?, ?, ?, 1, ?)
          ON CONFLICT(member_code) DO UPDATE SET
            full_name = excluded.full_name,
            email = excluded.email,
            department = excluded.department
        `);
        const isCsnisMember = (u: Record<string, unknown>): boolean => {
          const expand = u.expand as Record<string, unknown> | undefined;
          const rawExpand = expand?.user_type;
          const extractType = (item: unknown): string => {
            if (!item || typeof item !== "object") return "";
            const obj = item as Record<string, unknown>;
            return String(obj.type ?? obj.name ?? obj.title ?? obj.role ?? "").trim().toLowerCase();
          };
          const expandedTypes: string[] = Array.isArray(rawExpand)
            ? rawExpand.map(extractType)
            : rawExpand && typeof rawExpand === "object"
              ? [extractType(rawExpand)]
              : [];
          const rawField = u.user_type;
          const fieldIds: string[] = Array.isArray(rawField)
            ? rawField.map((v) => String(v).trim().toLowerCase())
            : [String(rawField ?? "").trim().toLowerCase()];
          return [...expandedTypes, ...fieldIds].some(
            (v) => v === "csnis_member" || v === "csnis member"
          );
        };

        const syncedCodes: string[] = [];
        const now = new Date().toISOString();
        for (const u of items) {
          if (!isCsnisMember(u)) continue;
          const email = String(u.email ?? "").trim();
          const name = String(u.name ?? u.username ?? email).trim();
          const code = String(u.username ?? u.id ?? "").slice(0, 12).toUpperCase();
          if (!code || !name) continue;
          const nickname = name.split(" ")[0] || name;
          upsertStmt.run(code, name, nickname, email, "สมาชิก", "CSNIS", now);
          syncedCodes.push(code);
        }
        if (syncedCodes.length > 0) {
          const placeholders = syncedCodes.map(() => "?").join(", ");
          db.prepare(`UPDATE members SET active = 0 WHERE member_code NOT IN (${placeholders})`).run(
            ...syncedCodes
          );
          db.prepare(`UPDATE members SET active = 1 WHERE member_code IN (${placeholders})`).run(
            ...syncedCodes
          );
        } else {
          db.prepare(`UPDATE members SET active = 0`).run();
          const uniqueTypes = new Set<string>();
          for (const u of items) {
            const rawExpand = (u.expand as Record<string, unknown> | undefined)?.user_type;
            const arr = Array.isArray(rawExpand) ? rawExpand : rawExpand ? [rawExpand] : [];
            for (const t of arr) {
              if (t && typeof t === "object") {
                uniqueTypes.add(String((t as Record<string, unknown>).type ?? ""));
              }
            }
          }
          logInfo(
            "API:GET /api/members",
            `0 matched out of ${items.length} PB users; unique user_type.type=${JSON.stringify([...uniqueTypes])}`
          );
        }
        logInfo("API:GET /api/members", `Synced ${syncedCodes.length} Csnis_member users from PocketBase`);
      }
    } catch (pbErr) {
      logWarn("API:GET /api/members", "Could not sync users from PocketBase, using local DB", pbErr);
    }

    const members = db
      .prepare(
        `SELECT id, member_code, full_name, nickname, year_level, department, active, created_at
         FROM members
         WHERE active = 1
         ORDER BY member_code ASC`
      )
      .all();

    const countedMeetings = db
      .prepare(
        `SELECT id FROM meetings
         WHERE meeting_date <= ?
            OR id IN (SELECT DISTINCT meeting_id FROM attendances)`
      )
      .all(today) as Array<{ id: number }>;

    const countedIds = new Set(countedMeetings.map((m) => Number(m.id)));
    const totalMeetings = countedIds.size;

    const allAttendances = db
      .prepare(`SELECT meeting_id, member_id, status FROM attendances`)
      .all() as Array<{ meeting_id: number; member_id: number; status: string }>;

    const statsByMember = new Map<
      number,
      { present: number; late: number; leave: number; explicitAbsent: number; recordedMeetings: Set<number> }
    >();

    for (const row of allAttendances) {
      const mId = Number(row.meeting_id);
      if (!countedIds.has(mId)) continue;
      const memId = Number(row.member_id);
      if (!statsByMember.has(memId)) {
        statsByMember.set(memId, {
          present: 0,
          late: 0,
          leave: 0,
          explicitAbsent: 0,
          recordedMeetings: new Set(),
        });
      }
      const st = statsByMember.get(memId)!;
      st.recordedMeetings.add(mId);
      if (row.status === "present") st.present++;
      else if (row.status === "late") st.late++;
      else if (row.status === "leave") st.leave++;
      else if (row.status === "absent") st.explicitAbsent++;
    }

    const memberStats = members.map((m) => {
      const id = Number(m.id);
      const st = statsByMember.get(id);
      const present_count = st?.present ?? 0;
      const late_count = st?.late ?? 0;
      const leave_count = st?.leave ?? 0;
      const unrecorded = totalMeetings - (st?.recordedMeetings.size ?? 0);
      const absent_count = (st?.explicitAbsent ?? 0) + Math.max(0, unrecorded);
      const attended = present_count + late_count;
      const attendance_rate =
        totalMeetings > 0 ? Math.round((attended / totalMeetings) * 100) : 0;

      return {
        ...m,
        id,
        present_count,
        late_count,
        leave_count,
        absent_count,
        total_meetings: totalMeetings,
        attendance_rate,
      };
    });

    return json({ members: memberStats, total_meetings: totalMeetings });
  } catch (error) {
    logError("API:GET /api/members", "Failed to fetch members", error);
    return json({ error: "ไม่สามารถดึงข้อมูลรายชื่อสมาชิกได้" }, { status: 500 });
  }
};

export const POST: RequestHandler = async ({ request }) => {
  try {
    const db = getDb();
    const body = await request.json();
    const now = new Date().toISOString();

    if (Array.isArray(body.members)) {
      const insertStmt = db.prepare(`
        INSERT INTO members (member_code, full_name, nickname, year_level, department, active, created_at)
        VALUES (?, ?, ?, ?, ?, 1, ?)
      `);

      let added = 0;
      for (const item of body.members) {
        const fullName = String(item.full_name ?? "").trim();
        const nickname = String(item.nickname ?? "").trim();
        if (!fullName || !nickname) continue;

        let code = String(item.member_code ?? "").trim().toUpperCase();
        if (!code) {
          code = generateNextMemberCode(db);
        }
        const year = String(item.year_level ?? "ปี 1").trim() || "ปี 1";
        const dept = String(item.department ?? "ทั่วไป").trim() || "ทั่วไป";

        try {
          insertStmt.run(code, fullName, nickname, year, dept, now);
          added++;
        } catch (err) {
          logWarn("API:POST /api/members", `Skipped duplicate/invalid member in bulk import: ${code}`, err);
        }
      }

      logInfo("API:POST /api/members", `Bulk imported ${added} members`);
      return json({ message: `เพิ่มรายชื่อสำเร็จ ${added} คน`, added });
    }

    const fullName = String(body.full_name ?? "").trim();
    const nickname = String(body.nickname ?? "").trim();
    const yearLevel = String(body.year_level ?? "ปี 1").trim() || "ปี 1";
    const department = String(body.department ?? "ทั่วไป").trim() || "ทั่วไป";
    let memberCode = String(body.member_code ?? "").trim().toUpperCase();

    if (!fullName || !nickname) {
      return json(
        { error: "กรุณากรอกชื่อ-นามสกุล และชื่อเล่นของสมาชิก" },
        { status: 400 }
      );
    }

    if (!memberCode) {
      memberCode = generateNextMemberCode(db);
    }

    const existing = db
      .prepare("SELECT id, active FROM members WHERE UPPER(member_code) = ?")
      .get(memberCode);

    if (existing) {
      if (Number(existing.active) === 0) {
        db.prepare(
          `UPDATE members
           SET full_name = ?, nickname = ?, year_level = ?, department = ?, active = 1
           WHERE id = ?`
        ).run(fullName, nickname, yearLevel, department, Number(existing.id));
        logInfo("API:POST /api/members", `Reactivated member ${memberCode}`);
        return json({ message: "เพิ่มข้อมูลสมาชิกเรียบร้อยแล้ว", id: Number(existing.id) });
      }
      return json(
        { error: `รหัสสมาชิก "${memberCode}" มีอยู่ในระบบแล้ว` },
        { status: 409 }
      );
    }

    const result = db
      .prepare(
        `INSERT INTO members (member_code, full_name, nickname, year_level, department, active, created_at)
         VALUES (?, ?, ?, ?, ?, 1, ?)`
      )
      .run(memberCode, fullName, nickname, yearLevel, department, now);

    const newId = Number(result.lastInsertRowid);
    logInfo("API:POST /api/members", `Created member #${newId} (${memberCode})`);

    return json({
      message: "เพิ่มรายชื่อสมาชิกเรียบร้อยแล้ว",
      id: newId,
      member_code: memberCode,
    });
  } catch (error) {
    logError("API:POST /api/members", "Failed to create member", error);
    return json({ error: "ไม่สามารถเพิ่มข้อมูลสมาชิกได้" }, { status: 500 });
  }
};
