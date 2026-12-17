<script lang="ts">
  import { Download, RefreshCw, Search } from "lucide-svelte";
  import StatusBadge from "$lib/components/ui/StatusBadge.svelte";
  import { formatTimeFromIso } from "$lib/date-thai";
  import type { AttendanceStatus, RosterItem } from "$types";

  interface Props {
    meetingId: number;
    roster: RosterItem[];
    onrefresh: () => void;
    onmanualStatus: (memberId: number, status: AttendanceStatus | "clear") => void;
  }

  let { meetingId, roster, onrefresh, onmanualStatus }: Props = $props();

  let rosterFilter = $state<"all" | "checked" | "unchecked" | "leave">("all");
  let rosterSearch = $state("");

  const counts = $derived.by(() => {
    let present = 0;
    let late = 0;
    let leave = 0;
    let unchecked = 0;
    for (const r of roster) {
      if (r.status === "present") present++;
      else if (r.status === "late") late++;
      else if (r.status === "leave") leave++;
      else unchecked++;
    }
    return { present, late, leave, unchecked, total: roster.length };
  });

  const filteredRoster = $derived.by(() => {
    return roster.filter((r) => {
      if (rosterFilter === "checked" && r.status !== "present" && r.status !== "late") return false;
      if (rosterFilter === "unchecked" && r.status !== null && r.status !== "absent") return false;
      if (rosterFilter === "leave" && r.status !== "leave") return false;
      const q = rosterSearch.trim().toLowerCase();
      if (!q) return true;
      return (
        r.nickname.toLowerCase().includes(q) ||
        r.full_name.toLowerCase().includes(q) ||
        r.member_code.toLowerCase().includes(q) ||
        r.department.toLowerCase().includes(q)
      );
    });
  });
</script>

<div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
  <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
    <div>
      <h3 class="text-base font-bold text-slate-900">
        รายชื่อสมาชิกในรอบนี้ ({counts.present + counts.late}/{counts.total} คน)
      </h3>
      <p class="text-xs text-slate-500">
        สมาชิกที่เช็คชื่อเองจะขึ้นอัตโนมัติ หรือประธานกดปรับสถานะด้านขวาได้เลย
      </p>
    </div>

    <div class="flex items-center gap-2">
      <button
        type="button"
        onclick={onrefresh}
        class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
      >
        <RefreshCw class="h-3.5 w-3.5" />
        รีเฟรช
      </button>
      <a
        href="/api/export?type=meeting&meetingId={meetingId}"
        class="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
      >
        <Download class="h-3.5 w-3.5" />
        Export รอบนี้ (CSV)
      </a>
    </div>
  </div>

  <div class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
    <div class="rounded-xl border border-emerald-100 bg-emerald-50/70 p-3">
      <span class="text-xs font-medium text-emerald-700">มาทันเวลา</span>
      <p class="mt-0.5 text-2xl font-bold text-emerald-800">{counts.present}</p>
    </div>
    <div class="rounded-xl border border-amber-100 bg-amber-50/70 p-3">
      <span class="text-xs font-medium text-amber-700">มาสาย</span>
      <p class="mt-0.5 text-2xl font-bold text-amber-800">{counts.late}</p>
    </div>
    <div class="rounded-xl border border-sky-100 bg-sky-50/70 p-3">
      <span class="text-xs font-medium text-sky-700">แจ้งลา</span>
      <p class="mt-0.5 text-2xl font-bold text-sky-800">{counts.leave}</p>
    </div>
    <div class="rounded-xl border border-rose-100 bg-rose-50/70 p-3">
      <span class="text-xs font-medium text-rose-700">ยังไม่เช็คชื่อ / ขาด</span>
      <p class="mt-0.5 text-2xl font-bold text-rose-800">{counts.unchecked}</p>
    </div>
  </div>

  <div class="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
    <div class="flex flex-wrap gap-1.5">
      {#each [
        ["all", `ทั้งหมด (${counts.total})`],
        ["checked", `มา/สาย (${counts.present + counts.late})`],
        ["leave", `ลา (${counts.leave})`],
        ["unchecked", `ยังไม่เช็ค/ขาด (${counts.unchecked})`],
      ] as const as [key, label]}
        <button
          type="button"
          onclick={() => (rosterFilter = key)}
          class="rounded-lg px-3 py-1.5 text-xs font-semibold transition {rosterFilter === key
            ? 'bg-slate-900 text-white'
            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}"
        >
          {label}
        </button>
      {/each}
    </div>

    <div class="relative sm:w-56">
      <Search class="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
      <input
        type="text"
        bind:value={rosterSearch}
        placeholder="ค้นหาชื่อสมาชิก / ฝ่าย..."
        class="w-full rounded-lg border border-slate-200 py-1.5 pl-8 pr-3 text-xs focus:border-indigo-500 focus:outline-none"
      />
    </div>
  </div>

  <div class="mt-4 overflow-x-auto">
    <table class="w-full min-w-[640px] text-left text-sm">
      <thead>
        <tr class="border-b border-slate-200 text-xs font-semibold text-slate-500">
          <th class="pb-2.5 pr-3">รหัส / ชื่อสมาชิก</th>
          <th class="pb-2.5 px-3">ชั้นปี / ฝ่าย</th>
          <th class="pb-2.5 px-3">สถานะ & เวลาเช็คชื่อ</th>
          <th class="pb-2.5 px-3">หมายเหตุ</th>
          <th class="pb-2.5 pl-3 text-right">ปรับสถานะ (ประธาน)</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-100">
        {#each filteredRoster as r (r.member_id)}
          <tr class="hover:bg-slate-50/70">
            <td class="py-3 pr-3">
              <div class="flex items-center gap-2">
                <span class="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold text-slate-600">
                  {r.member_code}
                </span>
                <div>
                  <p class="font-bold text-slate-900">น้อง{r.nickname}</p>
                  <p class="text-xs text-slate-500">{r.full_name}</p>
                </div>
              </div>
            </td>
            <td class="py-3 px-3 text-xs text-slate-600">
              <span class="font-medium text-slate-800">{r.year_level}</span>
              <span class="block text-slate-500">{r.department}</span>
            </td>
            <td class="py-3 px-3">
              <StatusBadge status={r.status} />
              {#if r.checked_in_at && r.status && r.status !== "absent"}
                <span class="mt-0.5 block text-[11px] text-slate-400">
                  {formatTimeFromIso(r.checked_in_at)}
                </span>
              {/if}
            </td>
            <td class="max-w-[160px] py-3 px-3 text-xs text-slate-600">
              {r.note || "-"}
            </td>
            <td class="py-3 pl-3 text-right">
              <div class="inline-flex items-center gap-1">
                {#each [
                  ["present", "มา", "bg-emerald-600 text-white"],
                  ["late", "สาย", "bg-amber-500 text-white"],
                  ["leave", "ลา", "bg-sky-600 text-white"],
                  ["absent", "ขาด", "bg-rose-600 text-white"],
                ] as const as [st, label, activeClass]}
                  {@const active = r.status === st}
                  <button
                    type="button"
                    onclick={() => onmanualStatus(r.member_id, active ? "clear" : st)}
                    class="rounded-md px-2 py-1 text-[11px] font-semibold transition {active
                      ? activeClass
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}"
                  >
                    {label}
                  </button>
                {/each}
              </div>
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</div>
