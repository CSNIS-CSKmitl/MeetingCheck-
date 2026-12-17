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
      // Redirects to PocketBase OIDC (KMITL IAM) via Frontend Proxy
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

<div class="mx-auto max-w-md py-8 sm:py-12">
  <div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-md sm:p-8">
    <div class="text-center">
      <div class="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-sm">
        <KeyRound class="h-6 w-6" />
      </div>
      <h1 class="text-xl font-bold text-slate-900 sm:text-2xl">เข้าสู่ระบบ MeetingCheck</h1>
      <p class="mt-1 text-xs text-slate-500">
        รองรับการเข้าสู่ระบบผ่าน <strong>KMITL IAM (OIDC)</strong> และบัญชีแยก Role (ประธาน / สมาชิก)
      </p>
    </div>

    <!-- KMITL IAM / OIDC Button -->
    <div class="mt-6">
      <button
        type="button"
        disabled={oauthLoading}
        onclick={handleOidcLogin}
        class="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-60"
      >
        <LogIn class="h-4 w-4 text-indigo-400" />
        {oauthLoading ? "กำลังเชื่อมต่อ IAM..." : "เข้าสู่ระบบด้วย KMITL IAM (OIDC)"}
      </button>
    </div>

    <div class="my-6 flex items-center gap-3">
      <div class="h-px flex-1 bg-slate-200"></div>
      <span class="text-xs font-medium text-slate-400">หรือเข้าสู่ระบบด้วยรหัสผ่าน</span>
      <div class="h-px flex-1 bg-slate-200"></div>
    </div>

    <form onsubmit={handlePasswordLogin} class="space-y-4 text-sm">
      <!-- Role Selector -->
      <div>
        <span class="mb-1.5 block text-xs font-semibold text-slate-700">เลือกบทบาท (Role)</span>
        <div class="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onclick={() => (role = "member")}
            class="flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition {role ===
            'member'
              ? 'border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-600/20'
              : 'border-slate-200 text-slate-600 hover:bg-slate-50'}"
          >
            <UserCheck class="h-4 w-4" />
            สมาชิก (Member)
          </button>
          <button
            type="button"
            onclick={() => (role = "president")}
            class="flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition {role ===
            'president'
              ? 'border-indigo-600 bg-indigo-50 text-indigo-800 ring-2 ring-indigo-600/20'
              : 'border-slate-200 text-slate-600 hover:bg-slate-50'}"
          >
            <ShieldCheck class="h-4 w-4" />
            ประธาน (President)
          </button>
        </div>
      </div>

      <div>
        <label for="login-id" class="mb-1 flex items-center gap-1.5 font-semibold text-slate-800">
          <User class="h-4 w-4 text-slate-400" />
          ชื่อผู้ใช้ / อีเมล / รหัสสมาชิก
        </label>
        <input
          id="login-id"
          type="text"
          required
          bind:value={identity}
          placeholder={role === "president" ? "เช่น president หรืออีเมล" : "เช่น N001 หรือชื่อเล่น"}
          class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 focus:border-indigo-500 focus:outline-none"
        />
      </div>

      <div>
        <label for="login-pw" class="mb-1 flex items-center gap-1.5 font-semibold text-slate-800">
          <Lock class="h-4 w-4 text-slate-400" />
          รหัสผ่าน
        </label>
        <input
          id="login-pw"
          type="password"
          required
          bind:value={password}
          placeholder="กรอกรหัสผ่าน"
          class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 focus:border-indigo-500 focus:outline-none"
        />
      </div>

      {#if errorMsg}
        <div class="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
          <AlertCircle class="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      {/if}

      <button
        type="submit"
        disabled={submitting}
        class="w-full rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
      >
        {submitting ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
      </button>
    </form>
  </div>
</div>
