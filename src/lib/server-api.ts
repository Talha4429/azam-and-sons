import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ManagerUser } from "@/lib/manager/types";

export type ServerApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; detail: string; unreachable: boolean };

export async function serverApiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<ServerApiResult<T>> {
  const apiOrigin = process.env.API_ORIGIN;
  if (!apiOrigin) {
    return {
      ok: false,
      status: 0,
      detail: "Cannot reach the server.",
      unreachable: true,
    };
  }

  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  if (cookieHeader) {
    headers.set("Cookie", cookieHeader);
  }

  let response: Response;
  try {
    response = await fetch(`${apiOrigin}${path}`, {
      ...options,
      headers,
      cache: "no-store",
    });
  } catch {
    return {
      ok: false,
      status: 0,
      detail: "Cannot reach the server.",
      unreachable: true,
    };
  }

  if (response.status === 204) {
    return { ok: true, data: undefined as T };
  }

  const contentType = response.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    if (
      response.status === 403 &&
      payload &&
      payload.code === "password_change_required"
    ) {
      redirect("/manager/change-password");
    }
    const detail =
      payload && typeof payload.detail === "string" && payload.detail
        ? payload.detail
        : `Request failed with status ${response.status}.`;
    return {
      ok: false,
      status: response.status,
      detail,
      unreachable: response.status >= 500,
    };
  }

  return { ok: true, data: payload as T };
}

export const getCurrentUser = cache(async () => {
  return serverApiFetch<ManagerUser>("/api/auth/me/");
});
