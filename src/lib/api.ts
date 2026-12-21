export class ApiError extends Error {
  status: number;
  detail: string;
  errors?: Record<string, string | string[]>;
  hasDetail: boolean;

  constructor(
    status: number,
    detail: string,
    errors?: Record<string, string | string[]>,
    hasDetail = true
  ) {
    super(detail);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
    this.errors = errors;
    this.hasDetail = hasDetail;
  }
}

const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function getCookie(name: string): string | null {
  if (typeof document === "undefined") {
    return null;
  }
  const prefix = `${name}=`;
  const parts = document.cookie.split(";");
  for (const raw of parts) {
    const part = raw.trim();
    if (part.startsWith(prefix)) {
      return decodeURIComponent(part.slice(prefix.length));
    }
  }
  return null;
}

export interface ApiFetchOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
}

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {}
): Promise<T> {
  const { body, headers: customHeaders, method = "GET", ...rest } = options;
  const upperMethod = method.toUpperCase();

  const headers = new Headers(customHeaders);
  headers.set("Accept", "application/json");

  if (body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  if (UNSAFE_METHODS.has(upperMethod)) {
    const csrfToken = getCookie("csrftoken");
    if (csrfToken) {
      headers.set("X-CSRFToken", csrfToken);
    }
  }

  const normalizedPath = path.replace(/\/+(?=\?|$)/, "");

  const response = await fetch(normalizedPath, {
    ...rest,
    method: upperMethod,
    headers,
    credentials: "include",
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    const hasDetail = Boolean(
      payload && typeof payload.detail === "string" && payload.detail
    );
    const detail = hasDetail
      ? (payload.detail as string)
      : `Request failed with status ${response.status}.`;
    const errors =
      payload && payload.errors && typeof payload.errors === "object"
        ? (payload.errors as Record<string, string | string[]>)
        : undefined;
    throw new ApiError(response.status, detail, errors, hasDetail);
  }

  return payload as T;
}
