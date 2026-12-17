<script lang="ts">
  import { onMount } from "svelte";
  import {
    Award,
    BarChart3,
    CalendarCheck,
    Download,
    Edit3,
    ListPlus,
    Search,
    Trash2,
    UserPlus,
    Users,
    X,
  } from "lucide-svelte";
  import SkeletonLoader from "./SkeletonLoader.svelte";
  import { toast } from "$lib/stores/toast";
  import { logError } from "$lib/logger";
  import type { MemberStat } from "$types";

  const DEFAULT_DEPARTMENTS = [
    "ฝ่ายกิจกรรม",
    "ฝ่ายประชาสัมพันธ์",
    "ฝ่ายสถานที่",
    "ฝ่ายสวัสดิการ",
    "ฝ่ายวิชาการ",
    "ฝ่ายโสตทัศนูปกรณ์",
    "ทั่วไป",
  ];
  const YEAR_OPTIONS = ["ปี 1", "ปี 2", "ปี 3", "ปี 4"];

  let members = $state<MemberStat[]>([]);
  let totalMeetings = $state(0);
  let loading = $state(true);

  let search = $state("");
  let deptFilter = $state("all");
  let yearFilter = $state("all");
  let sortBy = $state<"code" | "rate_desc" | "rate_asc">("code");

  let modalOpen = $state(false);
  let editingMember = $state<MemberStat | null>(null);
  let formCode = $state("");
  let formFullName = $state("");
  let formNickname = $state("");
  let formYear = $state("ปี 1");
  let formDept = $state("ฝ่ายกิจกรรม");
  let formError = $state("");
  let saving = $state(false);

  let bulkOpen = $state(false);
  let bulkText = $state("");
  let bulkSaving = $state(false);

  async function loadMembers() {
    try {
      const res = await fetch("/api/members");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      members = data.members ?? [];
      totalMeetings = data.total_meetings ?? 0;
    } catch (err) {
      logError("MembersManagerView:loadMembers", "Failed to load members", err);
      toast.error("ไม่สามารถโหลดข้อมูลรายชื่อสมาชิกได้");
    } finally {
      loading = false;
    }
  }

  onMount(() => {
    loadMembers();
  });

  const departments = $derived.by(() => {
    const set = new Set<string>(DEFAULT_DEPARTMENTS);
    for (const m of members) {
      if (m.department) set.add(m.department);
    }
    return Array.from(set);
  });

  const filteredMembers = $derived.by(() => {
    const q = search.trim().toLowerCase();
    const list = members.filter((m) => {
      if (deptFilter !== "all" && m.department !== deptFilter) return false;
      if (yearFilter !== "all" && m.year_level !== yearFilter) return false;
      if (!q) return true;
      return (
        m.nickname.toLowerCase().includes(q) ||
        m.full_name.toLowerCase().includes(q) ||
        m.member_code.toLowerCase().includes(q) ||
        m.department.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "rate_desc") return b.attendance_rate - a.attendance_rate;
      if (sortBy === "rate_asc") return a.attendance_rate - b.attendance_rate;
      return a.member_code.localeCompare(b.member_code);
    });
  });

  const overview = $derived.by(() => {
    const count = members.length;
    if (count === 0) return { avgRate: 0, perfectCount: 0 };
    const sumRate = members.reduce((acc, m) => acc + m.attendance_rate, 0);
    const avgRate = Math.round(sumRate / count);
    const perfectCount =
      totalMeetings > 0 ? members.filter((m) => m.attendance_rate === 100).length : 0;
    return { avgRate, perfectCount };
  });

  function openAddModal() {
    editingMember = null;
    formCode = "";
    formFullName = "";
    formNickname = "";
    formYear = "ปี 1";
    formDept = "ฝ่ายกิจกรรม";
    formError = "";
    modalOpen = true;
  }

  function openEditModal(m: MemberStat) {
    editingMember = m;
    formCode = m.member_code;
    formFullName = m.full_name;
    formNickname = m.nickname;
    formYear = m.year_level;
    formDept = m.department;
    formError = "";
    modalOpen = true;
  }

  async function handleSaveMember(e: SubmitEvent) {
    e.preventDefault();
    formError = "";
    saving = true;
    try {
      const payload = {
        member_code: formCode.trim(),
        full_name: formFullName.trim(),
        nickname: formNickname.trim(),
        year_level: formYear.trim() || "ปี 1",
        department: formDept.trim() || "ทั่วไป",
      };

      const res = editingMember
        ? await fetch(`/api/members/${editingMember.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        : await fetch("/api/members", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });

      const data = await res.json();
      if (!res.ok) {
        formError = data.error ?? "เกิดข้อผิดพลาด";
        toast.error(formError);
      } else {
        modalOpen = false;
        toast.success(data.message ?? "บันทึกข้อมูลสมาชิกเรียบร้อยแล้ว");
        await loadMembers();
      }
    } catch (err) {
      logError("MembersManagerView:handleSaveMember", "Failed to save member", err);
      formError = "ไม่สามารถบันทึกข้อมูลสมาชิกได้";
      toast.error(formError);
    } finally {
      saving = false;
    }
  }

  async function handleDeleteMember(m: MemberStat) {
    if (!window.confirm(`ต้องการลบรายชื่อ "น้อง${m.nickname} (${m.full_name})" ออกจากระบบใช่หรือไม่?`)) {
      return;
    }
    try {
      const res = await fetch(`/api/members/${m.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      toast.success(`ลบรายชื่อน้อง${m.nickname} เรียบร้อยแล้ว`);
      await loadMembers();
    } catch (err) {
      logError("MembersManagerView:handleDeleteMember", `Failed to delete member #${m.id}`, err);
      toast.error("ไม่สามารถลบรายชื่อสมาชิกได้");
    }
  }

  async function handleBulkImport(e: SubmitEvent) {
    e.preventDefault();
    const lines = bulkText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) return;

    const parsed = lines
      .map((line) => {
        const parts = line.split(/[,\t]/).map((p) => p.trim());
        return {
          full_name: parts[0] ?? "",
          nickname: parts[1] ?? parts[0] ?? "",
          year_level: parts[2] || "ปี 1",
          department: parts[3] || "ทั่วไป",
          member_code: parts[4] || "",
        };
      })
      .filter((item) => item.full_name && item.nickname);

    if (parsed.length === 0) return;

    bulkSaving = true;
    try {
      const res = await fetch("/api/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ members: parsed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
      bulkOpen = false;
      bulkText = "";
      toast.success(data.message ?? "นำเข้ารายชื่อสำเร็จ");
      await loadMembers();
    } catch (err) {
      logError("MembersManagerView:handleBulkImport", "Bulk import failed", err);
      toast.error("ไม่สามารถนำเข้ารายชื่อได้");
    } finally {
      bulkSaving = false;
    }
  }
</script>

{#if loading}
  <SkeletonLoader variant="table" rows={6} />
{:else}
  <div class="space-y-6">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 class="text-2xl font-bold text-slate-900">จัดการรายชื่อสมาชิก & สถิติการเข้าประชุม</h1>
        <p class="text-sm text-slate-500">
          ดูสถิติการมาประชุมรายคน เพิ่ม/แก้ไขข้อมูลสมาชิก และดาวน์โหลดเป็นไฟล์ Excel (CSV)
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <a
          href="/api/export?type=summary"
          class="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
        >
          <Download class="h-4 w-4" />
          Export สถิติรวม (Excel/CSV)
        </a>
        <button
          type="button"
          onclick={() => (bulkOpen = true)}
          class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
        >
          <ListPlus class="h-4 w-4 text-indigo-600" />
          นำเข้าหลายคน
        </button>
        <button
          type="button"
          onclick={openAddModal}
          class="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <UserPlus class="h-4 w-4" />
          เพิ่มรายชื่อสมาชิก
        </button>
      </div>
    </div>

    <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div class="flex items-center justify-between">
          <span class="text-xs font-semibold text-slate-500">สมาชิกทั้งหมด</span>
          <Users class="h-4 w-4 text-indigo-600" />
        </div>
        <p class="mt-2 text-2xl font-bold text-slate-900">
          {members.length} <span class="text-sm font-normal text-slate-500">คน</span>
        </p>
      </div>

      <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div class="flex items-center justify-between">
          <span class="text-xs font-semibold text-slate-500">การประชุมที่นับสถิติแล้ว</span>
          <CalendarCheck class="h-4 w-4 text-indigo-600" />
        </div>
        <p class="mt-2 text-2xl font-bold text-slate-900">
          {totalMeetings} <span class="text-sm font-normal text-slate-500">ครั้ง</span>
        </p>
      </div>

      <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div class="flex items-center justify-between">
          <span class="text-xs font-semibold text-slate-500">อัตราเข้าประชุมเฉลี่ย</span>
          <BarChart3 class="h-4 w-4 text-emerald-600" />
        </div>
        <p class="mt-2 text-2xl font-bold text-emerald-700">{overview.avgRate}%</p>
      </div>

      <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div class="flex items-center justify-between">
          <span class="text-xs font-semibold text-slate-500">เข้าประชุมครบ 100%</span>
          <Award class="h-4 w-4 text-amber-500" />
        </div>
        <p class="mt-2 text-2xl font-bold text-slate-900">
          {overview.perfectCount} <span class="text-sm font-normal text-slate-500">คน</span>
        </p>
      </div>
    </div>

    <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div class="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div class="relative">
          <Search class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            bind:value={search}
            placeholder="ค้นหาชื่อเล่น, ชื่อจริง, รหัส..."
            class="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <select
          bind:value={deptFilter}
          class="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        >
          <option value="all">ทุกฝ่าย</option>
          {#each departments as d}
            <option value={d}>{d}</option>
          {/each}
        </select>

        <select
          bind:value={yearFilter}
          class="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        >
          <option value="all">ทุกชั้นปี</option>
          {#each YEAR_OPTIONS as y}
            <option value={y}>{y}</option>
          {/each}
        </select>

        <select
          bind:value={sortBy}
          class="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        >
          <option value="code">เรียงตามรหัสสมาชิก</option>
          <option value="rate_desc">อัตราเข้าประชุม: มาก → น้อย</option>
          <option value="rate_asc">อัตราเข้าประชุม: น้อย → มาก</option>
        </select>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full min-w-[760px] text-left text-sm">
          <thead>
            <tr class="border-b border-slate-200 text-xs font-semibold text-slate-500">
              <th class="pb-3 pr-3">รหัส</th>
              <th class="pb-3 px-3">ชื่อเล่น / ชื่อ-นามสกุล</th>
              <th class="pb-3 px-3">ชั้นปี / ฝ่าย</th>
              <th class="pb-3 px-3 text-center">มา</th>
              <th class="pb-3 px-3 text-center">สาย</th>
              <th class="pb-3 px-3 text-center">ลา</th>
              <th class="pb-3 px-3 text-center">ขาด</th>
              <th class="pb-3 px-3">อัตราการเข้าประชุม</th>
              <th class="pb-3 pl-3 text-right">จัดการ</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            {#if filteredMembers.length === 0}
              <tr>
                <td colspan={9} class="py-10 text-center text-sm text-slate-500">
                  ไม่พบข้อมูลรายชื่อสมาชิกตามเงื่อนไขที่เลือก
                </td>
              </tr>
            {:else}
              {#each filteredMembers as m (m.id)}
                {@const barColor =
                  m.attendance_rate >= 80
                    ? "bg-emerald-500"
                    : m.attendance_rate >= 50
                      ? "bg-amber-500"
                      : "bg-rose-500"}
                <tr class="hover:bg-slate-50/70">
                  <td class="py-3.5 pr-3">
                    <span class="rounded-md bg-slate-100 px-2 py-1 font-mono text-xs font-bold text-slate-700">
                      {m.member_code}
                    </span>
                  </td>
                  <td class="py-3.5 px-3">
                    <p class="font-bold text-slate-900">น้อง{m.nickname}</p>
                    <p class="text-xs text-slate-500">{m.full_name}</p>
                  </td>
                  <td class="py-3.5 px-3 text-xs">
                    <span class="font-semibold text-slate-800">{m.year_level}</span>
                    <span class="block text-slate-500">{m.department}</span>
                  </td>
                  <td class="py-3.5 px-3 text-center font-bold text-emerald-700">{m.present_count}</td>
                  <td class="py-3.5 px-3 text-center font-bold text-amber-600">{m.late_count}</td>
                  <td class="py-3.5 px-3 text-center font-bold text-sky-600">{m.leave_count}</td>
                  <td class="py-3.5 px-3 text-center font-bold text-rose-600">{m.absent_count}</td>
                  <td class="py-3.5 px-3">
                    <div class="flex items-center gap-2.5">
                      <div class="h-2 w-24 overflow-hidden rounded-full bg-slate-100">
                        <div class="h-full rounded-full {barColor}" style="width: {m.attendance_rate}%"></div>
                      </div>
                      <span class="text-xs font-bold text-slate-800">{m.attendance_rate}%</span>
                    </div>
                  </td>
                  <td class="py-3.5 pl-3 text-right">
                    <div class="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onclick={() => openEditModal(m)}
                        class="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                        title="แก้ไขข้อมูลสมาชิก"
                      >
                        <Edit3 class="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onclick={() => handleDeleteMember(m)}
                        class="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        title="ลบรายชื่อ"
                      >
                        <Trash2 class="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              {/each}
            {/if}
          </tbody>
        </table>
      </div>
    </div>

    {#if modalOpen}
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
        <div class="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
          <div class="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 class="text-lg font-bold text-slate-900">
              {editingMember ? "แก้ไขข้อมูลสมาชิก" : "เพิ่มรายชื่อสมาชิกใหม่"}
            </h2>
            <button
              type="button"
              onclick={() => (modalOpen = false)}
              class="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X class="h-5 w-5" />
            </button>
          </div>

          <form onsubmit={handleSaveMember} class="space-y-4 text-sm">
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label for="mem-nick" class="mb-1 block font-semibold text-slate-800">
                  ชื่อเล่น <span class="text-rose-500">*</span>
                </label>
                <input
                  id="mem-nick"
                  type="text"
                  required
                  bind:value={formNickname}
                  placeholder="เช่น ภูมิ"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2 focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label for="mem-code" class="mb-1 block font-semibold text-slate-800">
                  รหัสสมาชิก
                </label>
                <input
                  id="mem-code"
                  type="text"
                  bind:value={formCode}
                  placeholder="เว้นว่างเพื่อสร้างอัตโนมัติ"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label for="mem-full" class="mb-1 block font-semibold text-slate-800">
                ชื่อ-นามสกุล <span class="text-rose-500">*</span>
              </label>
              <input
                id="mem-full"
                type="text"
                required
                bind:value={formFullName}
                placeholder="เช่น กิตติภพ วัฒนากุล"
                class="w-full rounded-xl border border-slate-300 px-3.5 py-2 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label for="mem-year" class="mb-1 block font-semibold text-slate-800">ชั้นปี</label>
                <select
                  id="mem-year"
                  bind:value={formYear}
                  class="w-full rounded-xl border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none"
                >
                  {#each YEAR_OPTIONS as y}
                    <option value={y}>{y}</option>
                  {/each}
                </select>
              </div>
              <div>
                <label for="mem-dept" class="mb-1 block font-semibold text-slate-800">ฝ่าย / กลุ่ม</label>
                <input
                  id="mem-dept"
                  type="text"
                  list="department-options"
                  bind:value={formDept}
                  placeholder="เลือกหรือพิมพ์ชื่อฝ่าย"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2 focus:border-indigo-500 focus:outline-none"
                />
                <datalist id="department-options">
                  {#each departments as d}
                    <option value={d}></option>
                  {/each}
                </datalist>
              </div>
            </div>

            {#if formError}
              <p class="rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-600">{formError}</p>
            {/if}

            <div class="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onclick={() => (modalOpen = false)}
                class="rounded-xl px-4 py-2 font-semibold text-slate-600 hover:bg-slate-100"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={saving}
                class="rounded-xl bg-indigo-600 px-5 py-2 font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
              >
                {saving ? "กำลังบันทึก..." : "บันทึกข้อมูล"}
              </button>
            </div>
          </form>
        </div>
      </div>
    {/if}

    {#if bulkOpen}
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
        <div class="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
          <div class="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 class="text-lg font-bold text-slate-900">นำเข้ารายชื่อสมาชิกหลายคนพร้อมกัน</h2>
            <button
              type="button"
              onclick={() => (bulkOpen = false)}
              class="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
            >
              <X class="h-5 w-5" />
            </button>
          </div>

          <form onsubmit={handleBulkImport} class="space-y-4 text-sm">
            <p class="text-xs leading-relaxed text-slate-600">
              วางรายชื่อบรรทัดละ 1 คน คั่นด้วยเครื่องหมายจุลภาค (<code class="rounded bg-slate-100 px-1">,</code>)
              ตามลำดับ: <span class="font-semibold text-slate-900">ชื่อ-นามสกุล, ชื่อเล่น, ชั้นปี, ฝ่าย</span>
            </p>
            <textarea
              rows={7}
              required
              bind:value={bulkText}
              placeholder={"ตัวอย่าง:\nธนกฤต สุขสันต์, กฤต, ปี 1, ฝ่ายกิจกรรม\nกมลชนก ใจดี, แก้ม, ปี 1, ฝ่ายสวัสดิการ"}
              class="w-full rounded-xl border border-slate-300 p-3 font-sans text-sm focus:border-indigo-500 focus:outline-none"
            ></textarea>

            <div class="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onclick={() => (bulkOpen = false)}
                class="rounded-xl px-4 py-2 font-semibold text-slate-600 hover:bg-slate-100"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={bulkSaving}
                class="rounded-xl bg-indigo-600 px-5 py-2 font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
              >
                {bulkSaving ? "กำลังนำเข้า..." : "นำเข้ารายชื่อ"}
              </button>
            </div>
          </form>
        </div>
      </div>
    {/if}
  </div>
{/if}
