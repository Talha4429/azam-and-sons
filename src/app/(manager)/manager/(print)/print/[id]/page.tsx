import { cache } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { serverApiFetch } from "@/lib/server-api";
import {
  formatDocNumber,
  formatDocType,
  formatGstRate,
  formatMoney,
  formatPrintDate,
  formatPrintQuantity,
  sameText,
} from "@/lib/manager/format";
import type {
  CompanyProfile,
  DocumentDetail,
  DocumentLine,
  DocumentReferenceItem,
  DocumentType,
} from "@/lib/manager/types";
import PrintToolbar from "@/components/manager/PrintToolbar";

const TITLE_MAP: Record<DocumentType, string> = {
  quotation: "QUOTATION",
  po: "Purchase Order",
  dc: "Delivery Challan",
  bill: "Bill",
};

const SHOW_ITEM_NAME_ON_DC_PRINT = true;

function DcPrintItemName({ line }: { line: DocumentLine }) {
  if (
    !SHOW_ITEM_NAME_ON_DC_PRINT ||
    !line.item ||
    sameText(line.item.name, line.description)
  ) {
    return null;
  }
  return (
    <div className="mt-0.5 text-[10px] leading-tight whitespace-normal">
      {line.item.name}
    </div>
  );
}

function joinRefValues(
  items: DocumentReferenceItem[],
  pick: (item: DocumentReferenceItem) => string
): string {
  return items
    .map(pick)
    .filter((v) => v !== "")
    .join(", ");
}

const getDocument = cache((id: string) =>
  serverApiFetch<DocumentDetail>(`/api/documents/${encodeURIComponent(id)}/`)
);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const result = await getDocument(id);

  if (!result.ok) {
    return {};
  }

  const doc = result.data;
  return {
    title: {
      absolute: `${formatDocType(doc.document_type)} ${formatDocNumber(
        doc.number,
        doc.revision
      )}`,
    },
  };
}

