import { writable } from "svelte/store";
import type { ToastItem, ToastType } from "$types";

function createToastStore() {
  const { subscribe, update } = writable<ToastItem[]>([]);

  function add(
    type: ToastType,
    message: string,
    title?: string,
    durationMs = 4000
  ): string {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const item: ToastItem = { id, type, title, message, durationMs };

    update((list) => [...list, item]);

    if (durationMs > 0) {
      setTimeout(() => {
        dismiss(id);
      }, durationMs);
    }

    return id;
  }

  function dismiss(id: string): void {
    update((list) => list.filter((t) => t.id !== id));
  }

  return {
    subscribe,
    dismiss,
    success: (message: string, title = "สำเร็จ") => add("success", message, title, 3500),
    error: (message: string, title = "เกิดข้อผิดพลาด") => add("error", message, title, 5500),
    info: (message: string, title = "แจ้งเตือน") => add("info", message, title, 3500),
    warning: (message: string, title = "คำเตือน") => add("warning", message, title, 4500),
  };
}

export const toast = createToastStore();
