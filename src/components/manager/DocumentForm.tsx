"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch, ApiError, type FieldErrors, type LineErrorMap } from "@/lib/api";
import {
  discountLimitError,
  errorBanner,
  firstErrorText,
  getLocalTodayIso,
  linesSubtotal,
  sanitizeDecimal,
} from "@/lib/manager/format";
import { useUnsavedChanges } from "@/lib/manager/useUnsavedChanges";
import type {
  DocumentDetail,
  Item,
  LineItemRef,
  Party,
  Project,
  Unit,
} from "@/lib/manager/types";
import PartyPicker from "./PartyPicker";
import ItemPicker from "./ItemPicker";

interface LineDraft {
  key: string;
  id?: number;
  item: LineItemRef | null;
  description: string;
  quantity: string;
  unit: string;
  rate: string;
}

function findDefaultUnitId(units: Unit[]): string {
  const nos = units.find(
    (u) =>
      u.name.trim().toLowerCase() === "nos" ||
      u.short_name.trim().toLowerCase() === "nos"
  );
  return nos ? String(nos.id) : "";
}

function createEmptyLine(key: string, defaultUnitId: string): LineDraft {
  return {
    key,
    item: null,
    description: "",
    quantity: "",
    unit: defaultUnitId,
    rate: "",
  };
}

const FIELD_ERROR_KEYS = [
  "party",
  "date",
  "contact",
  "inquiry_reference",
  "inquiry_date",
  "due_date",
  "validity_days",
  "customer_po_number",
  "customer_po_date",
  "project",
  "discount",
  "notes",
];
const LINE_ERROR_KEYS = ["item", "description", "quantity", "unit", "rate"];

