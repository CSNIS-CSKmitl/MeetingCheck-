<script lang="ts">
  import { page } from "$app/state";
  import { goto } from "$app/navigation";
  import {
    BookOpen,
    CalendarDays,
    ClipboardEdit,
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
    { href: "/member/minutes", label: "บันทึกย้อนหลัง", shortLabel: "ย้อนหลัง", icon: BookOpen },
  ];

  const PRESIDENT_NAV = [
    { href: "/president", label: "จัดการประชุม", shortLabel: "จัดการประชุม", icon: CalendarDays },
    { href: "/president/notes", label: "จดบันทึกการประชุม", shortLabel: "จดบันทึก", icon: ClipboardEdit },
    { href: "/president/minutes", label: "คลังบันทึกย้อนหลัง", shortLabel: "ย้อนหลัง", icon: BookOpen },
    { href: "/president/members", label: "สมาชิก & สถิติ", shortLabel: "สมาชิก", icon: Users },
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

<header class="sticky top-0 z-40 border-b border-white/[0.08] bg-[#09090b]/85 backdrop-blur-md print:hidden">
  <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
    {#if !isPresidentArea && !isMemberArea}
      <a href="/" class="flex items-center gap-2.5 text-zinc-100 transition hover:opacity-90">
        <div class="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-zinc-900 text-zinc-100">
          <UserCheck class="h-4 w-4" />
        </div>
        <div class="flex items-baseline gap-2">
          <span class="text-sm font-semibold tracking-tight text-zinc-100">MeetingCheck</span>
          <span class="hidden text-xs text-zinc-500 sm:inline">ระบบเช็คชื่อ & บันทึกการประชุม</span>
        </div>
      </a>

      <span class="rounded-md border border-white/[0.08] bg-zinc-900/80 px-2.5 py-1 text-[11px] font-medium text-zinc-400">
        KMITL IAM
      </span>
    {:else if isPresidentArea}
      <a href="/president" class="flex items-center gap-2.5 transition hover:opacity-90">
        <div class="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-zinc-900 text-zinc-100">
          <ShieldCheck class="h-4 w-4" />
        </div>
        <div class="flex items-center gap-2">
          <span class="text-sm font-semibold tracking-tight text-zinc-100">MeetingCheck</span>
          <span class="rounded-md border border-white/[0.08] bg-zinc-900 px-1.5 py-0.5 text-[10px] font-medium text-zinc-400">
            President
          </span>
        </div>
      </a>

      <nav class="flex items-center gap-1">
        {#each PRESIDENT_NAV as item}
          {@const Icon = item.icon}
          {@const isActive =
            item.href === "/president"
              ? pathname === "/president" || /^\/president\/\d+$/.test(pathname)
              : pathname.startsWith(item.href)}
          <a
            href={item.href}
            class="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors sm:px-3 {isActive
              ? 'bg-zinc-800/90 text-zinc-100 ring-1 ring-white/10'
              : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'}"
          >
            <Icon class="h-3.5 w-3.5 shrink-0 {isActive ? 'text-zinc-100' : 'text-zinc-500'}" />
            <span class="hidden lg:inline">{item.label}</span>
            <span class="lg:hidden">{item.shortLabel}</span>
          </a>
        {/each}

        <div class="mx-1.5 h-4 w-px bg-white/[0.08]"></div>

        <button
          type="button"
          onclick={handleLogout}
          title="ออกจากระบบ"
          class="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-400 transition-colors hover:bg-zinc-900 hover:text-rose-400"
        >
          <LogOut class="h-3.5 w-3.5" />
          <span class="hidden sm:inline">ออก</span>
        </button>
      </nav>
    {:else}
      <a href="/member" class="flex items-center gap-2.5 transition hover:opacity-90">
        <div class="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-zinc-900 text-emerald-400">
          <UserCheck class="h-4 w-4" />
        </div>
        <div class="flex items-center gap-2">
          <span class="text-sm font-semibold tracking-tight text-zinc-100">MeetingCheck</span>
          <span class="rounded-md border border-emerald-500/20 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-400">
            Member
          </span>
        </div>
      </a>

      <nav class="flex items-center gap-1">
        {#each MEMBER_NAV as item}
          {@const Icon = item.icon}
          {@const isActive =
            item.href === "/member"
              ? pathname === "/member" || /^\/member\/\d+$/.test(pathname)
              : pathname.startsWith(item.href)}
          <a
            href={item.href}
            class="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors sm:px-3 {isActive
              ? 'bg-zinc-800/90 text-zinc-100 ring-1 ring-white/10'
              : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'}"
          >
            <Icon class="h-3.5 w-3.5 shrink-0 {isActive ? 'text-zinc-100' : 'text-zinc-500'}" />
            <span class="hidden md:inline">{item.label}</span>
            <span class="md:hidden">{item.shortLabel}</span>
          </a>
        {/each}

        <div class="mx-1.5 h-4 w-px bg-white/[0.08]"></div>

        <a
          href="/"
          title="หน้าแรก"
          class="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-400 transition-colors hover:bg-zinc-900 hover:text-zinc-200"
        >
          <Home class="h-3.5 w-3.5" />
          <span class="hidden sm:inline">หน้าแรก</span>
        </a>

        <button
          type="button"
          onclick={handleLogout}
          title="ออกจากระบบ"
          class="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-400 transition-colors hover:bg-zinc-900 hover:text-rose-400"
        >
          <LogOut class="h-3.5 w-3.5" />
          <span class="hidden sm:inline">ออก</span>
        </button>
      </nav>
    {/if}
  </div>
</header>
