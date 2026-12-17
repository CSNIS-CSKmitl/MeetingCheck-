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

<div class="rounded-xl border border-white/[0.08] bg-zinc-900/50 p-5 sm:p-6">
  <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
    <div>
      <h3 class="text-base font-semibold tracking-tight text-zinc-100">
        รายชื่อผู้เข้าร่วม <span class="font-normal tabular-nums text-zinc-400">({counts.present + counts.late}/{counts.total})</span>
      </h3>
      <p class="mt-0.5 text-xs text-zinc-500">
        อัปเดตอัตโนมัติเมื่อสมาชิกเช็คชื่อ หรือกดปรับสถานะด้านขวา
      </p>
    </div>

    <div class="flex items-center gap-2">
      <button
        type="button"
        onclick={onrefresh}
        class="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-zinc-100"
      >
        <RefreshCw class="h-3.5 w-3.5" />
        รีเฟรช
      </button>
      <a
        href="/api/export?type=meeting&meetingId={meetingId}"
        class="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800"
      >
        <Download class="h-3.5 w-3.5 text-emerald-400" />
        Export CSV
      </a>
    </div>
  </div>

  <div class="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
    <div class="rounded-lg border border-white/[0.06] bg-zinc-950/60 p-3">
      <span class="text-[11px] font-medium text-zinc-500">มาทันเวลา</span>
      <p class="mt-1 text-xl font-semibold tabular-nums text-emerald-400">{counts.present}</p>
    </div>
    <div class="rounded-lg border border-white/[0.06] bg-zinc-950/60 p-3">
      <span class="text-[11px] font-medium text-zinc-500">มาสาย</span>
      <p class="mt-1 text-xl font-semibold tabular-nums text-amber-400">{counts.late}</p>
    </div>
    <div class="rounded-lg border border-white/[0.06] bg-zinc-950/60 p-3">
      <span class="text-[11px] font-medium text-zinc-500">แจ้งลา</span>
      <p class="mt-1 text-xl font-semibold tabular-nums text-sky-400">{counts.leave}</p>
    </div>
    <div class="rounded-lg border border-white/[0.06] bg-zinc-950/60 p-3">
      <span class="text-[11px] font-medium text-zinc-500">ยังไม่เช็ค / ขาด</span>
      <p class="mt-1 text-xl font-semibold tabular-nums text-rose-400">{counts.unchecked}</p>
    </div>
  </div>

  <div class="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
    <div class="flex flex-wrap gap-1">
      {#each [
        ["all", `ทั้งหมด (${counts.total})`],
        ["checked", `มา/สาย (${counts.present + counts.late})`],
        ["leave", `ลา (${counts.leave})`],
        ["unchecked", `ยังไม่เช็ค/ขาด (${counts.unchecked})`],
      ] as const as [key, label]}
        <button
          type="button"
          onclick={() => (rosterFilter = key)}
          class="rounded-lg px-2.5 py-1.5 text-xs font-medium transition {rosterFilter === key
            ? 'bg-zinc-100 text-zinc-950'
            : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'}"
        >
          {label}
        </button>
      {/each}
    </div>

    <div class="relative sm:w-56">
      <Search class="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
      <input
        type="text"
        bind:value={rosterSearch}
        placeholder="ค้นหาชื่อ / ฝ่าย..."
        class="w-full rounded-lg border border-white/10 bg-zinc-950 py-1.5 pl-8 pr-3 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
      />
    </div>
  </div>

  <div class="mt-4 overflow-x-auto">
    <table class="w-full min-w-[640px] text-left text-sm">
      <thead>
        <tr class="border-b border-white/[0.08] text-[11px] font-medium uppercase tracking-wider text-zinc-500">
          <th class="pb-2.5 pr-3">สมาชิก</th>
          <th class="pb-2.5 px-3">ชั้นปี / ฝ่าย</th>
          <th class="pb-2.5 px-3">สถานะ</th>
          <th class="pb-2.5 px-3">หมายเหตุ</th>
          <th class="pb-2.5 pl-3 text-right">ปรับสถานะ</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-white/[0.05]">
        {#each filteredRoster as r (r.member_id)}
          <tr class="transition hover:bg-white/[0.02]">
            <td class="py-3 pr-3">
              <div class="flex items-center gap-2.5">
                <span class="rounded border border-white/[0.08] bg-zinc-950 px-1.5 py-0.5 font-mono text-[11px] text-zinc-400">
                  {r.member_code}
                </span>
                <div>
                  <p class="font-medium text-zinc-100">น้อง{r.nickname}</p>
                  <p class="text-xs text-zinc-500">{r.full_name}</p>
                </div>
              </div>
            </td>
            <td class="py-3 px-3 text-xs text-zinc-400">
              <span class="font-medium text-zinc-300">{r.year_level}</span>
              <span class="block text-zinc-500">{r.department}</span>
            </td>
            <td class="py-3 px-3">
              <StatusBadge status={r.status} />
              {#if r.checked_in_at && r.status && r.status !== "absent"}
                <span class="mt-0.5 block font-mono text-[11px] text-zinc-500">
                  {formatTimeFromIso(r.checked_in_at)}
                </span>
              {/if}
            </td>
            <td class="max-w-[160px] py-3 px-3 text-xs text-zinc-400">
              {r.note || "—"}
            </td>
            <td class="py-3 pl-3 text-right">
              <div class="inline-flex items-center gap-1">
                {#each [
                  ["present", "มา", "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"],
                  ["late", "สาย", "bg-amber-500/20 text-amber-300 border-amber-500/30"],
                  ["leave", "ลา", "bg-sky-500/20 text-sky-300 border-sky-500/30"],
                  ["absent", "ขาด", "bg-rose-500/20 text-rose-300 border-rose-500/30"],
                ] as const as [st, label, activeClass]}
                  {@const active = r.status === st}
                  <button
                    type="button"
                    onclick={() => onmanualStatus(r.member_id, active ? "clear" : st)}
                    class="rounded-md border px-2 py-1 text-[11px] font-medium transition {active
                      ? activeClass
                      : 'border-white/[0.06] bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'}"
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
