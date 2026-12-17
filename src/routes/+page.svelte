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

<div class="mx-auto flex min-h-[70vh] max-w-md items-center justify-center py-10">
  <div class="w-full rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-md sm:p-10">
    <div class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-sm">
      <KeyRound class="h-8 w-8" />
    </div>

    <h1 class="text-2xl font-bold tracking-tight text-slate-900">
      MeetingCheck
    </h1>
    <p class="mt-2 text-sm text-slate-500">
      เข้าสู่ระบบด้วยบัญชี <strong>KMITL IAM</strong> เพื่อเช็คชื่อเข้าประชุมและอ่านบันทึกการประชุม
    </p>

    {#if errorMsg}
      <div class="mt-5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-left text-xs font-medium text-rose-700">
        <AlertCircle class="h-4 w-4 shrink-0" />
        <span>{errorMsg}</span>
      </div>
    {/if}

    <button
      type="button"
      disabled={oauthLoading}
      onclick={handleOidcLogin}
      class="mt-7 flex w-full items-center justify-center gap-2.5 rounded-2xl bg-slate-900 px-5 py-4 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-60"
    >
      <LogIn class="h-5 w-5 text-indigo-400" />
      {oauthLoading ? "กำลังเชื่อมต่อ KMITL IAM..." : "เข้าสู่ระบบด้วย KMITL IAM"}
    </button>

    <p class="mt-4 text-xs text-slate-400">
      ระบบจะแยกหน้าต่างให้อัตโนมัติตามสิทธิ์ (<code>head_Csnis</code> / <code>Csnis_member</code>)
    </p>
  </div>
</div>
