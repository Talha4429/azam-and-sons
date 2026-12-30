export type FieldErrors = Record<string, string | string[]>;
export type LineErrorMap = Record<string, string | string[]>;

export class ApiError extends Error {
  status: number;
  detail: string;
  errors?: FieldErrors;
  lineErrors?: LineErrorMap[];
  hasDetail: boolean;
  code?: string;

  constructor(
    status: number,
    detail: string,
    errors?: FieldErrors,
    hasDetail = true,
    lineErrors?: LineErrorMap[],
    code?: string
  ) {
    super(detail);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
    this.errors = errors;
    this.hasDetail = hasDetail;
    this.lineErrors = lineErrors;
    this.code = code;
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function extractFieldErrors(source: Record<string, unknown>): {
  fieldErrors: FieldErrors;
  lineErrors?: LineErrorMap[];
  firstMessage?: string;
} {
  const fieldErrors: FieldErrors = {};
  let lineErrors: LineErrorMap[] | undefined;
  let firstMessage: string | undefined;

  for (const [key, val] of Object.entries(source)) {
    if (key === "detail") {
      continue;
    }
    if (key === "lines" && Array.isArray(val)) {
      lineErrors = val.map((item) => {
        if (!isPlainObject(item)) return {};
        const rowErrors: LineErrorMap = {};
        for (const [fieldKey, fieldVal] of Object.entries(item)) {
          if (typeof fieldVal === "string") {
            rowErrors[fieldKey] = fieldVal;
            if (!firstMessage) firstMessage = fieldVal;
          } else if (Array.isArray(fieldVal)) {
            const msgs = fieldVal.filter((m): m is string => typeof m === "string");
            if (msgs.length > 0) {
              rowErrors[fieldKey] = msgs;
              if (!firstMessage) firstMessage = msgs[0];
            }
          }
        }
        return rowErrors;
      });
      continue;
    }
    if (typeof val === "string") {
      fieldErrors[key] = val;
      if (!firstMessage) firstMessage = val;
    } else if (Array.isArray(val)) {
      const msgs = val.filter((m): m is string => typeof m === "string");
      if (msgs.length > 0) {
        fieldErrors[key] = msgs;
        if (!firstMessage) firstMessage = msgs[0];
      }
    }
  }

  return { fieldErrors, lineErrors, firstMessage };
}

const CHANGE_PASSWORD_PATH = "/manager/change-password";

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

  const isFormData = body instanceof FormData;
  if (body !== undefined && !isFormData) {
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
    body: isFormData
      ? body
      : body !== undefined
        ? JSON.stringify(body)
        : undefined,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    const payloadObj = isPlainObject(payload) ? payload : null;
    const hasDetail = Boolean(
      payloadObj && typeof payloadObj.detail === "string" && payloadObj.detail
    );

    const errorSource =
      payloadObj && isPlainObject(payloadObj.errors)
        ? payloadObj.errors
        : payloadObj;

    const extracted = errorSource
      ? extractFieldErrors(errorSource)
      : { fieldErrors: {}, lineErrors: undefined, firstMessage: undefined };

    const detail = hasDetail
      ? (payloadObj!.detail as string)
      : extracted.firstMessage || `Request failed with status ${response.status}.`;

    const code =
      payloadObj && typeof payloadObj.code === "string"
        ? payloadObj.code
        : undefined;

    if (
      response.status === 403 &&
      code === "password_change_required" &&
      typeof window !== "undefined" &&
      window.location.pathname !== CHANGE_PASSWORD_PATH
    ) {
      window.location.assign(CHANGE_PASSWORD_PATH);
      return new Promise<T>(() => {});
    }

    const hasFieldErrors = Object.keys(extracted.fieldErrors).length > 0;
    throw new ApiError(
      response.status,
      detail,
      hasFieldErrors ? extracted.fieldErrors : undefined,
      hasDetail,
      extracted.lineErrors,
      code
    );
  }

  return payload as T;
}
