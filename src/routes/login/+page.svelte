<script lang="ts">
  import { AlertCircle, KeyRound, Lock, LogIn, ShieldCheck, User, UserCheck } from "lucide-svelte";
  import { toast } from "$lib/stores/toast";
  import { logError } from "$lib/logger";
  import type { PortalRole } from "$types";

  let role = $state<PortalRole>("member");
  let identity = $state("");
  let password = $state("");
  let submitting = $state(false);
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
      logError("LoginPage:handleOidcLogin", "OIDC IAM login failed", err);
      errorMsg = err instanceof Error ? err.message : "ไม่สามารถเข้าสู่ระบบด้วย IAM ได้";
      toast.error(errorMsg);
    } finally {
      oauthLoading = false;
    }
  }

  async function handlePasswordLogin(e: SubmitEvent) {
    e.preventDefault();
    errorMsg = "";
    submitting = true;
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identity: identity.trim(),
          password,
          role,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        errorMsg = data.error ?? "เข้าสู่ระบบไม่สำเร็จ";
        toast.error(errorMsg);
        return;
      }

      toast.success("เข้าสู่ระบบสำเร็จ");
      const target = data.user?.role === "president" ? "/president" : "/member";
      window.location.assign(target);
    } catch (err) {
      logError("LoginPage:handlePasswordLogin", "Login request failed", err);
      errorMsg = "เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์";
      toast.error(errorMsg);
    } finally {
      submitting = false;
    }
  }
</script>

<div class="mx-auto max-w-sm py-8 sm:py-12">
  <div class="rounded-2xl border border-white/[0.08] bg-zinc-900/50 p-6 sm:p-7">
    <div class="text-center">
      <div class="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-zinc-900 text-zinc-100">
        <KeyRound class="h-5 w-5" />
      </div>
      <h1 class="text-lg font-semibold tracking-tight text-zinc-100">เข้าสู่ระบบ MeetingCheck</h1>
      <p class="mt-1 text-xs text-zinc-400">
        KMITL IAM (OIDC) หรือเข้าสู่ระบบด้วยบัญชีแยกบทบาท
      </p>
    </div>

    <div class="mt-6">
      <button
        type="button"
        disabled={oauthLoading}
        onclick={handleOidcLogin}
        class="flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-100 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-white disabled:opacity-50"
      >
        <LogIn class="h-4 w-4" />
        {oauthLoading ? "กำลังเชื่อมต่อ IAM..." : "เข้าสู่ระบบด้วย KMITL IAM"}
      </button>
    </div>

    <div class="my-6 flex items-center gap-3">
      <div class="h-px flex-1 bg-white/[0.08]"></div>
      <span class="text-[11px] text-zinc-500">หรือใช้รหัสผ่าน</span>
      <div class="h-px flex-1 bg-white/[0.08]"></div>
    </div>

    <form onsubmit={handlePasswordLogin} class="space-y-4 text-sm">
      <div>
        <span class="mb-1.5 block text-xs font-medium text-zinc-400">บทบาท</span>
        <div class="grid grid-cols-2 gap-2">
          <button
            type="button"
            onclick={() => (role = "member")}
            class="flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition {role ===
            'member'
              ? 'border-white/20 bg-zinc-800 text-zinc-100'
              : 'border-white/[0.06] bg-zinc-950/60 text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'}"
          >
            <UserCheck class="h-3.5 w-3.5" />
            สมาชิก
          </button>
          <button
            type="button"
            onclick={() => (role = "president")}
            class="flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition {role ===
            'president'
              ? 'border-white/20 bg-zinc-800 text-zinc-100'
              : 'border-white/[0.06] bg-zinc-950/60 text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'}"
          >
            <ShieldCheck class="h-3.5 w-3.5" />
            ประธาน
          </button>
        </div>
      </div>

      <div>
        <label for="login-id" class="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-zinc-400">
          <User class="h-3.5 w-3.5 text-zinc-500" />
          ชื่อผู้ใช้ / อีเมล / รหัสสมาชิก
        </label>
        <input
          id="login-id"
          type="text"
          required
          bind:value={identity}
          placeholder={role === "president" ? "เช่น president หรืออีเมล" : "เช่น N001 หรือชื่อเล่น"}
          class="w-full rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
        />
      </div>

      <div>
        <label for="login-pw" class="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-zinc-400">
          <Lock class="h-3.5 w-3.5 text-zinc-500" />
          รหัสผ่าน
        </label>
        <input
          id="login-pw"
          type="password"
          required
          bind:value={password}
          placeholder="กรอกรหัสผ่าน"
          class="w-full rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
        />
      </div>

      {#if errorMsg}
        <div class="flex items-center gap-2 rounded-lg border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-300">
          <AlertCircle class="h-4 w-4 shrink-0 text-rose-400" />
          <span>{errorMsg}</span>
        </div>
      {/if}

      <button
        type="submit"
        disabled={submitting}
        class="w-full rounded-xl border border-white/10 bg-zinc-800 py-2.5 text-sm font-semibold text-zinc-100 transition hover:bg-zinc-700 disabled:opacity-50"
      >
        {submitting ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
      </button>
    </form>
  </div>
</div>
