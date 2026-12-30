"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  apiFetch,
  ApiError,
  type FieldErrors,
  type LineErrorMap,
} from "@/lib/api";
import {
  discountLimitError,
  errorBanner,
  firstErrorText,
  linesSubtotal,
  sanitizeDecimal,
} from "@/lib/manager/format";
import { useUnsavedChanges } from "@/lib/manager/useUnsavedChanges";
import type { DocumentDetail, LineItemRef } from "@/lib/manager/types";
import { LineItemName } from "./ItemThumbnail";

interface BillLineDraft {
  id: number;
  item: LineItemRef | null;
  description: string;
  quantity: string;
  unitName: string;
  rate: string;
}

const FIELD_ERROR_KEYS = [
  "date",
  "gst_rate",
  "discount",
  "freight",
  "gst_invoice_number",
  "gst_invoice_date",
  "notes",
];
const LINE_ERROR_KEYS = ["description", "quantity", "rate"];

export default function BillEditForm({
  initialDocument,
}: {
  initialDocument: DocumentDetail;
}) {
  const router = useRouter();
  const formId = useId();

  const [date, setDate] = useState(initialDocument.date);
  const [chargeGst, setChargeGst] = useState(
    initialDocument.gst_rate !== null &&
      initialDocument.gst_rate !== undefined &&
      initialDocument.gst_rate !== ""
  );
  const [gstRate, setGstRate] = useState(initialDocument.gst_rate || "18");
  const [discount, setDiscount] = useState(initialDocument.discount ?? "0.00");
  const [freight, setFreight] = useState(initialDocument.freight ?? "0.00");
  const [gstInvoiceNumber, setGstInvoiceNumber] = useState(
    initialDocument.gst_invoice_number ?? ""
  );
  const [gstInvoiceDate, setGstInvoiceDate] = useState(
    initialDocument.gst_invoice_date ?? ""
  );
  const [notes, setNotes] = useState(initialDocument.notes ?? "");

  const [lines, setLines] = useState<BillLineDraft[]>(() =>
    initialDocument.lines.map((line) => ({
      id: line.id,
      item: line.item ?? null,
      description: line.description,
      quantity: line.quantity,
      unitName: line.unit_name || "—",
      rate: line.rate ?? "",
    }))
  );

  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [lineErrors, setLineErrors] = useState<LineErrorMap[]>([]);

  useUnsavedChanges(isDirty);

  function markDirty() {
    if (!isDirty) setIsDirty(true);
  }

  function updateLine(index: number, patch: Partial<BillLineDraft>) {
    setLines((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row))
    );
    setLineErrors((prev) => {
      if (!prev[index]) return prev;
      const copy = [...prev];
      const updated = { ...copy[index] };
      for (const key of Object.keys(patch)) {
        delete updated[key];
      }
      copy[index] = updated;
      return copy;
    });
    markDirty();
  }

  function removeLine(index: number) {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((_, idx) => idx !== index));
    setLineErrors((prev) => prev.filter((_, idx) => idx !== index));
    markDirty();
  }

  function autoResizeTextarea(el: HTMLTextAreaElement) {
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});
    setLineErrors([]);

    const nextFieldErrors: FieldErrors = {};
    const nextLineErrors: LineErrorMap[] = lines.map(() => ({}));
    let valid = true;

    if (!date) {
      nextFieldErrors.date = "Date is required.";
      valid = false;
    }

    if (chargeGst && !gstRate.trim()) {
      nextFieldErrors.gst_rate = "GST rate is required when Charge GST is checked.";
      valid = false;
    }

    lines.forEach((line, idx) => {
      if (!line.description.trim()) {
        nextLineErrors[idx].description = "Description is required.";
        valid = false;
      }
      if (!line.quantity.trim()) {
        nextLineErrors[idx].quantity = "Quantity is required.";
        valid = false;
      }
      if (!line.rate.trim()) {
        nextLineErrors[idx].rate = "Rate is required.";
        valid = false;
      }
    });

    const discountLimit = discountLimitError(discount, linesSubtotal(lines));
    if (discountLimit) {
      nextFieldErrors.discount = discountLimit;
      valid = false;
    }

    if (!valid) {
      setFieldErrors(nextFieldErrors);
      setLineErrors(nextLineErrors);
      setFormError("Please fix the highlighted fields before saving.");
      return;
    }

    setSaving(true);

    try {
      const saved = await apiFetch<DocumentDetail>(
        `/api/documents/${initialDocument.id}`,
        {
          method: "PATCH",
          body: {
            date,
            gst_rate: chargeGst ? gstRate.trim() : null,
            discount: discount.trim() || "0.00",
            freight: freight.trim() || "0.00",
            gst_invoice_number: gstInvoiceNumber.trim(),
            gst_invoice_date: gstInvoiceDate || null,
            notes,
            lines: lines.map((line) => ({
              id: line.id,
              description: line.description.trim(),
              quantity: line.quantity.trim(),
              rate: line.rate.trim(),
            })),
          },
        }
      );
      setIsDirty(false);
      router.push(`/manager/documents/${saved.id}`);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(errorBanner(err, FIELD_ERROR_KEYS, LINE_ERROR_KEYS));
        if (err.errors) setFieldErrors(err.errors);
        if (err.lineErrors) setLineErrors(err.lineErrors);
      } else {
        setFormError("Unable to save bill. Please try again.");
      }
      setSaving(false);
    }
  }

  const dateError = firstErrorText(fieldErrors.date);
  const gstRateError = firstErrorText(fieldErrors.gst_rate);
  const discountError = firstErrorText(fieldErrors.discount);
  const freightError = firstErrorText(fieldErrors.freight);
  const gstInvNumError = firstErrorText(fieldErrors.gst_invoice_number);
  const gstInvDateError = firstErrorText(fieldErrors.gst_invoice_date);
  const notesError = firstErrorText(fieldErrors.notes);

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div aria-live="polite">
        {formError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {formError}
          </div>
        )}
      </div>

      <section className="rounded-lg border border-gray-200 bg-white p-6 space-y-5">
        <h2 className="font-heading text-lg font-semibold text-navy">
          Bill Header
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor={`${formId}-party`}
              className="block text-sm font-medium text-navy"
            >
              Customer
            </label>
            <input
              id={`${formId}-party`}
              type="text"
              readOnly
              value={initialDocument.party_name}
              className="mt-1.5 w-full rounded border border-gray-300 bg-mist px-3 py-2 text-sm text-navy"
            />
          </div>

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
              onChange={(e) => {
                setDate(e.target.value);
                markDirty();
              }}
              className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
            />
            {dateError && (
              <p className="mt-1 text-xs text-red-700">{dateError}</p>
            )}
          </div>

          <div className="flex items-start gap-3 pt-1">
            <div className="flex items-center gap-2 pt-2">
              <input
                id={`${formId}-charge-gst`}
                type="checkbox"
                checked={chargeGst}
                onChange={(e) => {
                  setChargeGst(e.target.checked);
                  markDirty();
                }}
                className="h-4 w-4 rounded border-gray-300 text-brand"
              />
              <label
                htmlFor={`${formId}-charge-gst`}
                className="text-sm font-medium text-navy whitespace-nowrap"
              >
                Charge GST
              </label>
            </div>

            {chargeGst && (
              <div className="flex-1">
                <label
                  htmlFor={`${formId}-gst-rate`}
                  className="block text-xs font-medium text-steel"
                >
                  GST Rate (%)
                </label>
                <input
                  id={`${formId}-gst-rate`}
                  type="text"
                  inputMode="decimal"
                  value={gstRate}
                  aria-invalid={Boolean(gstRateError)}
                  onChange={(e) => {
                    setGstRate(sanitizeDecimal(e.target.value));
                    markDirty();
                  }}
                  className="mt-1 w-full rounded border border-gray-300 px-3 py-1.5 text-sm text-navy"
                />
                {gstRateError && (
                  <p className="mt-1 text-xs text-red-700">{gstRateError}</p>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor={`${formId}-discount`}
                className="block text-sm font-medium text-navy"
              >
                Discount
              </label>
              <input
                id={`${formId}-discount`}
                type="text"
                inputMode="decimal"
                value={discount}
                aria-invalid={Boolean(discountError)}
                onChange={(e) => {
                  setDiscount(sanitizeDecimal(e.target.value));
                  markDirty();
                }}
                className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
              />
              {discountError && (
                <p className="mt-1 text-xs text-red-700">{discountError}</p>
              )}
            </div>

            <div>
              <label
                htmlFor={`${formId}-freight`}
                className="block text-sm font-medium text-navy"
              >
                Freight
              </label>
              <input
                id={`${formId}-freight`}
                type="text"
                inputMode="decimal"
                value={freight}
                aria-invalid={Boolean(freightError)}
                onChange={(e) => {
                  setFreight(sanitizeDecimal(e.target.value));
                  markDirty();
                }}
                className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
              />
              {freightError && (
                <p className="mt-1 text-xs text-red-700">{freightError}</p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor={`${formId}-gst-inv-num`}
              className="block text-sm font-medium text-navy"
            >
              GST Invoice Number
            </label>
            <input
              id={`${formId}-gst-inv-num`}
              type="text"
              value={gstInvoiceNumber}
              aria-invalid={Boolean(gstInvNumError)}
              onChange={(e) => {
                setGstInvoiceNumber(e.target.value);
                markDirty();
              }}
              className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
            />
            {gstInvNumError && (
              <p className="mt-1 text-xs text-red-700">{gstInvNumError}</p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${formId}-gst-inv-date`}
              className="block text-sm font-medium text-navy"
            >
              GST Invoice Date
            </label>
            <input
              id={`${formId}-gst-inv-date`}
              type="date"
              value={gstInvoiceDate}
              aria-invalid={Boolean(gstInvDateError)}
              onChange={(e) => {
                setGstInvoiceDate(e.target.value);
                markDirty();
              }}
              className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
            />
            {gstInvDateError && (
              <p className="mt-1 text-xs text-red-700">{gstInvDateError}</p>
            )}
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor={`${formId}-notes`}
              className="block text-sm font-medium text-navy"
            >
              Notes
            </label>
            <textarea
              id={`${formId}-notes`}
              rows={2}
              value={notes}
              aria-invalid={Boolean(notesError)}
              onChange={(e) => {
                setNotes(e.target.value);
                markDirty();
              }}
              className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
            />
            {notesError && (
              <p className="mt-1 text-xs text-red-700">{notesError}</p>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-gray-200 bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="font-heading text-lg font-semibold text-navy">
            Line Items
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-mist border-b border-gray-200 text-xs uppercase tracking-wide text-steel">
              <tr>
                <th className="px-3 py-3 font-semibold w-12">S/NO</th>
                <th className="px-3 py-3 font-semibold min-w-64">
                  Description *
                </th>
                <th className="px-3 py-3 font-semibold w-28">Quantity *</th>
                <th className="px-3 py-3 font-semibold w-24">Unit</th>
                <th className="px-3 py-3 font-semibold w-32">Rate *</th>
                <th className="px-3 py-3 font-semibold w-20">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {lines.map((line, index) => {
                const rowErr = lineErrors[index] ?? {};
                const descErr = firstErrorText(rowErr.description);
                const qtyErr = firstErrorText(rowErr.quantity);
                const rateErr = firstErrorText(rowErr.rate);

                return (
                  <tr key={line.id} className="align-top">
                    <td className="px-3 py-3 text-steel font-medium">
                      {index + 1}
                    </td>

                    <td className="px-3 py-2">
                      <label
                        htmlFor={`${formId}-line-${index}-desc`}
                        className="sr-only"
                      >
                        Line {index + 1} description
                      </label>
                      <textarea
                        id={`${formId}-line-${index}-desc`}
                        rows={1}
                        required
                        value={line.description}
                        aria-invalid={Boolean(descErr)}
                        onChange={(e) => {
                          autoResizeTextarea(e.currentTarget);
                          updateLine(index, { description: e.target.value });
                        }}
                        className="w-full rounded border border-gray-300 px-2.5 py-1.5 text-sm text-navy resize-none overflow-hidden"
                      />
                      {descErr && (
                        <p className="mt-1 text-xs text-red-700">{descErr}</p>
                      )}
                      <LineItemName
                        item={line.item}
                        description={line.description}
                      />
                    </td>

                    <td className="px-3 py-2">
                      <label
                        htmlFor={`${formId}-line-${index}-qty`}
                        className="sr-only"
                      >
                        Line {index + 1} quantity
                      </label>
                      <input
                        id={`${formId}-line-${index}-qty`}
                        type="text"
                        inputMode="decimal"
                        required
                        value={line.quantity}
                        aria-invalid={Boolean(qtyErr)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") e.preventDefault();
                        }}
                        onChange={(e) =>
                          updateLine(index, {
                            quantity: sanitizeDecimal(e.target.value),
                          })
                        }
                        className="w-full rounded border border-gray-300 px-2.5 py-1.5 text-sm text-navy text-right"
                      />
                      {qtyErr && (
                        <p className="mt-1 text-xs text-red-700">{qtyErr}</p>
                      )}
                    </td>

                    <td className="px-3 py-3 text-steel whitespace-nowrap">
                      {line.unitName}
                    </td>

                    <td className="px-3 py-2">
                      <label
                        htmlFor={`${formId}-line-${index}-rate`}
                        className="sr-only"
                      >
                        Line {index + 1} rate
                      </label>
                      <input
                        id={`${formId}-line-${index}-rate`}
                        type="text"
                        inputMode="decimal"
                        required
                        value={line.rate}
                        aria-invalid={Boolean(rateErr)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") e.preventDefault();
                        }}
                        onChange={(e) =>
                          updateLine(index, {
                            rate: sanitizeDecimal(e.target.value),
                          })
                        }
                        className="w-full rounded border border-gray-300 px-2.5 py-1.5 text-sm text-navy text-right"
                      />
                      {rateErr && (
                        <p className="mt-1 text-xs text-red-700">{rateErr}</p>
                      )}
                    </td>

                    <td className="px-3 py-2">
                      <button
                        type="button"
                        disabled={lines.length <= 1}
                        onClick={() => removeLine(index)}
                        className="rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-40 disabled:pointer-events-none"
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="px-6 py-3 bg-mist/60 border-t border-gray-200 text-xs text-steel">
          Totals and terms are calculated and filled in when you save.
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Link
          href={`/manager/documents/${initialDocument.id}`}
          className="rounded border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-navy hover:bg-mist transition-colors"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={saving}
          className="rounded bg-brand px-5 py-2 text-sm font-medium text-white hover:bg-brand-dark transition-colors disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save as draft"}
        </button>
      </div>
    </form>
  );
}
