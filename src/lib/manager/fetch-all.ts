import { serverApiFetch, type ServerApiResult } from "@/lib/server-api";
import type { PaginatedResponse } from "@/lib/manager/types";

export async function fetchAllPages<T>(
  basePath: string
): Promise<ServerApiResult<T[]>> {
  const all: T[] = [];
  let page = 1;

  while (true) {
    const sep = basePath.includes("?") ? "&" : "?";
    const res = await serverApiFetch<PaginatedResponse<T>>(
      `${basePath}${sep}page=${page}`
    );
    if (!res.ok) {
      return res;
    }
    all.push(...res.data.results);
    if (!res.data.next || res.data.results.length === 0) {
      break;
    }
    page += 1;
  }

  return { ok: true, data: all };
}