export default async function ManagerPrintPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pictures?: string }>;
}) {
  const { id } = await params;
  const { pictures } = await searchParams;

  const [docResult, companyResult] = await Promise.all([
    getDocument(id),
    serverApiFetch<CompanyProfile>("/api/company/"),
  ]);

  if (!docResult.ok) {
    if (docResult.status === 404) {
      notFound();
    }
    if (docResult.status === 401 || docResult.status === 403) {
      redirect("/manager/login");
    }
    return (
      <div className="max-w-lg mx-auto rounded border border-red-300 bg-white p-6 text-sm text-red-800">
        {docResult.detail || "Unable to load document."}
      </div>
    );
  }

  if (!companyResult.ok) {
    if (companyResult.status === 401 || companyResult.status === 403) {
      redirect("/manager/login");
    }
    return (
      <div className="max-w-lg mx-auto rounded border border-red-300 bg-white p-6 text-sm text-red-800">
        {companyResult.detail || "Unable to load company profile."}
      </div>
    );
  }

  const doc = docResult.data;
  const company = companyResult.data;

  const isNonFinalized = doc.status !== "finalized";
  const hasVoidReference = [
    ...doc.references.quotations,
    ...doc.references.pos,
    ...doc.references.dcs,
  ].some((ref) => ref.status === "void");

  const quotationNumbers = joinRefValues(doc.references.quotations, (q) =>
    formatDocNumber(q.number, q.revision)
  );
  const quotationDates = joinRefValues(doc.references.quotations, (q) =>
    formatPrintDate(q.date)
  );
  const poCustomerNumbers = joinRefValues(
    doc.references.pos,
    (p) => p.customer_po_number || formatDocNumber(p.number, p.revision)
  );
  const poCustomerDates = joinRefValues(doc.references.pos, (p) =>
    formatPrintDate(p.customer_po_date || p.date)
  );
  const dcNumbers = joinRefValues(doc.references.dcs, (d) =>
    formatDocNumber(d.number, d.revision)
  );

  const termsLines = doc.terms_text
    ? doc.terms_text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0)
    : [];

  const isDc = doc.document_type === "dc";
  const hasDiscount = Number(doc.discount) > 0;
  const hasFreight = Number(doc.freight) > 0;
  const itemColumnHeader =
    doc.document_type === "quotation" ? "DESCRIPTION" : "Item";
  const canShowPictures =
    doc.document_type === "quotation" &&
    doc.lines.some((line) => line.item?.thumbnail_url);
  const showPictures = canShowPictures && pictures === "1";

  return (
    <div>
      <PrintToolbar
        documentId={doc.id}
        canShowPictures={canShowPictures}
        showPictures={showPictures}
      />

      {isNonFinalized && (
        <div className="print:hidden w-full max-w-[210mm] mx-auto mb-3 rounded border border-amber-300 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-900">
          Draft preview, not for issue
        </div>
      )}

      {hasVoidReference && (
        <div className="print:hidden w-full max-w-[210mm] mx-auto mb-3 rounded border border-red-300 bg-red-50 px-4 py-2 text-center text-xs font-medium text-red-800">
          Warning: One or more referenced documents have status void.
        </div>
      )}

      <div className="relative w-[210mm] min-h-[277mm] mx-auto bg-white text-black shadow-lg print:shadow-none print:w-full print:min-h-0 px-8 pt-6 pb-20 print:px-0 print:pt-0 print:pb-16 font-[Arial,Helvetica,sans-serif] text-[11px] leading-snug">
        {isNonFinalized && (
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 print:fixed flex items-center justify-center overflow-hidden"
          >
            <span className="-rotate-45 text-[96px] font-bold tracking-widest text-black/10 uppercase">
              {doc.status.toUpperCase()}
            </span>
          </div>
        )}

        <header className="relative border-b border-black pb-2">
          <div className="grid grid-cols-[80px_1fr_170px] items-center gap-3">
            <div className="flex items-center justify-start">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo.png"
                alt={company.name}
                className="h-16 w-auto object-contain"
              />
            </div>

            <div className="text-center">
              <h1 className="font-[Georgia,'Times_New_Roman',serif] text-2xl font-bold uppercase tracking-wide">
                {company.name}
              </h1>
              {company.tagline && (
                <p className="text-[11px] underline mt-0.5">{company.tagline}</p>
              )}
              {company.subtitle && (
                <p className="text-[11px] font-bold underline mt-0.5">
                  {company.subtitle}
                </p>
              )}
            </div>

            <div className="text-[9px] font-bold uppercase underline leading-tight space-y-1 text-left">
              {company.speciality_text && (
                <p>SPECIALITY IN:- {company.speciality_text}</p>
              )}
              {company.deals_in_text && (
                <p>DEALS IN :- {company.deals_in_text}</p>
              )}
            </div>
          </div>

          {(company.gst_number || company.ntn_number) && (
            <div className="mt-1.5 flex items-center justify-center gap-6 text-[10px] font-bold">
              {company.gst_number && <span>GST # {company.gst_number}</span>}
              {company.ntn_number && <span>NTN # {company.ntn_number}</span>}
            </div>
          )}
        </header>

        <div className="my-3 text-center">
          <h2 className="text-base font-bold underline">
            {TITLE_MAP[doc.document_type]}
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-6 border border-black p-2.5 text-[11px]">
          <div className="space-y-0.5">
            <p className="font-bold">M/S : {doc.party_name}</p>
            {doc.contact_name && <p>Contact : {doc.contact_name}</p>}
            {doc.contact_designation && (
              <p>Designation : {doc.contact_designation}</p>
            )}
            {doc.contact_email && <p>EMAIL : {doc.contact_email}</p>}
          </div>

          <div className="space-y-0.5">
            {doc.party_address && <p>Address : {doc.party_address}</p>}
            {doc.party_phone && <p>Ph# : {doc.party_phone}</p>}
            {doc.party_fax && <p>FAX# : {doc.party_fax}</p>}
            {doc.party_ntn && <p>NTN : {doc.party_ntn}</p>}
            {doc.party_gst && <p>GST : {doc.party_gst}</p>}
          </div>
        </div>

        <div className="mt-3">
          {doc.document_type === "quotation" && (
            <table className="w-full border-collapse border border-black text-center text-[10px]">
              <thead>
                <tr className="font-bold uppercase whitespace-nowrap">
                  <th className="border border-black px-2 py-1">QUOTATION #</th>
                  <th className="border border-black px-2 py-1">
                    QUOTATION DATE
                  </th>
                  <th className="border border-black px-2 py-1">INQUIRY #</th>
                  <th className="border border-black px-2 py-1">
                    INQUIRY DATE
                  </th>
                  {doc.due_date && (
                    <th className="border border-black px-2 py-1">DUE DATE</th>
                  )}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-black px-2 py-1">
                    {formatDocNumber(doc.number, doc.revision)}
                  </td>
                  <td className="border border-black px-2 py-1 whitespace-nowrap">
                    {formatPrintDate(doc.date)}
                  </td>
                  <td className="border border-black px-2 py-1 [overflow-wrap:anywhere]">
                    {doc.inquiry_reference || ""}
                  </td>
                  <td className="border border-black px-2 py-1 whitespace-nowrap">
                    {formatPrintDate(doc.inquiry_date)}
                  </td>
                  {doc.due_date && (
                    <td className="border border-black px-2 py-1 whitespace-nowrap">
                      {formatPrintDate(doc.due_date)}
                    </td>
                  )}
                </tr>
              </tbody>
            </table>
          )}

          {doc.document_type === "po" && (
            <table className="w-full border-collapse border border-black text-center text-[10px]">
              <thead>
                <tr className="font-bold uppercase">
                  <th className="border border-black px-2 py-1">PO #</th>
                  <th className="border border-black px-2 py-1">PO DATE</th>
                  <th className="border border-black px-2 py-1">Party PO #</th>
                  <th className="border border-black px-2 py-1">
                    Party PO DATE
                  </th>
                  <th className="border border-black px-2 py-1">
                    Quotation #
                  </th>
                  <th className="border border-black px-2 py-1">
                    Quotation DATE
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-black px-2 py-1">
                    {formatDocNumber(doc.number, doc.revision)}
                  </td>
                  <td className="border border-black px-2 py-1">
                    {formatPrintDate(doc.date)}
                  </td>
                  <td className="border border-black px-2 py-1">
                    {doc.customer_po_number || ""}
                  </td>
                  <td className="border border-black px-2 py-1">
                    {formatPrintDate(doc.customer_po_date)}
                  </td>
                  <td className="border border-black px-2 py-1">
                    {quotationNumbers}
                  </td>
                  <td className="border border-black px-2 py-1">
                    {quotationDates}
                  </td>
                </tr>
              </tbody>
            </table>
          )}

          {doc.document_type === "dc" && (
            <table className="w-full border-collapse border border-black text-center text-[10px]">
              <thead>
                <tr className="font-bold uppercase">
                  <th className="border border-black px-2 py-1">DC #</th>
                  <th className="border border-black px-2 py-1">DC DATE</th>
                  <th className="border border-black px-2 py-1">PO #</th>
                  <th className="border border-black px-2 py-1">PO DATE</th>
                  <th className="border border-black px-2 py-1">
                    Quotation #
                  </th>
                  <th className="border border-black px-2 py-1">
                    Quotation DATE
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-black px-2 py-1">
                    {formatDocNumber(doc.number, doc.revision)}
                  </td>
                  <td className="border border-black px-2 py-1">
                    {formatPrintDate(doc.date)}
                  </td>
                  <td className="border border-black px-2 py-1">
                    {poCustomerNumbers}
                  </td>
                  <td className="border border-black px-2 py-1">
                    {poCustomerDates}
                  </td>
                  <td className="border border-black px-2 py-1">
                    {quotationNumbers}
                  </td>
                  <td className="border border-black px-2 py-1">
                    {quotationDates}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-1 font-bold uppercase">
                    Bilty #
                  </td>
                  <td colSpan={5} className="border border-black px-2 py-1">
                    {doc.bilty_number || ""}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-1 font-bold uppercase">
                    Bilty Date
                  </td>
                  <td colSpan={5} className="border border-black px-2 py-1">
                    {formatPrintDate(doc.bilty_date)}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-1 font-bold uppercase">
                    Bilty Through
                  </td>
                  <td colSpan={5} className="border border-black px-2 py-1">
                    {doc.bilty_through || ""}
                  </td>
                </tr>
              </tbody>
            </table>
          )}

          {doc.document_type === "bill" && (
            <table className="w-full border-collapse border border-black text-center text-[10px]">
              <thead>
                <tr className="font-bold uppercase">
                  <th className="border border-black px-2 py-1">Bill #</th>
                  <th className="border border-black px-2 py-1">Bill Date</th>
                  <th className="border border-black px-2 py-1">
                    GST Invoice #
                  </th>
                  <th className="border border-black px-2 py-1">
                    GST Invoice Date
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-black px-2 py-1">
                    {formatDocNumber(doc.number, doc.revision)}
                  </td>
                  <td className="border border-black px-2 py-1">
                    {formatPrintDate(doc.date)}
                  </td>
                  <td className="border border-black px-2 py-1">
                    {doc.gst_invoice_number || ""}
                  </td>
                  <td className="border border-black px-2 py-1">
                    {formatPrintDate(doc.gst_invoice_date)}
                  </td>
                </tr>
                <tr>
                  <td colSpan={4} className="border border-black px-2 py-1">
                    <span className="font-bold uppercase">DC #</span>{" "}
                    {dcNumbers}
                  </td>
                </tr>
                <tr className="font-bold uppercase">
                  <td className="border border-black px-2 py-1">PO #</td>
                  <td className="border border-black px-2 py-1">PO DATE</td>
                  <td className="border border-black px-2 py-1">
                    Quotation #
                  </td>
                  <td className="border border-black px-2 py-1">
                    Quotation Date
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-1">
                    {poCustomerNumbers}
                  </td>
                  <td className="border border-black px-2 py-1">
                    {poCustomerDates}
                  </td>
                  <td className="border border-black px-2 py-1">
                    {quotationNumbers}
                  </td>
                  <td className="border border-black px-2 py-1">
                    {quotationDates}
                  </td>
                </tr>
              </tbody>
            </table>
          )}
        </div>

        {doc.document_type === "quotation" && (
          <p className="mt-3 text-[11px]">
            We are pleased to quote our most economical rates against your
            inquiry mentioned above and awaiting your valuable purchase order in
            the favour of our firm.
          </p>
        )}

        <div className="mt-3">
          <table className="w-full border-collapse border border-black text-[11px]">
            <thead className="table-header-group print:table-header-group">
              <tr className="font-bold uppercase text-center">
                <th className="border border-black px-2 py-1 w-12">S/NO</th>
                <th className="border border-black px-2 py-1 text-left">
                  {itemColumnHeader}
                </th>
                <th className="border border-black px-2 py-1 text-right w-20">
                  QTY
                </th>
                <th className="border border-black px-2 py-1 w-20">UNITS</th>
                {isDc ? (
                  <th className="border border-black px-2 py-1 w-32">PACKING</th>
                ) : (
                  <>
                    <th className="border border-black px-2 py-1 text-right w-24">
                      RATE/U
                    </th>
                    <th className="border border-black px-2 py-1 text-right w-28">
                      AMOUNT
                    </th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {doc.lines.map((line, index) => (
                <tr key={line.id} className="break-inside-avoid">
                  <td className="border border-black px-2 py-1 text-center align-top">
                    {line.line_no ?? index + 1}
                  </td>
                  <td className="border border-black px-2 py-1 text-left whitespace-pre-wrap align-top">
                    {showPictures && line.item?.thumbnail_url ? (
                      <div className="flex items-start gap-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={line.item.thumbnail_url}
                          alt=""
                          loading="eager"
                          fetchPriority="high"
                          className="h-[22mm] w-[22mm] shrink-0 border border-black/40 bg-white object-contain"
                        />
                        <div className="min-w-0 flex-1">{line.description}</div>
                      </div>
                    ) : (
                      line.description
                    )}
                    {isDc && <DcPrintItemName line={line} />}
                  </td>
                  <td className="border border-black px-2 py-1 text-right align-top whitespace-nowrap">
                    {formatPrintQuantity(line.quantity)}
                  </td>
                  <td className="border border-black px-2 py-1 text-center align-top whitespace-nowrap">
                    {line.unit_name || ""}
                  </td>
                  {isDc ? (
                    <td className="border border-black px-2 py-1 text-center align-top">
                      {line.packing || ""}
                    </td>
                  ) : (
                    <>
                      <td className="border border-black px-2 py-1 text-right align-top whitespace-nowrap">
                        {formatMoney(line.rate)}
                      </td>
                      <td className="border border-black px-2 py-1 text-right align-top whitespace-nowrap">
                        {formatMoney(line.amount)}
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {(doc.document_type === "quotation" || doc.document_type === "po") && (
          <div className="mt-2 flex justify-end">
            <table className="border-collapse border border-black text-[11px]">
              <tbody>
                {hasDiscount && (
                  <>
                    <tr>
                      <td className="border border-black px-3 py-1">
                        Gross Amount
                      </td>
                      <td className="border border-black px-3 py-1 text-right min-w-28">
                        {formatMoney(doc.subtotal)}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black px-3 py-1">
                        Less Discount
                      </td>
                      <td className="border border-black px-3 py-1 text-right min-w-28">
                        {formatMoney(doc.discount)}
                      </td>
                    </tr>
                  </>
                )}
                {hasFreight && (
                  <tr>
                    <td className="border border-black px-3 py-1">
                      Add Freight
                    </td>
                    <td className="border border-black px-3 py-1 text-right min-w-28">
                      {formatMoney(doc.freight)}
                    </td>
                  </tr>
                )}
                <tr className="font-bold">
                  <td className="border border-black px-3 py-1">
                    TOTAL EXCLUSIVE GST
                  </td>
                  <td className="border border-black px-3 py-1 text-right min-w-28">
                    {formatMoney(doc.total)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {doc.document_type === "bill" && (
          <div className="mt-2 flex justify-end">
            <table className="border-collapse border border-black text-[11px]">
              <tbody>
                <tr>
                  <td className="border border-black px-3 py-1">Gross Amount</td>
                  <td className="border border-black px-3 py-1 text-right min-w-28">
                    {formatMoney(doc.subtotal)}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-3 py-1">
                    Less Discount
                  </td>
                  <td className="border border-black px-3 py-1 text-right min-w-28">
                    {formatMoney(doc.discount)}
                  </td>
                </tr>
                {doc.gst_rate !== null && doc.gst_rate !== undefined && (
                  <tr>
                    <td className="border border-black px-3 py-1">
                      GST @ {formatGstRate(doc.gst_rate)} %
                    </td>
                    <td className="border border-black px-3 py-1 text-right min-w-28">
                      {formatMoney(doc.gst_amount)}
                    </td>
                  </tr>
                )}
                <tr>
                  <td className="border border-black px-3 py-1">Add Freight</td>
                  <td className="border border-black px-3 py-1 text-right min-w-28">
                    {formatMoney(doc.freight)}
                  </td>
                </tr>
                <tr className="font-bold">
                  <td className="border border-black px-3 py-1">TOTAL</td>
                  <td className="border border-black px-3 py-1 text-right min-w-28">
                    {formatMoney(doc.total)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {termsLines.length > 0 && (
          <div className="mt-4 text-[10px]">
            <p className="font-bold underline">TERMS &amp; CONDITIONS.</p>
            <div className="mt-1 space-y-0.5">
              {termsLines.map((line, index) => (
                <p key={index}>{line}</p>
              ))}
            </div>
          </div>
        )}

        <div className="mt-12 text-[11px] break-inside-avoid">
          <p>Yours faithfully,</p>
          <p className="mt-8 font-bold">For {company.name.toUpperCase()}</p>
        </div>

        <footer className="mt-8 print:mt-0 print:fixed print:bottom-0 print:left-0 print:right-0 print:bg-white border-t border-black pt-1.5 text-center text-[10px]">
          <p>
            ADDRESS: {company.address}  PH: {company.phones}  FAX: {company.fax}
          </p>
          <p>EMAIL: {company.emails}</p>
        </footer>
      </div>
    </div>
  );
}
