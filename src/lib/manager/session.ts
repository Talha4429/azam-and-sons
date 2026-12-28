import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/server-api";
import type { ManagerUser } from "@/lib/manager/types";

export type ManagerSessionResult =
  | { ok: true; user: ManagerUser }
  | { ok: false; detail: string };

export async function checkManagerSession(): Promise<ManagerSessionResult> {
  const me = await getCurrentUser();

  if (!me.ok) {
    if (me.status === 401 || me.status === 403) {
      redirect("/manager/login");
    }
    return { ok: false, detail: me.detail };
  }

  return { ok: true, user: me.data };
}
