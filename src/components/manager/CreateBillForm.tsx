"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch, ApiError, type FieldErrors } from "@/lib/api";
import {
  discountLimitError,
  errorBanner,
  firstErrorText,
  formatDate,
  formatDocNumber,
  formatMoney,
  formatPrintQuantity,
  getLocalTodayIso,
  sanitizeDecimal,
} from "@/lib/manager/format";
import { useUnsavedChanges } from "@/lib/manager/useUnsavedChanges";
import type {
  BillSuggestion,
  BillSuggestionAmounts,
  BillSuggestionPo,
  DocumentDetail,
  PaginatedResponse,
  UnbilledDc,
} from "@/lib/manager/types";

type AmountKey = "discount" | "freight";

function poLabel(po: BillSuggestionPo): string {
  return po.customer_po_number
    ? `${po.number} (customer PO ${po.customer_po_number})`
    : po.number;
}

function posWithAmount(
  suggestion: BillSuggestion | null,
  key: AmountKey
): BillSuggestionPo[] {
  if (!suggestion) return [];
  return suggestion.pos.filter(
    (po) => Number(po[key].po) !== 0 || Number(po[key].billed) !== 0
  );
}

function PoAmountBreakdown({
  pos,
  amountKey,
}: {
  pos: BillSuggestionPo[];
  amountKey: AmountKey;
}) {
  return (
    <ul className="mt-2 space-y-1 rounded border border-gray-200 bg-mist/40 px-3 py-2 text-xs text-steel">
      {pos.map((po) => {
        const amounts: BillSuggestionAmounts = po[amountKey];
        const overBilled = Number(amounts.remaining) < 0;
        return (
          <li key={po.id}>
            <span className="font-medium text-navy">PO {poLabel(po)}</span>
            {": "}total {formatMoney(amounts.po)} · already billed{" "}
            {formatMoney(amounts.billed)} ·{" "}
            <span className={overBilled ? "font-medium text-red-700" : ""}>
              remaining {formatMoney(amounts.remaining)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

const VISIBLE_UNBILLED_LINES = 3;

function UnbilledLines({ dc }: { dc: UnbilledDc }) {
  const shown = dc.unbilled_lines.slice(0, VISIBLE_UNBILLED_LINES);
  const more = dc.unbilled_lines.length - shown.length;
  return (
    <ul className="mt-1 space-y-0.5 text-xs text-steel">
      <li className="font-semibold uppercase tracking-wide">To bill</li>
      {shown.map((line) => (
        <li key={line.dc_line_id}>
          <span className="text-navy">{line.description}</span>:{" "}
          {formatPrintQuantity(line.unbilled_quantity)} of{" "}
          {formatPrintQuantity(line.delivered_quantity)}
          {line.unit ? ` ${line.unit}` : ""}
        </li>
      ))}
      {more > 0 && (
        <li>
          +{more} more {more === 1 ? "line" : "lines"}
        </li>
      )}
    </ul>
  );
}

const FIELD_ERROR_KEYS = [
  "date",
  "gst_rate",
  "discount",
  "freight",
  "gst_invoice_number",
  "gst_invoice_date",
];

export default function CreateBillForm({
  poId,
  initialDcId,
}: {
  poId: number;
  initialDcId: number | null;
}) {
  const router = useRouter();
  const formId = useId();

  const [initialDcBilled, setInitialDcBilled] = useState(false);
  const [selectedDcIds, setSelectedDcIds] = useState<number[]>(() =>
    initialDcId ? [initialDcId] : []
  );

  const [dcPage, setDcPage] = useState(1);
  const [dcPageSize, setDcPageSize] = useState<number | null>(null);
  const [dcState, setDcState] = useState<{
    key: string;
    data: PaginatedResponse<UnbilledDc> | null;
    error: string | null;
  }>({ key: "", data: null, error: null });

  const [date, setDate] = useState(getLocalTodayIso);
  const [chargeGst, setChargeGst] = useState(true);
  const [gstRate, setGstRate] = useState("18");
  const [discount, setDiscount] = useState("0");
  const [freight, setFreight] = useState("0");
  const [discountTouched, setDiscountTouched] = useState(false);
  const [freightTouched, setFreightTouched] = useState(false);
  const [userEdited, setUserEdited] = useState(false);
  const [suggestionState, setSuggestionState] = useState<{
    key: string;
    data: BillSuggestion | null;
    error: string | null;
  }>({ key: "", data: null, error: null });
  const [gstInvoiceNumber, setGstInvoiceNumber] = useState("");
  const [gstInvoiceDate, setGstInvoiceDate] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  useUnsavedChanges(userEdited && !submitting);

  const suggestionKey = [...selectedDcIds].sort((a, b) => a - b).join(",");
  const suggestionLoading =
    suggestionKey !== "" && suggestionState.key !== suggestionKey;
  const suggestion =
    suggestionState.key === suggestionKey ? suggestionState.data : null;
  const suggestionError =
    suggestionState.key === suggestionKey ? suggestionState.error : null;

  const discountPos = posWithAmount(suggestion, "discount");
  const freightPos = posWithAmount(suggestion, "freight");
  const suggestedDiscount =
    suggestion && discountPos.length > 0 ? suggestion.suggested_discount : null;
  const suggestedFreight =
    suggestion && freightPos.length > 0 ? suggestion.suggested_freight : null;
  const discountValue =
    !discountTouched && suggestedDiscount !== null ? suggestedDiscount : discount;
  const freightValue =
    !freightTouched && suggestedFreight !== null ? suggestedFreight : freight;

  useEffect(() => {
    if (!suggestionKey) {
      return;
    }
    let cancelled = false;
    const qs = new URLSearchParams({ dc_ids: suggestionKey });

    apiFetch<BillSuggestion>(`/api/documents/bill-suggestion?${qs.toString()}`)
      .then((res) => {
        if (cancelled) return;
        setSuggestionState({ key: suggestionKey, data: res, error: null });
      })
      .catch((err) => {
        if (cancelled) return;
        const msg =
          err instanceof ApiError
            ? err.detail
            : "Unable to load the PO discount and freight.";
        setSuggestionState({ key: suggestionKey, data: null, error: msg });
      });

    return () => {
      cancelled = true;
    };
  }, [suggestionKey]);

  const dcKey = String(dcPage);
  const dcLoading = dcState.key !== dcKey;
  const dcData = dcState.key === dcKey ? dcState.data : null;
  const dcError = dcState.key === dcKey ? dcState.error : null;

  useEffect(() => {
    let cancelled = false;
    const key = String(dcPage);
    const qs = new URLSearchParams({
      type: "dc",
      po: String(poId),
      page: String(dcPage),
    });

    apiFetch<PaginatedResponse<UnbilledDc>>(`/api/documents?${qs.toString()}`)
      .then((res) => {
        if (cancelled) return;
        setDcState({ key, data: res, error: null });
        if (res.next && res.results.length > 0) {
          setDcPageSize(res.results.length);
        }
        if (
          initialDcId !== null &&
          !res.next &&
          !res.previous &&
          !res.results.some((dc) => dc.id === initialDcId)
        ) {
          setInitialDcBilled(true);
          setSelectedDcIds((prev) => prev.filter((id) => id !== initialDcId));
        }
      })
      .catch((err) => {
        if (cancelled) return;
        const msg =
          err instanceof ApiError ? err.detail : "Unable to load the PO's DCs.";
        setDcState({ key, data: null, error: msg });
      });

    return () => {
      cancelled = true;
    };
  }, [poId, dcPage, initialDcId]);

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

    if (suggestion) {
      const discountLimit = discountLimitError(
        discountValue,
        Number(suggestion.goods_value)
      );
      if (discountLimit) {
        setFieldErrors({ discount: discountLimit });
        return;
      }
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
            discount: discountValue.trim() || "0",
            freight: freightValue.trim() || "0",
            gst_invoice_number: gstInvoiceNumber.trim(),
            gst_invoice_date: gstInvoiceDate || null,
          },
        }
      );
      router.push(`/manager/documents/${created.id}`);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(errorBanner(err, FIELD_ERROR_KEYS));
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

  function suggestionNote(
    pos: BillSuggestionPo[],
    suggested: string | null,
    touched: boolean
  ): string | null {
    if (suggested === null) return null;
    const source = `${pos.length > 1 ? "POs" : "PO"} ${pos
      .map(poLabel)
      .join(", ")}`;
    return touched
      ? `Suggested from ${source}: ${formatMoney(suggested)}.`
      : `Filled in from ${source}: ${formatMoney(suggested)}. You can change it.`;
  }

  const discountNote = suggestionNote(
    discountPos,
    suggestedDiscount,
    discountTouched
  );
  const freightNote = suggestionNote(
    freightPos,
    suggestedFreight,
    freightTouched
  );

  const dateError = firstErrorText(fieldErrors.date);
  const gstRateError = firstErrorText(fieldErrors.gst_rate);
  const discountError = firstErrorText(fieldErrors.discount);
  const freightError = firstErrorText(fieldErrors.freight);
  const gstInvNumError = firstErrorText(fieldErrors.gst_invoice_number);
  const gstInvDateError = firstErrorText(fieldErrors.gst_invoice_date);

  return (
    <form
      onSubmit={handleSubmit}
      onChange={() => setUserEdited(true)}
      noValidate
      className="space-y-6"
    >
      <div aria-live="polite">
        {formError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {formError}
          </div>
        )}
      </div>

      <section className="rounded-lg border border-gray-200 bg-white p-6 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-heading text-lg font-semibold text-navy">
            Delivery Challans to Bill
          </h2>
          <span className="text-xs text-steel">
            {selectedDcIds.length} selected
          </span>
        </div>

        {initialDcBilled && (
          <div className="rounded border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            The DC you came from has nothing left to bill.
          </div>
        )}

        {dcLoading && (
          <p className="text-sm text-steel">Loading DCs...</p>
        )}

        {!dcLoading && dcError && (
          <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            {dcError}
          </div>
        )}

        {!dcLoading && !dcError && dcData && dcData.results.length === 0 && (
          <p className="text-sm text-steel">
            Every DC on this PO has been billed.
          </p>
        )}

        {!dcLoading && !dcError && dcData && dcData.results.length > 0 && (
          <div className="rounded border border-gray-200 divide-y divide-gray-200">
            {dcData.results.map((dc) => {
              const checked = selectedDcIds.includes(dc.id);
              return (
                <label
                  key={dc.id}
                  className="flex items-start gap-3 px-4 py-3 text-sm hover:bg-mist/50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleDc(dc.id)}
                    className="mt-0.5 h-4 w-4 rounded border-gray-300 text-brand"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-baseline gap-x-4 gap-y-0.5">
                      <span className="font-medium text-navy">
                        DC {formatDocNumber(dc.number, dc.revision)}
                      </span>
                      <span className="text-steel">{formatDate(dc.date)}</span>
                      <span className="text-steel">
                        PO {dc.po.number}
                        {dc.po.customer_po_number
                          ? ` · Customer PO ${dc.po.customer_po_number}`
                          : ""}
                      </span>
                    </span>
                    {dc.items_summary && (
                      <span className="mt-0.5 block text-steel">
                        {dc.items_summary}
                      </span>
                    )}
                    <UnbilledLines dc={dc} />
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
      </section>

      <section className="rounded-lg border border-gray-200 bg-white p-6 space-y-5">
        <h2 className="font-heading text-lg font-semibold text-navy">
          Bill Header
        </h2>

        {suggestionLoading && (
          <p className="text-xs text-steel">
            Checking the POs for discount and freight...
          </p>
        )}
        {suggestionError && (
          <div className="rounded border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Could not load the PO discount and freight: {suggestionError}
          </div>
        )}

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
              value={discountValue}
              aria-invalid={Boolean(discountError)}
              onChange={(e) => {
                setDiscount(sanitizeDecimal(e.target.value));
                setDiscountTouched(true);
              }}
              className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
            />
            {discountError && (
              <p className="mt-1 text-xs text-red-700">{discountError}</p>
            )}
            {discountNote && (
              <p className="mt-1 text-xs text-brand-dark">{discountNote}</p>
            )}
            {discountPos.length > 0 && (
              <PoAmountBreakdown pos={discountPos} amountKey="discount" />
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
              value={freightValue}
              aria-invalid={Boolean(freightError)}
              onChange={(e) => {
                setFreight(sanitizeDecimal(e.target.value));
                setFreightTouched(true);
              }}
              className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
            />
            {freightError && (
              <p className="mt-1 text-xs text-red-700">{freightError}</p>
            )}
            {freightNote && (
              <p className="mt-1 text-xs text-brand-dark">{freightNote}</p>
            )}
            {freightPos.length > 0 && (
              <PoAmountBreakdown pos={freightPos} amountKey="freight" />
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
