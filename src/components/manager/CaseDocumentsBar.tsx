import Link from "next/link";
import {
  formatDocNumber,
  formatDocType,
  getStatusBadge,
} from "@/lib/manager/format";
import type { CaseDocument, DocumentType } from "@/lib/manager/types";

const STAGES: { type: DocumentType; label: string }[] = [
  { type: "quotation", label: "Quotations" },
  { type: "po", label: "POs" },
  { type: "dc", label: "DCs" },
  { type: "bill", label: "Bills" },
];

const VISIBLE_PER_STAGE = 6;

function sortDocuments(a: CaseDocument, b: CaseDocument): number {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  if (a.number !== b.number) {
    return a.number.localeCompare(b.number, undefined, { numeric: true });
  }
  return a.revision - b.revision;
}

function Chip({ doc }: { doc: CaseDocument }) {
  const badge = getStatusBadge(doc.status);
  const content = (
    <>
      <span className="text-steel">{formatDocType(doc.document_type)}</span>
      <span className="font-semibold text-navy">
        {formatDocNumber(doc.number, doc.revision)}
      </span>
      {doc.document_type === "po" && doc.customer_po_number && (
        <span className="text-steel">({doc.customer_po_number})</span>
      )}
      <span
        className={`rounded-full border px-1.5 text-[10px] font-medium leading-4 ${badge.className}`}
      >
        {badge.label}
      </span>
    </>
  );
  const base =
    "inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs whitespace-nowrap";

  if (doc.is_current) {
    return (
      <span
        aria-current="page"
        className={`${base} border-brand bg-mist ring-1 ring-brand`}
      >
        {content}
      </span>
    );
  }
  return (
    <Link
      href={`/manager/documents/${doc.id}`}
      className={`${base} border-gray-300 bg-white hover:border-brand hover:bg-mist transition-colors`}
    >
      {content}
    </Link>
  );
}

export default function CaseDocumentsBar({
  documents,
}: {
  documents: CaseDocument[];
}) {
  if (documents.filter((doc) => !doc.is_current).length === 0) {
    return null;
  }

  const stages = STAGES.map((stage) => ({
    ...stage,
    docs: documents
      .filter((doc) => doc.document_type === stage.type)
      .sort(sortDocuments),
  })).filter((stage) => stage.docs.length > 0);

  return (
    <nav
      aria-label="Documents in this case"
      className="rounded-lg border border-gray-200 bg-white px-4 py-3 space-y-2"
    >
      {stages.map((stage) => {
        const currentIndex = stage.docs.findIndex((doc) => doc.is_current);
        const overflow = stage.docs.length > VISIBLE_PER_STAGE;
        const visible = overflow
          ? stage.docs.filter(
              (_, index) => index < VISIBLE_PER_STAGE || index === currentIndex
            )
          : stage.docs;
        const hidden = stage.docs.filter((doc) => !visible.includes(doc));

        return (
          <div key={stage.type} className="flex flex-wrap items-center gap-1.5">
            <span className="w-20 shrink-0 text-xs font-semibold uppercase tracking-wide text-steel">
              {stage.label}
            </span>
            {visible.map((doc) => (
              <Chip key={doc.id} doc={doc} />
            ))}
            {hidden.length > 0 && (
              <details className="group">
                <summary className="cursor-pointer list-none rounded border border-dashed border-gray-300 px-2 py-0.5 text-xs font-medium text-brand hover:bg-mist group-open:hidden">
                  +{hidden.length} more
                </summary>
                <div className="flex flex-wrap items-center gap-1.5">
                  {hidden.map((doc) => (
                    <Chip key={doc.id} doc={doc} />
                  ))}
                </div>
              </details>
            )}
          </div>
        );
      })}
    </nav>
  );
}
