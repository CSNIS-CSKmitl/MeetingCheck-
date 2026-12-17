import type { AuthUser } from "$types";

declare global {
  namespace App {
    interface Locals {
      user: AuthUser | null;
      pbToken: string | null;
    }
  }
}

export {};
