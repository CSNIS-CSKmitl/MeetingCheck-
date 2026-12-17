<script lang="ts">
  import { page } from "$app/state";
  import { goto } from "$app/navigation";
  import {
    BookOpen,
    CalendarDays,
    Home,
    LogOut,
    ShieldCheck,
    UserCheck,
    Users,
  } from "lucide-svelte";
  import { toast } from "$lib/stores/toast";
  import { logError } from "$lib/logger";

  const MEMBER_NAV = [
    { href: "/member", label: "เช็คชื่อเข้าประชุม", shortLabel: "เช็คชื่อ", icon: UserCheck },
    { href: "/member/minutes", label: "ดูบันทึกประชุมย้อนหลัง", shortLabel: "บันทึกย้อนหลัง", icon: BookOpen },
  ];

  const PRESIDENT_NAV = [
    { href: "/president", label: "จัดการประชุม & จดบันทึก", shortLabel: "จัดการ/จดบันทึก", icon: CalendarDays },
    { href: "/president/minutes", label: "คลังบันทึกย้อนหลัง", shortLabel: "บันทึกย้อนหลัง", icon: BookOpen },
    { href: "/president/members", label: "รายชื่อสมาชิก & สถิติ", shortLabel: "สมาชิก/สถิติ", icon: Users },
  ];

  const pathname = $derived(page.url.pathname);
  const isPresidentArea = $derived(pathname.startsWith("/president"));
  const isMemberArea = $derived(pathname.startsWith("/member"));

  async function handleLogout() {
    try {
      const res = await fetch("/api/auth/president", { method: "DELETE" });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      toast.info("ออกจากระบบแล้ว");
      await goto("/", { invalidateAll: true });
    } catch (error) {
      logError("Navbar:handleLogout", "Failed to logout", error);
      toast.error("ไม่สามารถออกจากระบบได้");
    }
  }
</script>

{#if !isPresidentArea && !isMemberArea}
  <header class="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur-md print:hidden">
    <div class="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
      <a href="/" class="flex items-center gap-2.5">
        <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
          <UserCheck class="h-5 w-5" />
        </div>
        <div>
          <span class="block text-base font-bold leading-tight text-slate-900">MeetingCheck</span>
          <span class="block text-xs text-slate-500">ระบบเช็คชื่อ & บันทึกการประชุม</span>
        </div>
      </a>

      <span class="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
        KMITL IAM
      </span>
    </div>
  </header>
{:else if isPresidentArea}
  <header class="sticky top-0 z-40 border-b border-slate-800 bg-slate-900 text-white shadow-sm print:hidden">
    <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
      <a href="/" class="flex items-center gap-2.5">
        <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500 text-white">
          <ShieldCheck class="h-5 w-5" />
        </div>
        <div>
          <div class="flex items-center gap-2">
            <span class="text-sm font-bold leading-tight sm:text-base">หน้าต่างประธาน</span>
            <span class="rounded-full bg-indigo-500/30 px-2 py-0.5 text-[10px] font-semibold text-indigo-200 ring-1 ring-indigo-400/40">
              President Mode
            </span>
          </div>
          <span class="hidden text-[11px] text-slate-400 sm:block">
            จัดการนัดประชุม จดบันทึกมติที่ประชุม และดูสถิติสมาชิก
          </span>
        </div>
      </a>

      <nav class="flex items-center gap-1 sm:gap-1.5">
        {#each PRESIDENT_NAV as item}
          {@const Icon = item.icon}
          {@const isActive =
            item.href === "/president"
              ? pathname === "/president"
              : pathname.startsWith(item.href)}
          <a
            href={item.href}
            class="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-all sm:px-3.5 sm:text-sm {isActive
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'}"
          >
            <Icon class="h-4 w-4 shrink-0" />
            <span class="hidden lg:inline">{item.label}</span>
            <span class="lg:hidden">{item.shortLabel}</span>
          </a>
        {/each}

        <div class="mx-1 h-5 w-px bg-slate-700"></div>

        <button
          type="button"
          onclick={handleLogout}
          title="ออกจากระบบ"
          class="inline-flex items-center gap-1 rounded-xl border border-slate-700 px-2.5 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
        >
          <LogOut class="h-3.5 w-3.5" />
          <span class="hidden sm:inline">ออก</span>
        </button>
      </nav>
    </div>
  </header>
{:else}
  <header class="sticky top-0 z-40 border-b border-emerald-100 bg-white/95 backdrop-blur-md print:hidden">
    <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
      <a href="/" class="flex items-center gap-2.5">
        <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
          <UserCheck class="h-5 w-5" />
        </div>
        <div>
          <div class="flex items-center gap-2">
            <span class="text-sm font-bold leading-tight text-slate-900 sm:text-base">หน้าต่างสมาชิก</span>
            <span class="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
              Member
            </span>
          </div>
          <span class="hidden text-[11px] text-slate-500 sm:block">
            เช็คชื่อเข้าประชุม & อ่านบันทึกการประชุมย้อนหลัง
          </span>
        </div>
      </a>

      <nav class="flex items-center gap-1 sm:gap-2">
        {#each MEMBER_NAV as item}
          {@const Icon = item.icon}
          {@const isActive =
            item.href === "/member"
              ? pathname === "/member"
              : pathname.startsWith(item.href)}
          <a
            href={item.href}
            class="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all sm:px-4 sm:text-sm {isActive
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-800'}"
          >
            <Icon class="h-4 w-4 shrink-0" />
            <span class="hidden md:inline">{item.label}</span>
            <span class="md:hidden">{item.shortLabel}</span>
          </a>
        {/each}

        <a
          href="/"
          title="กลับหน้าเลือกโหมด"
          class="ml-1 inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
        >
          <Home class="h-3.5 w-3.5" />
          <span class="hidden sm:inline">หน้าแรก</span>
        </a>

        <button
          type="button"
          onclick={handleLogout}
          title="ออกจากระบบ"
          class="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-2.5 py-2 text-xs font-medium text-rose-600 transition hover:bg-rose-50 hover:text-rose-700"
        >
          <LogOut class="h-3.5 w-3.5" />
          <span class="hidden sm:inline">ออก</span>
        </button>
      </nav>
    </div>
  </header>
{/if}
