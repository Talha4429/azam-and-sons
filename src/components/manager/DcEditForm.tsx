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
import { firstErrorText, sanitizeDecimal } from "@/lib/manager/format";
import { useUnsavedChanges } from "@/lib/manager/useUnsavedChanges";
import type { DocumentDetail, LineItemRef } from "@/lib/manager/types";
import { LineItemName } from "./ItemThumbnail";

interface DcLineDraft {
  id: number;
  item: LineItemRef | null;
  description: string;
  quantity: string;
  unitName: string;
  packing: string;
}

export default function DcEditForm({
  initialDocument,
}: {
  initialDocument: DocumentDetail;
}) {
  const router = useRouter();
  const formId = useId();

  const [date, setDate] = useState(initialDocument.date);
  const [biltyNumber, setBiltyNumber] = useState(
    initialDocument.bilty_number ?? ""
  );
  const [biltyDate, setBiltyDate] = useState(
    initialDocument.bilty_date ?? ""
  );
  const [biltyThrough, setBiltyThrough] = useState(
    initialDocument.bilty_through ?? ""
  );
  const [notes, setNotes] = useState(initialDocument.notes ?? "");

  const [lines, setLines] = useState<DcLineDraft[]>(() =>
    initialDocument.lines.map((line) => ({
      id: line.id,
      item: line.item ?? null,
      description: line.description,
      quantity: line.quantity,
      unitName: line.unit_name || "—",
      packing: line.packing ?? "",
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

  function updateLine(index: number, patch: Partial<DcLineDraft>) {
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

    lines.forEach((line, idx) => {
      if (!line.description.trim()) {
        nextLineErrors[idx].description = "Description is required.";
        valid = false;
      }
      if (!line.quantity.trim()) {
        nextLineErrors[idx].quantity = "Quantity is required.";
        valid = false;
      }
    });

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
            bilty_number: biltyNumber.trim(),
            bilty_date: biltyDate || null,
            bilty_through: biltyThrough.trim(),
            notes,
            lines: lines.map((line) => ({
              id: line.id,
              description: line.description.trim(),
              quantity: line.quantity.trim(),
              packing: line.packing,
            })),
          },
        }
      );
      setIsDirty(false);
      router.push(`/manager/documents/${saved.id}`);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.detail);
        if (err.errors) setFieldErrors(err.errors);
        if (err.lineErrors) setLineErrors(err.lineErrors);
      } else {
        setFormError("Unable to save delivery challan. Please try again.");
      }
      setSaving(false);
    }
  }

  const dateError = firstErrorText(fieldErrors.date);
  const biltyNumberError = firstErrorText(fieldErrors.bilty_number);
  const biltyDateError = firstErrorText(fieldErrors.bilty_date);
  const biltyThroughError = firstErrorText(fieldErrors.bilty_through);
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
          Delivery Challan Header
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
              onChange={(e) => {
                setBiltyNumber(e.target.value);
                markDirty();
              }}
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
              onChange={(e) => {
                setBiltyDate(e.target.value);
                markDirty();
              }}
              className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
            />
            {biltyDateError && (
              <p className="mt-1 text-xs text-red-700">{biltyDateError}</p>
            )}
          </div>

          <div className="md:col-span-2">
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
              onChange={(e) => {
                setBiltyThrough(e.target.value);
                markDirty();
              }}
              className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
            />
            {biltyThroughError && (
              <p className="mt-1 text-xs text-red-700">{biltyThroughError}</p>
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
                <th className="px-3 py-3 font-semibold w-40">Packing</th>
                <th className="px-3 py-3 font-semibold w-20">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {lines.map((line, index) => {
                const rowErr = lineErrors[index] ?? {};
                const descErr = firstErrorText(rowErr.description);
                const qtyErr = firstErrorText(rowErr.quantity);
                const packingErr = firstErrorText(rowErr.packing);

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
                        htmlFor={`${formId}-line-${index}-packing`}
                        className="sr-only"
                      >
                        Line {index + 1} packing
                      </label>
                      <input
                        id={`${formId}-line-${index}-packing`}
                        type="text"
                        value={line.packing}
                        aria-invalid={Boolean(packingErr)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") e.preventDefault();
                        }}
                        onChange={(e) =>
                          updateLine(index, { packing: e.target.value })
                        }
                        className="w-full rounded border border-gray-300 px-2.5 py-1.5 text-sm text-navy"
                      />
                      {packingErr && (
                        <p className="mt-1 text-xs text-red-700">
                          {packingErr}
                        </p>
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
