"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch, ApiError, type FieldErrors, type LineErrorMap } from "@/lib/api";
import { getLocalTodayIso } from "@/lib/manager/format";
import type {
  DocumentDetail,
  PaginatedResponse,
  Party,
  Project,
  Unit,
} from "@/lib/manager/types";

interface LineDraft {
  key: string;
  id?: number;
  description: string;
  quantity: string;
  unit: string;
  rate: string;
}

function sanitizeDecimal(value: string): string {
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

function findDefaultUnitId(units: Unit[]): string {
  const nos = units.find(
    (u) =>
      u.name.trim().toLowerCase() === "nos" ||
      u.short_name.trim().toLowerCase() === "nos"
  );
  return nos ? String(nos.id) : "";
}

function firstErrorText(val: string | string[] | undefined): string | null {
  if (!val) return null;
  if (typeof val === "string") return val;
  return val[0] ?? null;
}

function createEmptyLine(key: string, defaultUnitId: string): LineDraft {
  return {
    key,
    description: "",
    quantity: "",
    unit: defaultUnitId,
    rate: "",
  };
}

export default function QuotationForm({
  mode,
  initialDocument,
  initialParty,
  units,
  projects,
}: {
  mode: "create" | "edit";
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
  const [partyQuery, setPartyQuery] = useState(
    initialParty?.name ?? initialDocument?.party_name ?? ""
  );
  const [partyResults, setPartyResults] = useState<Party[]>([]);
  const [partySearching, setPartySearching] = useState(false);
  const [partyDropdownOpen, setPartyDropdownOpen] = useState(false);

  const initialContactId = (() => {
    if (initialDocument?.contact !== undefined && initialDocument.contact !== null) {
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
        description: line.description,
        quantity: line.quantity,
        unit: line.unit !== null && line.unit !== undefined ? String(line.unit) : "",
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

  useEffect(() => {
    if (!isDirty) return;
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  useEffect(() => {
    if (mode === "edit" || !partyDropdownOpen) {
      return;
    }
    const trimmed = partyQuery.trim();
    const timer = setTimeout(() => {
      let cancelled = false;
      setPartySearching(true);
      const qs = new URLSearchParams({ is_customer: "true" });
      if (trimmed) {
        qs.set("search", trimmed);
      }
      apiFetch<PaginatedResponse<Party>>(`/api/parties?${qs.toString()}`)
        .then((res) => {
          if (cancelled) return;
          setPartyResults(res.results);
          setPartySearching(false);
        })
        .catch(() => {
          if (cancelled) return;
          setPartyResults([]);
          setPartySearching(false);
        });
      return () => {
        cancelled = true;
      };
    }, 250);

    return () => clearTimeout(timer);
  }, [partyQuery, partyDropdownOpen, mode]);

  function markDirty() {
    if (!isDirty) setIsDirty(true);
  }

  function handleSelectParty(party: Party) {
    setSelectedParty(party);
    setPartyQuery(party.name);
    setPartyDropdownOpen(false);
    setContactId("");
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.party;
      return next;
    });
    markDirty();
  }

  function handlePartyInputChange(value: string) {
    setPartyQuery(value);
    if (selectedParty && value !== selectedParty.name) {
      setSelectedParty(null);
      setContactId("");
    }
    setPartyDropdownOpen(true);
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
      inquiry_reference: inquiryReference.trim(),
      inquiry_date: inquiryDate || null,
      discount: discount.trim() || "0.00",
      notes,
      lines: payloadLines,
    };

    if (mode === "create") {
      body.document_type = "quotation";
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
        setFormError(err.detail);
        if (err.errors) {
          setFieldErrors(err.errors);
        }
        if (err.lineErrors) {
          setLineErrors(err.lineErrors);
        }
      } else {
        setFormError("Unable to save quotation. Please try again.");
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
  const projectError = firstErrorText(fieldErrors.project);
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
          <div className="relative">
            <label
              htmlFor={`${formId}-party`}
              className="block text-sm font-medium text-navy"
            >
              Customer *
            </label>
            {mode === "edit" ? (
              <input
                id={`${formId}-party`}
                type="text"
                readOnly
                value={partyQuery}
                className="mt-1.5 w-full rounded border border-gray-300 bg-mist px-3 py-2 text-sm text-navy"
              />
            ) : (
              <>
                <input
                  id={`${formId}-party`}
                  type="text"
                  role="combobox"
                  aria-expanded={partyDropdownOpen}
                  aria-controls={`${formId}-party-list`}
                  aria-invalid={Boolean(partyError)}
                  aria-describedby={partyError ? `${formId}-party-err` : undefined}
                  autoComplete="off"
                  placeholder="Search customers..."
                  value={partyQuery}
                  onFocus={() => setPartyDropdownOpen(true)}
                  onChange={(e) => handlePartyInputChange(e.target.value)}
                  className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
                />
                {partyDropdownOpen && (
                  <div
                    id={`${formId}-party-list`}
                    role="listbox"
                    className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded border border-gray-200 bg-white shadow-lg"
                  >
                    {partySearching ? (
                      <div className="px-3 py-2 text-sm text-steel">
                        Searching...
                      </div>
                    ) : partyResults.length === 0 ? (
                      <div className="px-3 py-2 text-sm text-steel">
                        No customers found
                      </div>
                    ) : (
                      partyResults.map((party) => (
                        <button
                          key={party.id}
                          type="button"
                          role="option"
                          aria-selected={selectedParty?.id === party.id}
                          onClick={() => handleSelectParty(party)}
                          className="w-full text-left px-3 py-2 text-sm text-navy hover:bg-mist"
                        >
                          {party.name}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </>
            )}
            {partyError && (
              <p id={`${formId}-party-err`} className="mt-1 text-xs text-red-700">
                {partyError}
              </p>
            )}
          </div>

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

          <div>
            <label
              htmlFor={`${formId}-project`}
              className="block text-sm font-medium text-navy"
            >
              Project
            </label>
            <select
              id={`${formId}-project`}
              value={projectId}
              aria-invalid={Boolean(projectError)}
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
            {projectError && (
              <p className="mt-1 text-xs text-red-700">{projectError}</p>
            )}
          </div>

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
              <p className="mt-1 text-xs text-red-700">{inquiryDateError}</p>
            )}
          </div>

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
                <th className="px-3 py-3 font-semibold min-w-64">
                  Description *
                </th>
                <th className="px-3 py-3 font-semibold w-28">Quantity *</th>
                <th className="px-3 py-3 font-semibold w-32">Unit</th>
                <th className="px-3 py-3 font-semibold w-32">Rate *</th>
                <th className="px-3 py-3 font-semibold w-20">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {lines.map((line, index) => {
                const rowErr = lineErrors[index] ?? {};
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
