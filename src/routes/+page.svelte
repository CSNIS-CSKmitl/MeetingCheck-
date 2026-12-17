<script lang="ts">
  import { AlertCircle, KeyRound, LogIn } from "lucide-svelte";
  import { toast } from "$lib/stores/toast";
  import { logError } from "$lib/logger";

  let oauthLoading = $state(false);
  let errorMsg = $state("");

  async function handleOidcLogin() {
    oauthLoading = true;
    errorMsg = "";
    try {
      const res = await fetch("/api/db/api/collections/users/auth-methods");
      if (!res.ok) {
        throw new Error("ไม่สามารถเชื่อมต่อ PocketBase OIDC (IAM) ได้ในขณะนี้");
      }
      const data = await res.json();
      const oidcProvider = data?.oauth2?.providers?.find(
        (p: { name: string }) => p.name === "oidc"
      );
      if (!oidcProvider?.authURL) {
        throw new Error("ยังไม่ได้ตั้งค่า OIDC Provider (KMITL IAM) ใน PocketBase");
      }
      const redirectUri = `${window.location.origin}/api/db/api/oauth2-redirect`;
      window.location.href = `${oidcProvider.authURL}${encodeURIComponent(redirectUri)}`;
    } catch (err) {
      logError("HomePage:handleOidcLogin", "OIDC IAM login failed", err);
      errorMsg = err instanceof Error ? err.message : "ไม่สามารถเข้าสู่ระบบด้วย IAM ได้";
      toast.error(errorMsg);
    } finally {
      oauthLoading = false;
    }
  }
</script>

<div class="mx-auto flex min-h-[75vh] max-w-sm items-center justify-center py-10">
  <div class="w-full rounded-2xl border border-white/[0.08] bg-zinc-900/50 p-7 text-center sm:p-8">
    <div class="mx-auto mb-5 flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-zinc-900 text-zinc-100">
      <KeyRound class="h-5 w-5" />
    </div>

    <h1 class="text-xl font-semibold tracking-tight text-zinc-100">
      MeetingCheck
    </h1>
    <p class="mt-2 text-xs leading-relaxed text-zinc-400">
      เข้าสู่ระบบด้วยบัญชี <span class="font-medium text-zinc-200">KMITL IAM</span> เพื่อเช็คชื่อเข้าประชุมและอ่านบันทึกการประชุม
    </p>

    {#if errorMsg}
      <div class="mt-5 flex items-center gap-2 rounded-lg border border-rose-500/20 bg-rose-500/10 p-3 text-left text-xs text-rose-300">
        <AlertCircle class="h-4 w-4 shrink-0 text-rose-400" />
        <span>{errorMsg}</span>
      </div>
    {/if}

    <button
      type="button"
      disabled={oauthLoading}
      onclick={handleOidcLogin}
      class="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-100 px-4 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-white disabled:opacity-50"
    >
      <LogIn class="h-4 w-4" />
      {oauthLoading ? "กำลังเชื่อมต่อ KMITL IAM..." : "เข้าสู่ระบบด้วย KMITL IAM"}
    </button>

    <p class="mt-5 text-[11px] text-zinc-500">
      แยกสิทธิ์อัตโนมัติตาม <code class="rounded bg-zinc-800/80 px-1 py-0.5 text-zinc-400">head_Csnis</code> / <code class="rounded bg-zinc-800/80 px-1 py-0.5 text-zinc-400">Csnis_member</code>
    </p>
  </div>
</div>