export default function DocumentForm({
  mode,
  documentType,
  initialDocument,
  initialParty,
  units,
  projects,
}: {
  mode: "create" | "edit";
  documentType: "quotation" | "po";
  initialDocument?: DocumentDetail;
  initialParty?: Party | null;
  units: Unit[];
  projects: Project[];
}) {
  const router = useRouter();
  const formId = useId();
  const defaultUnitId = findDefaultUnitId(units);
  const nextKeyRef = useRef(1);

  function nextLineKey(): string {
    const key = `line-${nextKeyRef.current}`;
    nextKeyRef.current += 1;
    return key;
  }

  const [selectedParty, setSelectedParty] = useState<Party | null>(
    initialParty ?? null
  );

  const initialContactId = (() => {
    if (
      initialDocument?.contact !== undefined &&
      initialDocument.contact !== null
    ) {
      return String(initialDocument.contact);
    }
    if (initialParty && initialDocument?.contact_name) {
      const match = initialParty.contacts.find(
        (c) => c.name === initialDocument.contact_name
      );
      if (match) return String(match.id);
    }
    return "";
  })();

  const [contactId, setContactId] = useState(initialContactId);
  const [date, setDate] = useState(
    initialDocument?.date ?? getLocalTodayIso()
  );
  const [inquiryReference, setInquiryReference] = useState(
    initialDocument?.inquiry_reference ?? ""
  );
  const [inquiryDate, setInquiryDate] = useState(
    initialDocument?.inquiry_date ?? ""
  );
  const [dueDate, setDueDate] = useState(initialDocument?.due_date ?? "");
  const [validityDays, setValidityDays] = useState(
    String(initialDocument?.validity_days ?? 15)
  );
  const [customerPoNumber, setCustomerPoNumber] = useState(
    initialDocument?.customer_po_number ?? ""
  );
  const [customerPoDate, setCustomerPoDate] = useState(
    initialDocument?.customer_po_date ?? ""
  );
  const [projectId, setProjectId] = useState(
    initialDocument?.project ? String(initialDocument.project) : ""
  );
  const [discount, setDiscount] = useState(
    initialDocument?.discount && initialDocument.discount !== "0.00"
      ? initialDocument.discount
      : ""
  );
  const [notes, setNotes] = useState(initialDocument?.notes ?? "");

  const [lines, setLines] = useState<LineDraft[]>(() => {
    if (initialDocument && initialDocument.lines.length > 0) {
      return initialDocument.lines.map((line, index) => ({
        key: `existing-${line.id}-${index}`,
        id: line.id,
        item: line.item ?? null,
        description: line.description,
        quantity: line.quantity,
        unit:
          line.unit !== null && line.unit !== undefined
            ? String(line.unit)
            : "",
        rate: line.rate ?? "",
      }));
    }
    return [createEmptyLine("line-0", defaultUnitId)];
  });

  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [lineErrors, setLineErrors] = useState<LineErrorMap[]>([]);

  const descriptionRefs = useRef<Array<HTMLTextAreaElement | null>>([]);
  const pendingFocusRowRef = useRef<number | null>(null);

  useEffect(() => {
    if (pendingFocusRowRef.current !== null) {
      const target = descriptionRefs.current[pendingFocusRowRef.current];
      pendingFocusRowRef.current = null;
      if (target) {
        target.focus();
      }
    }
  }, [lines.length]);

  useUnsavedChanges(isDirty);

  function markDirty() {
    if (!isDirty) setIsDirty(true);
  }

  function handleSelectParty(party: Party) {
    setSelectedParty(party);
    setContactId("");
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.party;
      return next;
    });
    markDirty();
  }

  function handleClearParty() {
    setSelectedParty(null);
    setContactId("");
    markDirty();
  }

  function updateLine(index: number, patch: Partial<LineDraft>) {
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

  function handleSelectItem(index: number, item: Item) {
    const line = lines[index];
    const patch: Partial<LineDraft> = {
      item: { id: item.id, name: item.name, thumbnail_url: item.thumbnail_url },
    };
    if (item.default_unit) {
      patch.unit = String(item.default_unit);
    }
    const description = line.description.trim();
    if (!description || (line.item && description === line.item.name.trim())) {
      patch.description = item.name;
    }
    updateLine(index, patch);

    const target = descriptionRefs.current[index];
    if (target) {
      target.focus();
      requestAnimationFrame(() => autoResizeTextarea(target));
    }
  }

  function addLine(focusNewRow = false) {
    const newIndex = lines.length;
    if (focusNewRow) {
      pendingFocusRowRef.current = newIndex;
    }
    setLines((prev) => [...prev, createEmptyLine(nextLineKey(), defaultUnitId)]);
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

  function handleLineInputKeyDown(
    event: React.KeyboardEvent<HTMLInputElement | HTMLSelectElement>,
    rowIndex: number,
    isLastCell: boolean
  ) {
    if (event.key !== "Enter") {
      return;
    }
    event.preventDefault();
    if (isLastCell && rowIndex === lines.length - 1) {
      addLine(true);
    }
  }

  function validateClient(): boolean {
    const nextFieldErrors: FieldErrors = {};
    const nextLineErrors: LineErrorMap[] = lines.map(() => ({}));
    let valid = true;

    if (!selectedParty) {
      nextFieldErrors.party = "Please select a customer from the list.";
      valid = false;
    }

    if (!date) {
      nextFieldErrors.date = "Date is required.";
      valid = false;
    }

    if (documentType === "quotation") {
      const days = Number(validityDays);
      if (!/^\d+$/.test(validityDays) || days < 1 || days > 365) {
        nextFieldErrors.validity_days =
          "Enter a whole number of days from 1 to 365.";
        valid = false;
      }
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
    }
    return valid;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});
    setLineErrors([]);

    if (!validateClient()) {
      return;
    }

    setSaving(true);

    const payloadLines = lines.map((line) => {
      const item: Record<string, unknown> = {
        item: line.item?.id ?? null,
        description: line.description.trim(),
        quantity: line.quantity.trim(),
        unit: line.unit ? Number(line.unit) : null,
        rate: line.rate.trim(),
      };
      if (mode === "edit" && line.id !== undefined) {
        item.id = line.id;
      }
      return item;
    });

    const body: Record<string, unknown> = {
      contact: contactId ? Number(contactId) : null,
      date,
      project: projectId ? Number(projectId) : null,
      discount: discount.trim() || "0.00",
      notes,
      lines: payloadLines,
    };

    if (documentType === "quotation") {
      body.inquiry_reference = inquiryReference.trim();
      body.inquiry_date = inquiryDate || null;
      body.due_date = dueDate || null;
      body.validity_days = Number(validityDays);
    } else {
      body.customer_po_number = customerPoNumber.trim();
      body.customer_po_date = customerPoDate || null;
    }

    if (mode === "create") {
      body.document_type = documentType;
      body.party = selectedParty!.id;
    }

    try {
      const saved =
        mode === "create"
          ? await apiFetch<DocumentDetail>("/api/documents", {
              method: "POST",
              body,
            })
          : await apiFetch<DocumentDetail>(
              `/api/documents/${initialDocument!.id}`,
              {
                method: "PATCH",
                body,
              }
            );

      setIsDirty(false);
      router.push(`/manager/documents/${saved.id}`);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(errorBanner(err, FIELD_ERROR_KEYS, LINE_ERROR_KEYS));
        if (err.errors) {
          setFieldErrors(err.errors);
        }
        if (err.lineErrors) {
          setLineErrors(err.lineErrors);
        }
      } else {
        setFormError("Unable to save document. Please try again.");
      }
      setSaving(false);
    }
  }

  const contacts = selectedParty?.contacts ?? [];
  const partyError = firstErrorText(fieldErrors.party);
  const dateError = firstErrorText(fieldErrors.date);
  const contactError = firstErrorText(fieldErrors.contact);
  const inquiryRefError = firstErrorText(fieldErrors.inquiry_reference);
  const inquiryDateError = firstErrorText(fieldErrors.inquiry_date);
  const dueDateError = firstErrorText(fieldErrors.due_date);
  const validityError = firstErrorText(fieldErrors.validity_days);
  const dueDateEarly = Boolean(dueDate && date && dueDate < date);
  const customerPoNumError = firstErrorText(fieldErrors.customer_po_number);
  const customerPoDateError = firstErrorText(fieldErrors.customer_po_date);
  const projectError = firstErrorText(fieldErrors.project);
  const showProject = projects.length > 0 || Boolean(initialDocument?.project);
  const discountError = firstErrorText(fieldErrors.discount);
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
          Customer &amp; Header
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <PartyPicker
            inputId={`${formId}-party`}
            selectedParty={selectedParty}
            onSelectParty={handleSelectParty}
            onClearParty={handleClearParty}
            initialQuery={initialDocument?.party_name ?? ""}
            readOnly={mode === "edit"}
            error={partyError}
          />

          <div>
            <label
              htmlFor={`${formId}-contact`}
              className="block text-sm font-medium text-navy"
            >
              Contact
            </label>
            <select
              id={`${formId}-contact`}
              value={contactId}
              disabled={!selectedParty}
              aria-invalid={Boolean(contactError)}
              onChange={(e) => {
                setContactId(e.target.value);
                markDirty();
              }}
              className="mt-1.5 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm text-navy disabled:bg-mist disabled:text-steel"
            >
              <option value="">None</option>
              {contacts.map((contact) => (
                <option key={contact.id} value={String(contact.id)}>
                  {contact.name}
                  {contact.designation ? ` (${contact.designation})` : ""}
                </option>
              ))}
            </select>
            {contactError && (
              <p className="mt-1 text-xs text-red-700">{contactError}</p>
            )}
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
              aria-describedby={dateError ? `${formId}-date-err` : undefined}
              onChange={(e) => {
                setDate(e.target.value);
                markDirty();
              }}
              className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
            />
            {dateError && (
              <p id={`${formId}-date-err`} className="mt-1 text-xs text-red-700">
                {dateError}
              </p>
            )}
          </div>

          {showProject && (
            <div>
              <label
                htmlFor={`${formId}-project`}
                className="block text-sm font-medium text-navy"
              >
                Project (optional)
              </label>
              <select
                id={`${formId}-project`}
                value={projectId}
                aria-invalid={Boolean(projectError)}
                aria-describedby={`${formId}-project-hint`}
                onChange={(e) => {
                  setProjectId(e.target.value);
                  markDirty();
                }}
                className="mt-1.5 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm text-navy"
              >
                <option value="">None</option>
                {projects.map((project) => (
                  <option key={project.id} value={String(project.id)}>
                    {project.name}
                  </option>
                ))}
              </select>
              <p id={`${formId}-project-hint`} className="mt-1 text-xs text-steel">
                Only if this order belongs to a named job or site of the customer.
              </p>
              {projectError && (
                <p className="mt-1 text-xs text-red-700">{projectError}</p>
              )}
            </div>
          )}

          {documentType === "quotation" ? (
            <>
              <div>
                <label
                  htmlFor={`${formId}-inquiry-ref`}
                  className="block text-sm font-medium text-navy"
                >
                  Inquiry Reference
                </label>
                <input
                  id={`${formId}-inquiry-ref`}
                  type="text"
                  value={inquiryReference}
                  aria-invalid={Boolean(inquiryRefError)}
                  onChange={(e) => {
                    setInquiryReference(e.target.value);
                    markDirty();
                  }}
                  className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
                />
                {inquiryRefError && (
                  <p className="mt-1 text-xs text-red-700">{inquiryRefError}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`${formId}-inquiry-date`}
                  className="block text-sm font-medium text-navy"
                >
                  Inquiry Date
                </label>
                <input
                  id={`${formId}-inquiry-date`}
                  type="date"
                  value={inquiryDate}
                  aria-invalid={Boolean(inquiryDateError)}
                  onChange={(e) => {
                    setInquiryDate(e.target.value);
                    markDirty();
                  }}
                  className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
                />
                {inquiryDateError && (
                  <p className="mt-1 text-xs text-red-700">
                    {inquiryDateError}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`${formId}-due-date`}
                  className="block text-sm font-medium text-navy"
                >
                  Due Date
                </label>
                <input
                  id={`${formId}-due-date`}
                  type="date"
                  value={dueDate}
                  aria-invalid={Boolean(dueDateError)}
                  onChange={(e) => {
                    setDueDate(e.target.value);
                    setFieldErrors((prev) => {
                      const next = { ...prev };
                      delete next.due_date;
                      return next;
                    });
                    markDirty();
                  }}
                  className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
                />
                {dueDateError && (
                  <p className="mt-1 text-xs text-red-700">{dueDateError}</p>
                )}
                {!dueDateError && dueDateEarly && (
                  <p className="mt-1 text-xs text-amber-700">
                    The due date is earlier than the quotation date.
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`${formId}-validity`}
                  className="block text-sm font-medium text-navy"
                >
                  Rates valid for (days) *
                </label>
                <input
                  id={`${formId}-validity`}
                  type="text"
                  inputMode="numeric"
                  required
                  value={validityDays}
                  aria-invalid={Boolean(validityError)}
                  aria-describedby={`${formId}-validity-hint`}
                  onChange={(e) => {
                    setValidityDays(e.target.value.replace(/\D/g, ""));
                    setFieldErrors((prev) => {
                      const next = { ...prev };
                      delete next.validity_days;
                      return next;
                    });
                    markDirty();
                  }}
                  className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
                />
                <p
                  id={`${formId}-validity-hint`}
                  className="mt-1 text-xs text-steel"
                >
                  Used in the terms and conditions.
                </p>
                {validityError && (
                  <p className="mt-1 text-xs text-red-700">{validityError}</p>
                )}
              </div>
            </>
          ) : (
            <>
              <div>
                <label
                  htmlFor={`${formId}-customer-po-num`}
                  className="block text-sm font-medium text-navy"
                >
                  Customer PO Number
                </label>
                <input
                  id={`${formId}-customer-po-num`}
                  type="text"
                  value={customerPoNumber}
                  aria-invalid={Boolean(customerPoNumError)}
                  onChange={(e) => {
                    setCustomerPoNumber(e.target.value);
                    markDirty();
                  }}
                  className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
                />
                {customerPoNumError && (
                  <p className="mt-1 text-xs text-red-700">
                    {customerPoNumError}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`${formId}-customer-po-date`}
                  className="block text-sm font-medium text-navy"
                >
                  Customer PO Date
                </label>
                <input
                  id={`${formId}-customer-po-date`}
                  type="date"
                  value={customerPoDate}
                  aria-invalid={Boolean(customerPoDateError)}
                  onChange={(e) => {
                    setCustomerPoDate(e.target.value);
                    markDirty();
                  }}
                  className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
                />
                {customerPoDateError && (
                  <p className="mt-1 text-xs text-red-700">
                    {customerPoDateError}
                  </p>
                )}
              </div>
            </>
          )}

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
              placeholder="0.00"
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
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between gap-4">
          <h2 className="font-heading text-lg font-semibold text-navy">
            Line Items
          </h2>
          <button
            type="button"
            onClick={() => addLine(true)}
            className="rounded border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-navy hover:bg-mist transition-colors"
          >
            Add line
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-mist border-b border-gray-200 text-xs uppercase tracking-wide text-steel">
              <tr>
                <th className="px-3 py-3 font-semibold w-12">S/NO</th>
                <th className="px-3 py-3 font-semibold w-48">Item</th>
                <th className="px-3 py-3 font-semibold min-w-56">
                  Description *
                </th>
                <th className="px-3 py-3 font-semibold w-28">Quantity *</th>
                <th className="px-3 py-3 font-semibold w-28">Unit</th>
                <th className="px-3 py-3 font-semibold w-28">Rate *</th>
                <th className="px-3 py-3 font-semibold w-20">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {lines.map((line, index) => {
                const rowErr = lineErrors[index] ?? {};
                const itemErr = firstErrorText(rowErr.item);
                const descErr = firstErrorText(rowErr.description);
                const qtyErr = firstErrorText(rowErr.quantity);
                const unitErr = firstErrorText(rowErr.unit);
                const rateErr = firstErrorText(rowErr.rate);

                return (
                  <tr key={line.key} className="align-top">
                    <td className="px-3 py-3 text-steel font-medium">
                      {index + 1}
                    </td>

                    <td className="px-3 py-2">
                      <ItemPicker
                        inputId={`${formId}-line-${index}-item`}
                        label={`Line ${index + 1} item`}
                        selectedItem={line.item}
                        units={units}
                        onSelect={(item) => handleSelectItem(index, item)}
                        onClear={() => updateLine(index, { item: null })}
                        error={itemErr}
                      />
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
                        ref={(el) => {
                          descriptionRefs.current[index] = el;
                        }}
                        rows={1}
                        required
                        value={line.description}
                        aria-invalid={Boolean(descErr)}
                        aria-describedby={
                          descErr ? `${formId}-line-${index}-desc-err` : undefined
                        }
                        onChange={(e) => {
                          autoResizeTextarea(e.currentTarget);
                          updateLine(index, { description: e.target.value });
                        }}
                        className="w-full rounded border border-gray-300 px-2.5 py-1.5 text-sm text-navy resize-none overflow-hidden"
                      />
                      {descErr && (
                        <p
                          id={`${formId}-line-${index}-desc-err`}
                          className="mt-1 text-xs text-red-700"
                        >
                          {descErr}
                        </p>
                      )}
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
                        aria-describedby={
                          qtyErr ? `${formId}-line-${index}-qty-err` : undefined
                        }
                        onKeyDown={(e) => handleLineInputKeyDown(e, index, false)}
                        onChange={(e) =>
                          updateLine(index, {
                            quantity: sanitizeDecimal(e.target.value),
                          })
                        }
                        className="w-full rounded border border-gray-300 px-2.5 py-1.5 text-sm text-navy text-right"
                      />
                      {qtyErr && (
                        <p
                          id={`${formId}-line-${index}-qty-err`}
                          className="mt-1 text-xs text-red-700"
                        >
                          {qtyErr}
                        </p>
                      )}
                    </td>

                    <td className="px-3 py-2">
                      <label
                        htmlFor={`${formId}-line-${index}-unit`}
                        className="sr-only"
                      >
                        Line {index + 1} unit
                      </label>
                      <select
                        id={`${formId}-line-${index}-unit`}
                        value={line.unit}
                        aria-invalid={Boolean(unitErr)}
                        aria-describedby={
                          unitErr ? `${formId}-line-${index}-unit-err` : undefined
                        }
                        onKeyDown={(e) => handleLineInputKeyDown(e, index, false)}
                        onChange={(e) =>
                          updateLine(index, { unit: e.target.value })
                        }
                        className="w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-navy"
                      >
                        <option value="">—</option>
                        {units.map((u) => (
                          <option key={u.id} value={String(u.id)}>
                            {u.short_name || u.name}
                          </option>
                        ))}
                      </select>
                      {unitErr && (
                        <p
                          id={`${formId}-line-${index}-unit-err`}
                          className="mt-1 text-xs text-red-700"
                        >
                          {unitErr}
                        </p>
                      )}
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
                        aria-describedby={
                          rateErr ? `${formId}-line-${index}-rate-err` : undefined
                        }
                        onKeyDown={(e) => handleLineInputKeyDown(e, index, true)}
                        onChange={(e) =>
                          updateLine(index, {
                            rate: sanitizeDecimal(e.target.value),
                          })
                        }
                        className="w-full rounded border border-gray-300 px-2.5 py-1.5 text-sm text-navy text-right"
                      />
                      {rateErr && (
                        <p
                          id={`${formId}-line-${index}-rate-err`}
                          className="mt-1 text-xs text-red-700"
                        >
                          {rateErr}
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

        <div className="px-6 py-3 bg-mist/60 border-t border-gray-200 text-xs text-steel">
          Totals and terms are calculated and filled in when you save.
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Link
          href={
            mode === "edit" && initialDocument
              ? `/manager/documents/${initialDocument.id}`
              : "/manager/documents"
          }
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
