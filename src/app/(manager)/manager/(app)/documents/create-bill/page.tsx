import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { serverApiFetch } from "@/lib/server-api";
import { formatDocNumber } from "@/lib/manager/format";
import type { DocumentDetail } from "@/lib/manager/types";
import CreateBillForm from "@/components/manager/CreateBillForm";
import BillPoPicker from "@/components/manager/BillPoPicker";

async function loadDocument(id: string) {
  const res = await serverApiFetch<DocumentDetail>(
    `/api/documents/${encodeURIComponent(id)}/`
  );
  if (!res.ok && (res.status === 401 || res.status === 403)) {
    redirect("/manager/login");
  }
  return res;
}

export default async function CreateBillPage({
  searchParams,
}: {
  searchParams: Promise<{ po?: string; dc?: string }>;
}) {
  const { po, dc } = await searchParams;

  if (!po && dc) {
    const dcRes = await loadDocument(dc);
    const dcPoId = dcRes.ok ? dcRes.data.references.pos[0]?.id : undefined;
    if (dcRes.ok && dcRes.data.document_type === "dc" && dcPoId) {
      redirect(`/manager/documents/create-bill?po=${dcPoId}&dc=${dcRes.data.id}`);
    }
    redirect("/manager/documents/create-bill");
  }

  const backLink = (
    <Link
      href="/manager/documents?type=bill"
      className="text-sm font-medium text-brand hover:text-brand-dark hover:underline"
    >
      &larr; Back to bills
    </Link>
  );

  if (!po) {
    return (
      <div className="space-y-6">
        <div>
          {backLink}
          <h1 className="mt-2 font-heading text-2xl font-bold text-navy">
            New Bill
          </h1>
          <p className="mt-1 text-sm text-steel">
            Choose the PO to bill. Only POs with delivered items still to bill
            are listed.
          </p>
        </div>
        <BillPoPicker />
      </div>
    );
  }

  const poRes = await loadDocument(po);
  if (!poRes.ok) {
    if (poRes.status === 404) {
      notFound();
    }
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        {poRes.detail || "Unable to load purchase order."}
      </div>
    );
  }

  const poDoc = poRes.data;
  if (poDoc.document_type !== "po" || poDoc.status !== "finalized") {
    redirect("/manager/documents/create-bill");
  }

  const initialDcId = dc && /^\d+$/.test(dc) ? Number(dc) : null;

  return (
    <div className="space-y-6">
      <div>
        {backLink}
        <h1 className="mt-2 font-heading text-2xl font-bold text-navy">
          New Bill for PO {formatDocNumber(poDoc.number, poDoc.revision)}
        </h1>
        <p className="mt-1 text-sm text-steel">
          {poDoc.party_name}
          {poDoc.customer_po_number
            ? ` · Customer PO ${poDoc.customer_po_number}`
            : ""}
          {" · "}
          <Link
            href="/manager/documents/create-bill"
            className="font-medium text-brand hover:text-brand-dark hover:underline"
          >
            Choose another PO
          </Link>
        </p>
      </div>

      <CreateBillForm poId={poDoc.id} initialDcId={initialDcId} />
    </div>
  );
}
