"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch, ApiError, type FieldErrors } from "@/lib/api";
import {
  firstErrorText,
  formatDate,
  formatDocNumber,
  getLocalTodayIso,
  sanitizeDecimal,
} from "@/lib/manager/format";
import type {
  DocumentDetail,
  DocumentListItem,
  PaginatedResponse,
  Party,
} from "@/lib/manager/types";
import PartyPicker from "./PartyPicker";

export default function CreateBillForm({
  initialParty,
  initialDcId,
}: {
  initialParty: Party | null;
  initialDcId: number | null;
}) {
  const router = useRouter();
  const formId = useId();

  const [selectedParty, setSelectedParty] = useState<Party | null>(
    initialParty
  );
  const [selectedDcIds, setSelectedDcIds] = useState<number[]>(() =>
    initialDcId ? [initialDcId] : []
  );

  const [dcPage, setDcPage] = useState(1);
  const [dcPageSize, setDcPageSize] = useState<number | null>(null);
  const [dcState, setDcState] = useState<{
    key: string;
    data: PaginatedResponse<DocumentListItem> | null;
    error: string | null;
  }>({ key: "", data: null, error: null });

  const [date, setDate] = useState(getLocalTodayIso);
  const [chargeGst, setChargeGst] = useState(true);
  const [gstRate, setGstRate] = useState("18");
  const [discount, setDiscount] = useState("0");
  const [freight, setFreight] = useState("0");
  const [gstInvoiceNumber, setGstInvoiceNumber] = useState("");
  const [gstInvoiceDate, setGstInvoiceDate] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const dcKey = selectedParty ? `${selectedParty.id}|${dcPage}` : "";
  const dcLoading = Boolean(selectedParty) && dcState.key !== dcKey;
  const dcData = dcState.key === dcKey ? dcState.data : null;
  const dcError = dcState.key === dcKey ? dcState.error : null;

  useEffect(() => {
    if (!selectedParty) {
      return;
    }
    let cancelled = false;
    const key = `${selectedParty.id}|${dcPage}`;
    const qs = new URLSearchParams({
      type: "dc",
      status: "finalized",
      party: String(selectedParty.id),
      page: String(dcPage),
    });

    apiFetch<PaginatedResponse<DocumentListItem>>(
      `/api/documents?${qs.toString()}`
    )
      .then((res) => {
        if (cancelled) return;
        setDcState({ key, data: res, error: null });
        if (res.next && res.results.length > 0) {
          setDcPageSize(res.results.length);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        const msg =
          err instanceof ApiError
            ? err.detail
            : "Unable to load finalized DCs.";
        setDcState({ key, data: null, error: msg });
      });

    return () => {
      cancelled = true;
    };
  }, [selectedParty, dcPage]);

  function handleSelectParty(party: Party) {
    setSelectedParty(party);
    setSelectedDcIds([]);
    setDcPage(1);
    setFormError(null);
  }

  function handleClearParty() {
    setSelectedParty(null);
    setSelectedDcIds([]);
    setDcPage(1);
  }

  function toggleDc(id: number) {
    setSelectedDcIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    if (selectedDcIds.length === 0) {
      setFormError("Select at least one finalized DC.");
      return;
    }

    if (chargeGst && !gstRate.trim()) {
      setFieldErrors({
        gst_rate: "GST rate is required when Charge GST is checked.",
      });
      return;
    }

    setSubmitting(true);

    try {
      const created = await apiFetch<DocumentDetail>(
        "/api/documents/create-bill",
        {
          method: "POST",
          body: {
            dc_ids: selectedDcIds,
            date,
            gst_rate: chargeGst ? gstRate.trim() : null,
            discount: discount.trim() || "0",
            freight: freight.trim() || "0",
            gst_invoice_number: gstInvoiceNumber.trim(),
            gst_invoice_date: gstInvoiceDate || null,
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
        }
      } else {
        setFormError("Unable to create bill. Please try again.");
      }
      setSubmitting(false);
    }
  }

  const totalPages = (() => {
    if (!dcData) return 1;
    if (!dcData.next) return dcPage;
    const inferredSize = dcPageSize ?? dcData.results.length;
    if (inferredSize > 0) {
      return Math.max(dcPage + 1, Math.ceil(dcData.count / inferredSize));
    }
    return dcPage + 1;
  })();

  const dateError = firstErrorText(fieldErrors.date);
  const gstRateError = firstErrorText(fieldErrors.gst_rate);
  const discountError = firstErrorText(fieldErrors.discount);
  const freightError = firstErrorText(fieldErrors.freight);
  const gstInvNumError = firstErrorText(fieldErrors.gst_invoice_number);
  const gstInvDateError = firstErrorText(fieldErrors.gst_invoice_date);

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
          Customer &amp; Delivery Challans
        </h2>

        <div className="max-w-md">
          <PartyPicker
            inputId={`${formId}-party`}
            selectedParty={selectedParty}
            onSelectParty={handleSelectParty}
            onClearParty={handleClearParty}
          />
        </div>

        {selectedParty && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-navy">
                Finalized Delivery Challans
              </p>
              <span className="text-xs text-steel">
                {selectedDcIds.length} selected
              </span>
            </div>

            {dcLoading && (
              <p className="text-sm text-steel">
                Loading finalized DCs...
              </p>
            )}

            {!dcLoading && dcError && (
              <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                {dcError}
              </div>
            )}

            {!dcLoading && !dcError && dcData && dcData.results.length === 0 && (
              <p className="text-sm text-steel">
                No finalized DCs found for this customer.
              </p>
            )}

            {!dcLoading && !dcError && dcData && dcData.results.length > 0 && (
              <div className="rounded border border-gray-200 divide-y divide-gray-200">
                {dcData.results.map((dc) => {
                  const checked = selectedDcIds.includes(dc.id);
                  return (
                    <label
                      key={dc.id}
                      className="flex items-center justify-between gap-4 px-4 py-2.5 text-sm hover:bg-mist/50 cursor-pointer"
                    >
                      <span className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleDc(dc.id)}
                          className="h-4 w-4 rounded border-gray-300 text-brand"
                        />
                        <span className="font-medium text-navy">
                          {formatDocNumber(dc.number, dc.revision)}
                        </span>
                      </span>
                      <span className="flex items-center gap-4 text-steel">
                        {dc.total_quantity && (
                          <span>Qty: {dc.total_quantity}</span>
                        )}
                        <span>{formatDate(dc.date)}</span>
                      </span>
                    </label>
                  );
                })}

                {(dcData.previous || dcData.next) && (
                  <div className="px-4 py-2.5 flex items-center justify-between text-xs text-steel bg-mist/40">
                    <span>
                      Page {dcPage} of {totalPages}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={!dcData.previous || dcPage <= 1}
                        onClick={() => setDcPage((p) => Math.max(1, p - 1))}
                        className="rounded border border-gray-300 bg-white px-2.5 py-1 font-medium text-navy hover:bg-mist disabled:opacity-50"
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        disabled={!dcData.next}
                        onClick={() => setDcPage((p) => p + 1)}
                        className="rounded border border-gray-300 bg-white px-2.5 py-1 font-medium text-navy hover:bg-mist disabled:opacity-50"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      <section className="rounded-lg border border-gray-200 bg-white p-6 space-y-5">
        <h2 className="font-heading text-lg font-semibold text-navy">
          Bill Header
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

          <div className="flex items-start gap-3 pt-1">
            <div className="flex items-center gap-2 pt-2">
              <input
                id={`${formId}-charge-gst`}
                type="checkbox"
                checked={chargeGst}
                onChange={(e) => setChargeGst(e.target.checked)}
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
                  onChange={(e) => setGstRate(sanitizeDecimal(e.target.value))}
                  className="mt-1 w-full rounded border border-gray-300 px-3 py-1.5 text-sm text-navy"
                />
                {gstRateError && (
                  <p className="mt-1 text-xs text-red-700">{gstRateError}</p>
                )}
              </div>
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
              value={discount}
              aria-invalid={Boolean(discountError)}
              onChange={(e) => setDiscount(sanitizeDecimal(e.target.value))}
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
              onChange={(e) => setFreight(sanitizeDecimal(e.target.value))}
              className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
            />
            {freightError && (
              <p className="mt-1 text-xs text-red-700">{freightError}</p>
            )}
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
              onChange={(e) => setGstInvoiceNumber(e.target.value)}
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
              onChange={(e) => setGstInvoiceDate(e.target.value)}
              className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
            />
            {gstInvDateError && (
              <p className="mt-1 text-xs text-red-700">{gstInvDateError}</p>
            )}
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Link
          href="/manager/documents?type=bill"
          className="rounded border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-navy hover:bg-mist transition-colors"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={selectedDcIds.length === 0 || submitting}
          className="rounded bg-brand px-5 py-2 text-sm font-medium text-white hover:bg-brand-dark transition-colors disabled:opacity-60"
        >
          {submitting ? "Creating bill..." : "Create bill draft"}
        </button>
      </div>
    </form>
  );
}
