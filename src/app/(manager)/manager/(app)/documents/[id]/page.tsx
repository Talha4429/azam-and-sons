import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser, serverApiFetch } from "@/lib/server-api";
import {
  formatDate,
  formatDocNumber,
  formatDocType,
  formatMoney,
  getStatusBadge,
} from "@/lib/manager/format";
import type { DocumentDetail } from "@/lib/manager/types";
import DocumentActions from "@/components/manager/DocumentActions";

export default async function ManagerDocumentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [result, me] = await Promise.all([
    serverApiFetch<DocumentDetail>(
      `/api/documents/${encodeURIComponent(id)}/`
    ),
    getCurrentUser(),
  ]);

  if (!result.ok) {
    if (result.status === 404) {
      notFound();
    }
    if (result.status === 401 || result.status === 403) {
      redirect("/manager/login");
    }
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        {result.detail || "Unable to load document."}
      </div>
    );
  }

  const doc = result.data;
  const userRole = me.ok ? me.data.role : "";
  const badge = getStatusBadge(doc.status);
  const isPo = doc.document_type === "po";
  const showPrices = doc.document_type !== "dc";

  const postedBy =
    doc.posted_by_username ??
    (typeof doc.posted_by === "string" ? doc.posted_by : null) ??
    doc.events?.find((ev) => ev.action === "post")?.username ??
    null;

  const extraFields = [
    { label: "Inquiry Reference", value: doc.inquiry_reference },
    {
      label: "Inquiry Date",
      value: doc.inquiry_date ? formatDate(doc.inquiry_date) : null,
    },
    { label: "Customer PO Number", value: doc.customer_po_number },
    {
      label: "Customer PO Date",
      value: doc.customer_po_date ? formatDate(doc.customer_po_date) : null,
    },
    { label: "Bilty Number", value: doc.bilty_number },
    {
      label: "Bilty Date",
      value: doc.bilty_date ? formatDate(doc.bilty_date) : null,
    },
    { label: "Bilty Through", value: doc.bilty_through },
    { label: "GST Invoice Number", value: doc.gst_invoice_number },
    {
      label: "GST Invoice Date",
      value: doc.gst_invoice_date ? formatDate(doc.gst_invoice_date) : null,
    },
    {
      label: "Posted Date",
      value: doc.posted_at ? formatDate(doc.posted_at) : null,
    },
    {
      label: "Posted By",
      value: doc.posted_at ? postedBy : null,
    },
  ].filter((field) => Boolean(field.value));

  const gstLabel = doc.gst_rate ? `GST (${doc.gst_rate}%)` : "GST";

  const totalsRows = [
    { label: "Subtotal", value: doc.subtotal },
    { label: "Discount", value: doc.discount },
    { label: gstLabel, value: doc.gst_amount },
    { label: "Freight", value: doc.freight },
    { label: "Total", value: doc.total, isTotal: true },
  ].filter(
    (row) => row.value !== undefined && row.value !== null && row.value !== ""
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/manager/documents"
          className="text-sm font-medium text-brand hover:text-brand-dark hover:underline"
        >
          &larr; Back to documents
        </Link>
      </div>

      <section className="rounded-lg border border-gray-200 bg-white p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-200 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-steel">
              {formatDocType(doc.document_type)}
            </p>
            <h1 className="mt-1 font-heading text-2xl font-bold text-navy">
              {formatDocNumber(doc.number, doc.revision)}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm text-steel">{formatDate(doc.date)}</span>
            <span
              className={`inline-block rounded-full border px-3 py-0.5 text-xs font-medium ${badge.className}`}
            >
              {badge.label}
            </span>
          </div>
        </div>

        <DocumentActions
          documentId={doc.id}
          documentType={doc.document_type}
          status={doc.status}
          isPosted={Boolean(doc.posted_at)}
          userRole={userRole}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
          <div className="space-y-1.5">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-steel">
              Party Details
            </h2>
            <p className="font-semibold text-navy">{doc.party_name || "—"}</p>
            {doc.party_address && (
              <p className="text-steel">{doc.party_address}</p>
            )}
            {doc.party_phone && (
              <p className="text-steel">Phone: {doc.party_phone}</p>
            )}
            {doc.party_fax && (
              <p className="text-steel">Fax: {doc.party_fax}</p>
            )}
            {doc.party_ntn && (
              <p className="text-steel">NTN: {doc.party_ntn}</p>
            )}
            {doc.party_gst && (
              <p className="text-steel">GST: {doc.party_gst}</p>
            )}
            {doc.contact_name && (
              <p className="text-steel pt-1">
                Contact: {doc.contact_name}
                {doc.contact_designation
                  ? ` (${doc.contact_designation})`
                  : ""}
                {doc.contact_email ? ` — ${doc.contact_email}` : ""}
              </p>
            )}
          </div>

          {extraFields.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-steel">
                Document References
              </h2>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
                {extraFields.map((field) => (
                  <div key={field.label}>
                    <dt className="text-xs text-steel">{field.label}</dt>
                    <dd className="font-medium text-navy">{field.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>

        {doc.notes && (
          <div className="border-t border-gray-200 pt-4 text-sm">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-steel">
              Notes
            </h2>
            <p className="mt-1 text-navy whitespace-pre-wrap">{doc.notes}</p>
          </div>
        )}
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
                <th className="px-4 py-3 font-semibold">S/NO</th>
                <th className="px-4 py-3 font-semibold">Description</th>
                <th className="px-4 py-3 font-semibold text-right">Qty</th>
                <th className="px-4 py-3 font-semibold">Unit</th>
                {showPrices && (
                  <>
                    <th className="px-4 py-3 font-semibold text-right">Rate</th>
                    <th className="px-4 py-3 font-semibold text-right">
                      Amount
                    </th>
                  </>
                )}
                <th className="px-4 py-3 font-semibold">Packing</th>
                {isPo && (
                  <>
                    <th className="px-4 py-3 font-semibold text-right">
                      Ordered
                    </th>
                    <th className="px-4 py-3 font-semibold text-right">
                      Delivered
                    </th>
                    <th className="px-4 py-3 font-semibold text-right">
                      Billed
                    </th>
                    <th className="px-4 py-3 font-semibold text-right">
                      Balance
                    </th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {doc.lines.length === 0 ? (
                <tr>
                  <td
                    colSpan={showPrices ? (isPo ? 11 : 7) : 5}
                    className="px-4 py-6 text-center text-steel"
                  >
                    No line items.
                  </td>
                </tr>
              ) : (
                doc.lines.map((line, index) => (
                  <tr key={line.id}>
                    <td className="px-4 py-3 text-steel whitespace-nowrap">
                      {line.line_no ?? index + 1}
                    </td>
                    <td className="px-4 py-3 text-navy whitespace-pre-wrap">
                      {line.description}
                    </td>
                    <td className="px-4 py-3 text-right text-navy whitespace-nowrap">
                      {line.quantity}
                    </td>
                    <td className="px-4 py-3 text-steel whitespace-nowrap">
                      {line.unit_name || "—"}
                    </td>
                    {showPrices && (
                      <>
                        <td className="px-4 py-3 text-right text-navy whitespace-nowrap">
                          {formatMoney(line.rate)}
                        </td>
                        <td className="px-4 py-3 text-right font-medium text-navy whitespace-nowrap">
                          {formatMoney(line.amount)}
                        </td>
                      </>
                    )}
                    <td className="px-4 py-3 text-steel">
                      {line.packing || "—"}
                    </td>
                    {isPo && (
                      <>
                        <td className="px-4 py-3 text-right text-navy whitespace-nowrap">
                          {line.progress?.ordered ?? "—"}
                        </td>
                        <td className="px-4 py-3 text-right text-navy whitespace-nowrap">
                          {line.progress?.delivered ?? "—"}
                        </td>
                        <td className="px-4 py-3 text-right text-navy whitespace-nowrap">
                          {line.progress?.billed ?? "—"}
                        </td>
                        <td className="px-4 py-3 text-right font-medium text-navy whitespace-nowrap">
                          {line.progress?.balance ?? "—"}
                        </td>
                      </>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showPrices && totalsRows.length > 0 && (
        <section className="rounded-lg border border-gray-200 bg-white p-6">
          <div className="max-w-xs ml-auto space-y-2 text-sm">
            {totalsRows.map((row) => (
              <div
                key={row.label}
                className={`flex items-center justify-between gap-4 ${
                  row.isTotal
                    ? "border-t border-gray-200 pt-2 font-bold text-navy text-base"
                    : "text-steel"
                }`}
              >
                <span>{row.label}</span>
                <span className={row.isTotal ? "text-navy" : "text-navy font-medium"}>
                  {formatMoney(row.value)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {doc.terms_text && (
        <section className="rounded-lg border border-gray-200 bg-white p-6 space-y-2">
          <h2 className="font-heading text-lg font-semibold text-navy">
            Terms &amp; Conditions
          </h2>
          <p className="text-sm text-steel whitespace-pre-wrap">
            {doc.terms_text}
          </p>
        </section>
      )}

      {(doc.parent || (doc.children && doc.children.length > 0)) && (
        <section className="rounded-lg border border-gray-200 bg-white p-6 space-y-4">
          <h2 className="font-heading text-lg font-semibold text-navy">
            Related Documents
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            {doc.parent && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-steel">
                  Parent Document
                </p>
                <Link
                  href={`/manager/documents/${doc.parent.id}`}
                  className="mt-1 inline-block font-medium text-brand hover:text-brand-dark hover:underline"
                >
                  {formatDocType(doc.parent.document_type)}{" "}
                  {formatDocNumber(doc.parent.number, doc.parent.revision)}
                </Link>
              </div>
            )}

            {doc.children && doc.children.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-steel">
                  Child Documents
                </p>
                <ul className="mt-1 space-y-1">
                  {doc.children.map((child) => (
                    <li key={child.id}>
                      <Link
                        href={`/manager/documents/${child.id}`}
                        className="font-medium text-brand hover:text-brand-dark hover:underline"
                      >
                        {formatDocType(child.document_type)}{" "}
                        {formatDocNumber(child.number, child.revision)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

      {doc.events && doc.events.length > 0 && (
        <section className="rounded-lg border border-gray-200 bg-white p-6 space-y-3">
          <h2 className="font-heading text-lg font-semibold text-navy">
            Event History
          </h2>
          <ul className="divide-y divide-gray-200 text-sm">
            {doc.events.map((ev) => (
              <li
                key={ev.id}
                className="py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1"
              >
                <div>
                  <span className="font-medium text-navy">{ev.action}</span>
                  {ev.username && (
                    <span className="text-steel"> by {ev.username}</span>
                  )}
                  {ev.note && (
                    <p className="text-steel text-xs mt-0.5">{ev.note}</p>
                  )}
                </div>
                <span className="text-xs text-steel whitespace-nowrap">
                  {formatDate(ev.created_at)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
