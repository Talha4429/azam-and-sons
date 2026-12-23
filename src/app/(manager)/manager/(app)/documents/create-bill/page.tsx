import Link from "next/link";
import { redirect } from "next/navigation";
import { serverApiFetch } from "@/lib/server-api";
import type { DocumentDetail, Party } from "@/lib/manager/types";
import CreateBillForm from "@/components/manager/CreateBillForm";

export default async function CreateBillPage({
  searchParams,
}: {
  searchParams: Promise<{ dc?: string }>;
}) {
  const { dc } = await searchParams;
  let initialParty: Party | null = null;
  let initialDcId: number | null = null;

  if (dc) {
    const dcRes = await serverApiFetch<DocumentDetail>(
      `/api/documents/${encodeURIComponent(dc)}/`
    );
    if (!dcRes.ok && (dcRes.status === 401 || dcRes.status === 403)) {
      redirect("/manager/login");
    }
    if (dcRes.ok && dcRes.data.document_type === "dc") {
      initialDcId = dcRes.data.id;
      const partyRes = await serverApiFetch<Party>(
        `/api/parties/${dcRes.data.party}/`
      );
      if (partyRes.ok) {
        initialParty = partyRes.data;
      }
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/manager/documents?type=bill"
          className="text-sm font-medium text-brand hover:text-brand-dark hover:underline"
        >
          &larr; Back to bills
        </Link>
        <h1 className="mt-2 font-heading text-2xl font-bold text-navy">
          New Bill from Delivery Challans
        </h1>
      </div>

      <CreateBillForm initialParty={initialParty} initialDcId={initialDcId} />
    </div>
  );
}
