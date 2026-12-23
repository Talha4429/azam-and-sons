import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { serverApiFetch } from "@/lib/server-api";
import { formatDocNumber } from "@/lib/manager/format";
import type { DeliverableLine, DocumentDetail } from "@/lib/manager/types";
import CreateDcForm from "@/components/manager/CreateDcForm";

export default async function CreateDcPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [docRes, deliverableRes] = await Promise.all([
    serverApiFetch<DocumentDetail>(
      `/api/documents/${encodeURIComponent(id)}/`
    ),
    serverApiFetch<DeliverableLine[]>(
      `/api/documents/${encodeURIComponent(id)}/deliverable/`
    ),
  ]);

  if (!docRes.ok) {
    if (docRes.status === 404) {
      notFound();
    }
    if (docRes.status === 401 || docRes.status === 403) {
      redirect("/manager/login");
    }
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        {docRes.detail || "Unable to load purchase order."}
      </div>
    );
  }

  const doc = docRes.data;
  if (doc.document_type !== "po" || doc.status !== "finalized") {
    redirect(`/manager/documents/${doc.id}`);
  }

  if (!deliverableRes.ok) {
    if (deliverableRes.status === 401 || deliverableRes.status === 403) {
      redirect("/manager/login");
    }
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        {deliverableRes.detail || "Unable to load deliverable lines."}
      </div>
    );
  }

  const deliverable = deliverableRes.data;
  const hasAnyRemaining = deliverable.some((line) =>
    /[1-9]/.test(line.remaining_quantity)
  );

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/manager/documents/${doc.id}`}
          className="text-sm font-medium text-brand hover:text-brand-dark hover:underline"
        >
          &larr; Back to PO {formatDocNumber(doc.number, doc.revision)}
        </Link>
        <h1 className="mt-2 font-heading text-2xl font-bold text-navy">
          Create Delivery Challan from PO{" "}
          {formatDocNumber(doc.number, doc.revision)}
        </h1>
        <p className="mt-1 text-sm text-steel">{doc.party_name}</p>
      </div>

      {!hasAnyRemaining ? (
        <div className="rounded-lg border border-gray-200 bg-white p-6 space-y-3">
          <p className="text-sm text-navy font-medium">
            Nothing remaining to deliver on this purchase order.
          </p>
          <p className="text-sm text-steel">
            All lines have already been delivered.
          </p>
        </div>
      ) : (
        <CreateDcForm poId={doc.id} lines={deliverable} />
      )}
    </div>
  );
}
