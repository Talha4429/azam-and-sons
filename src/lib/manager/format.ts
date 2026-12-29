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
  const dotIndex = trimmed.indexOf(".");
  if (dotIndex === -1) {
    return `${trimmed}.00`;
  }
  const intPart = trimmed.slice(0, dotIndex) || "0";
  const decPart = trimmed.slice(dotIndex + 1);
  if (decPart.length >= 3 && decPart[2] !== "0") {
    return `${intPart}.${decPart.slice(0, 3)}`;
  }
  return `${intPart}.${decPart.padEnd(2, "0").slice(0, 2)}`;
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

export function firstErrorText(
  val: string | string[] | undefined
): string | null {
  if (!val) return null;
  if (typeof val === "string") return val;
  return val[0] ?? null;
}
