import type { FieldErrors, LineErrorMap } from "@/lib/api";
import type { DocumentStatus, DocumentType } from "./types";

const moneyFormatter = new Intl.NumberFormat("en-PK", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatMoney(value: string | null | undefined): string {
  if (value === null || value === undefined || value === "") {
    return "—";
  }
  const num = Number(value);
  if (!Number.isFinite(num)) {
    return value;
  }
  return moneyFormatter.format(num);
}

export function formatDate(value: string | null | undefined): string {
  if (!value) {
    return "—";
  }
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  const day = String(parsed.getDate()).padStart(2, "0");
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const year = parsed.getFullYear();
  return `${day}/${month}/${year}`;
}

const dateTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Karachi",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function formatDateTime(value: string | null | undefined): string {
  if (!value) {
    return "—";
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  const parts: Record<string, string> = {};
  for (const part of dateTimeFormatter.formatToParts(parsed)) {
    parts[part.type] = part.value;
  }
  return `${parts.day}/${parts.month}/${parts.year} ${parts.hour}:${parts.minute}`;
}

export function formatEventAction(action: string): string {
  const text = action.replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function formatDocNumber(number: string, revision: number): string {
  return revision > 0 ? `${number} (Rev ${revision})` : number;
}

const PRINT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function formatPrintDate(value: string | null | undefined): string {
  if (!value) {
    return "";
  }
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (isoMatch) {
    const monthIndex = Number(isoMatch[2]) - 1;
    const monthName = PRINT_MONTHS[monthIndex] ?? isoMatch[2];
    return `${isoMatch[3]}-${monthName}-${isoMatch[1]}`;
  }
  return value;
}

export function formatPrintQuantity(value: string | null | undefined): string {
  if (value === null || value === undefined || value === "") {
    return "";
  }
  const trimmed = value.trim();
  const sign = trimmed.startsWith("-") ? "-" : "";
  const unsigned = sign ? trimmed.slice(1) : trimmed;
  const dotIndex = unsigned.indexOf(".");
  const rawInt = dotIndex === -1 ? unsigned : unsigned.slice(0, dotIndex);
  const intPart = (rawInt || "0").replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const decPart = dotIndex === -1 ? "" : unsigned.slice(dotIndex + 1);
  if (decPart.length >= 3 && decPart[2] !== "0") {
    return `${sign}${intPart}.${decPart.slice(0, 3)}`;
  }
  return `${sign}${intPart}.${decPart.padEnd(2, "0").slice(0, 2)}`;
}

function toCents(value: string): number {
  const num = Number(value);
  return Number.isFinite(num) ? Math.round(num * 100) : 0;
}

export function linesSubtotal(
  lines: { quantity: string; rate: string }[]
): number {
  const cents = lines.reduce((sum, line) => {
    const amount = Number(line.quantity) * Number(line.rate);
    return Number.isFinite(amount) ? sum + Math.round(amount * 100) : sum;
  }, 0);
  return cents / 100;
}

export function discountLimitError(
  discount: string,
  subtotal: number
): string | null {
  if (toCents(discount) <= Math.round(subtotal * 100)) {
    return null;
  }
  return `Discount ${formatMoney(discount)} is more than the goods subtotal ${formatMoney(
    String(subtotal)
  )}.`;
}

export function formatGstRate(value: string | null | undefined): string {
  if (value === null || value === undefined || value === "") {
    return "";
  }
  const trimmed = value.trim();
  if (!trimmed.includes(".")) {
    return trimmed;
  }
  return trimmed.replace(/\.?0+$/, "");
}

const TYPE_LABELS: Record<DocumentType, string> = {
  quotation: "Quotation",
  po: "PO",
  dc: "DC",
  bill: "Bill",
};

export function formatDocType(type: DocumentType): string {
  return TYPE_LABELS[type] ?? type;
}

const STATUS_CONFIG: Record<
  DocumentStatus,
  { label: string; className: string }
> = {
  draft: {
    label: "Draft",
    className: "bg-gray-100 text-gray-700 border-gray-300",
  },
  finalized: {
    label: "Finalized",
    className: "bg-green-50 text-green-800 border-green-300",
  },
  void: {
    label: "Void",
    className: "bg-red-50 text-red-800 border-red-300",
  },
  superseded: {
    label: "Superseded",
    className: "bg-amber-50 text-amber-800 border-amber-300",
  },
};

export function getStatusBadge(status: DocumentStatus): {
  label: string;
  className: string;
} {
  return (
    STATUS_CONFIG[status] ?? {
      label: status,
      className: "bg-gray-100 text-gray-700 border-gray-300",
    }
  );
}

const ROLE_LABELS: Record<string, string> = {
  admin: "Admin",
  manager: "Manager",
  accountant: "Accountant",
  data_entry: "Data entry",
};

export function formatRole(role: string): string {
  return ROLE_LABELS[role.toLowerCase()] ?? role.replace(/_/g, " ");
}

export function getLocalTodayIso(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function sanitizeDecimal(value: string): string {
  const cleaned = value.replace(/[^0-9.]/g, "");
  const dotIndex = cleaned.indexOf(".");
  if (dotIndex === -1) {
    return cleaned;
  }
  return (
    cleaned.slice(0, dotIndex + 1) +
    cleaned.slice(dotIndex + 1).replace(/\./g, "")
  );
}

export function sameText(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

export function firstErrorText(
  val: string | string[] | undefined
): string | null {
  if (!val) return null;
  if (typeof val === "string") return val;
  return val[0] ?? null;
}

export function errorBanner(
  err: { detail: string; errors?: FieldErrors; lineErrors?: LineErrorMap[] },
  fieldKeys: string[],
  lineKeys: string[] = []
): string {
  const errors = err.errors ?? {};
  const keys = Object.keys(errors);
  const fieldShown = keys.some((key) => fieldKeys.includes(key));
  const lineShown = (err.lineErrors ?? []).some((row) =>
    Object.keys(row).some((key) => lineKeys.includes(key))
  );
  if (!fieldShown && !lineShown) {
    return err.detail;
  }
  const others = keys
    .filter((key) => !fieldKeys.includes(key))
    .map((key) => firstErrorText(errors[key]))
    .filter((msg): msg is string => Boolean(msg));
  return others.length > 0
    ? others.join(" ")
    : "Please fix the highlighted fields before saving.";
}
