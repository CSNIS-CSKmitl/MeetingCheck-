<script lang="ts">
  import { onMount } from "svelte";
  import type { Snippet } from "svelte";
  import { ArrowLeft, LogIn, ShieldAlert } from "lucide-svelte";
  import SkeletonLoader from "./SkeletonLoader.svelte";
  import { toast } from "$lib/stores/toast";
  import { logError } from "$lib/logger";

  interface Props {
    children: Snippet;
  }

  let { children }: Props = $props();

  let checking = $state(true);
  let authenticated = $state(false);

  onMount(async () => {
    try {
      const res = await fetch("/api/auth/president");
      const data = await res.json();
      authenticated = Boolean(data.authenticated);
    } catch (err) {
      logError("PresidentGuard:onMount", "Failed to verify president role from PocketBase", err);
      toast.error("ไม่สามารถตรวจสอบสิทธิ์จาก PocketBase ได้");
    } finally {
      checking = false;
    }
  });
</script>

{#if checking}
  <SkeletonLoader variant="dashboard" />
{:else if !authenticated}
  <div class="mx-auto max-w-md py-12">
    <div class="rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-md sm:p-8">
      <div class="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
        <ShieldAlert class="h-7 w-7" />
      </div>
      <h1 class="text-xl font-bold text-slate-900">ไม่มีสิทธิ์เข้าถึงหน้าต่างประธาน</h1>
      <p class="mt-2 text-xs leading-relaxed text-slate-500">
        หน้านี้สงวนไว้เฉพาะผู้ที่มี Role <code class="rounded bg-slate-100 px-1.5 py-0.5 font-bold text-slate-700">head_Csnis</code> ใน PocketBase เท่านั้น
      </p>

      <div class="mt-6 flex flex-col gap-2.5">
        <a
          href="/"
          class="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800"
        >
          <LogIn class="h-4 w-4 text-indigo-400" />
          เข้าสู่ระบบด้วย KMITL IAM
        </a>
        <a
          href="/member"
          class="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
        >
          <ArrowLeft class="h-3.5 w-3.5" />
          กลับไปหน้าต่างสมาชิก
        </a>
      </div>
    </div>
  </div>
{:else}
  {@render children()}
{/if}
