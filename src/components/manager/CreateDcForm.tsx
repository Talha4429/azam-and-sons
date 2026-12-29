"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch, ApiError, type FieldErrors } from "@/lib/api";
import {
  firstErrorText,
  getLocalTodayIso,
  sanitizeDecimal,
} from "@/lib/manager/format";
import { useUnsavedChanges } from "@/lib/manager/useUnsavedChanges";
import type { DeliverableLine, DocumentDetail } from "@/lib/manager/types";

function hasRemainingQty(value: string): boolean {
  return /[1-9]/.test(value);
}

export default function CreateDcForm({
  poId,
  lines,
}: {
  poId: number;
  lines: DeliverableLine[];
}) {
  const router = useRouter();
  const formId = useId();

  const [date, setDate] = useState(getLocalTodayIso);
  const [biltyNumber, setBiltyNumber] = useState("");
  const [biltyDate, setBiltyDate] = useState("");
  const [biltyThrough, setBiltyThrough] = useState("");
  const [quantities, setQuantities] = useState<Record<number, string>>({});

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [rowErrors, setRowErrors] = useState<Record<number, string>>({});

  const isDirty =
    !submitting &&
    (Object.values(quantities).some((val) => val.trim() !== "") ||
      biltyNumber.trim() !== "" ||
      biltyDate !== "" ||
      biltyThrough.trim() !== "");

  useUnsavedChanges(isDirty);

  function setLineQuantity(poLineId: number, value: string) {
    setQuantities((prev) => ({ ...prev, [poLineId]: value }));
    setRowErrors((prev) => {
      if (!prev[poLineId]) return prev;
      const next = { ...prev };
      delete next[poLineId];
      return next;
    });
  }

  function handleFillRemaining(line: DeliverableLine) {
    if (!hasRemainingQty(line.remaining_quantity)) return;
    setLineQuantity(line.po_line_id, line.remaining_quantity);
  }

  function handleFillAll() {
    const next: Record<number, string> = {};
    for (const line of lines) {
      if (hasRemainingQty(line.remaining_quantity)) {
        next[line.po_line_id] = line.remaining_quantity;
      }
    }
    setQuantities(next);
    setRowErrors({});
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});
    setRowErrors({});

    const payloadQuantities: Record<string, string> = {};
    for (const line of lines) {
      const val = (quantities[line.po_line_id] ?? "").trim();
      if (val) {
        payloadQuantities[String(line.po_line_id)] = val;
      }
    }

    if (Object.keys(payloadQuantities).length === 0) {
      setFormError("Enter a delivery quantity for at least one line.");
      return;
    }

    setSubmitting(true);

    try {
      const created = await apiFetch<DocumentDetail>(
        `/api/documents/${poId}/create-dc`,
        {
          method: "POST",
          body: {
            quantities: payloadQuantities,
            date,
            bilty_number: biltyNumber.trim(),
            bilty_date: biltyDate || null,
            bilty_through: biltyThrough.trim(),
          },
        }
      );
      router.push(`/manager/documents/${created.id}`);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.detail);
        if (err.errors) {
          setFieldErrors(err.errors);
          const matchedRows: Record<number, string> = {};
          for (const line of lines) {
            const key = String(line.po_line_id);
            const msg = firstErrorText(err.errors[key]);
            if (msg) {
              matchedRows[line.po_line_id] = msg;
            }
          }
          if (Object.keys(matchedRows).length > 0) {
            setRowErrors(matchedRows);
          }
        }
      } else {
        setFormError("Unable to create delivery challan. Please try again.");
      }
      setSubmitting(false);
    }
  }

  const dateError = firstErrorText(fieldErrors.date);
  const biltyNumberError = firstErrorText(fieldErrors.bilty_number);
  const biltyDateError = firstErrorText(fieldErrors.bilty_date);
  const biltyThroughError = firstErrorText(fieldErrors.bilty_through);

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div aria-live="polite">
        {formError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {formError}
          </div>
        )}
      </div>

      <section className="rounded-lg border border-gray-200 bg-white p-6 space-y-4">
        <h2 className="font-heading text-lg font-semibold text-navy">
          Delivery Challan Details
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor={`${formId}-date`}
              className="block text-sm font-medium text-navy"
            >
              Date *
            </label>
            <input
              id={`${formId}-date`}
              type="date"
              required
              value={date}
              aria-invalid={Boolean(dateError)}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
            />
            {dateError && (
              <p className="mt-1 text-xs text-red-700">{dateError}</p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${formId}-bilty-number`}
              className="block text-sm font-medium text-navy"
            >
              Bilty Number
            </label>
            <input
              id={`${formId}-bilty-number`}
              type="text"
              value={biltyNumber}
              aria-invalid={Boolean(biltyNumberError)}
              onChange={(e) => setBiltyNumber(e.target.value)}
              className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
            />
            {biltyNumberError && (
              <p className="mt-1 text-xs text-red-700">{biltyNumberError}</p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${formId}-bilty-date`}
              className="block text-sm font-medium text-navy"
            >
              Bilty Date
            </label>
            <input
              id={`${formId}-bilty-date`}
              type="date"
              value={biltyDate}
              aria-invalid={Boolean(biltyDateError)}
              onChange={(e) => setBiltyDate(e.target.value)}
              className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
            />
            {biltyDateError && (
              <p className="mt-1 text-xs text-red-700">{biltyDateError}</p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${formId}-bilty-through`}
              className="block text-sm font-medium text-navy"
            >
              Bilty Through
            </label>
            <input
              id={`${formId}-bilty-through`}
              type="text"
              value={biltyThrough}
              aria-invalid={Boolean(biltyThroughError)}
              onChange={(e) => setBiltyThrough(e.target.value)}
              className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
            />
            {biltyThroughError && (
              <p className="mt-1 text-xs text-red-700">{biltyThroughError}</p>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-gray-200 bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between gap-4">
          <h2 className="font-heading text-lg font-semibold text-navy">
            Deliverable Lines
          </h2>
          <button
            type="button"
            onClick={handleFillAll}
            className="rounded border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-navy hover:bg-mist transition-colors"
          >
            Fill all
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-mist border-b border-gray-200 text-xs uppercase tracking-wide text-steel">
              <tr>
                <th className="px-3 py-3 font-semibold w-12">S/NO</th>
                <th className="px-3 py-3 font-semibold min-w-56">
                  Description
                </th>
                <th className="px-3 py-3 font-semibold">Unit</th>
                <th className="px-3 py-3 font-semibold text-right">Ordered</th>
                <th className="px-3 py-3 font-semibold text-right">
                  Delivered so far
                </th>
                <th className="px-3 py-3 font-semibold text-right">
                  Remaining
                </th>
                <th className="px-3 py-3 font-semibold w-44">Deliver now</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {lines.map((line) => {
                const rowErr = rowErrors[line.po_line_id];
                const canFill = hasRemainingQty(line.remaining_quantity);

                return (
                  <tr key={line.po_line_id} className="align-top">
                    <td className="px-3 py-3 text-steel whitespace-nowrap">
                      {line.line_no}
                    </td>
                    <td className="px-3 py-3 text-navy whitespace-pre-wrap">
                      {line.description}
                    </td>
                    <td className="px-3 py-3 text-steel whitespace-nowrap">
                      {line.unit || "—"}
                    </td>
                    <td className="px-3 py-3 text-right text-navy whitespace-nowrap">
                      {line.ordered_quantity}
                    </td>
                    <td className="px-3 py-3 text-right text-navy whitespace-nowrap">
                      {line.delivered_quantity}
                    </td>
                    <td className="px-3 py-3 text-right font-medium text-navy whitespace-nowrap">
                      {line.remaining_quantity}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1.5">
                        <label
                          htmlFor={`${formId}-qty-${line.po_line_id}`}
                          className="sr-only"
                        >
                          Deliver now for line {line.line_no}
                        </label>
                        <input
                          id={`${formId}-qty-${line.po_line_id}`}
                          type="text"
                          inputMode="decimal"
                          value={quantities[line.po_line_id] ?? ""}
                          aria-invalid={Boolean(rowErr)}
                          onChange={(e) =>
                            setLineQuantity(
                              line.po_line_id,
                              sanitizeDecimal(e.target.value)
                            )
                          }
                          className="w-24 rounded border border-gray-300 px-2.5 py-1.5 text-sm text-navy text-right"
                        />
                        {canFill && (
                          <button
                            type="button"
                            onClick={() => handleFillRemaining(line)}
                            className="rounded border border-gray-300 bg-white px-2 py-1.5 text-xs font-medium text-navy hover:bg-mist whitespace-nowrap"
                          >
                            Fill remaining
                          </button>
                        )}
                      </div>
                      {rowErr && (
                        <p className="mt-1 text-xs text-red-700">{rowErr}</p>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Link
          href={`/manager/documents/${poId}`}
          className="rounded border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-navy hover:bg-mist transition-colors"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={submitting}
          className="rounded bg-brand px-5 py-2 text-sm font-medium text-white hover:bg-brand-dark transition-colors disabled:opacity-60"
        >
          {submitting ? "Creating DC..." : "Create DC draft"}
        </button>
      </div>
    </form>
  );
}
