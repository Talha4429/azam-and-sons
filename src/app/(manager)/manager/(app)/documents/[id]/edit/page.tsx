import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { serverApiFetch } from "@/lib/server-api";
import type {
  DocumentDetail,
  PaginatedResponse,
  Party,
  Project,
  Unit,
} from "@/lib/manager/types";
import QuotationForm from "@/components/manager/QuotationForm";
import { formatDocNumber } from "@/lib/manager/format";

export default async function EditQuotationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [docRes, unitsRes, projectsRes] = await Promise.all([
    serverApiFetch<DocumentDetail>(
      `/api/documents/${encodeURIComponent(id)}/`
    ),
    serverApiFetch<PaginatedResponse<Unit>>("/api/units/"),
    serverApiFetch<PaginatedResponse<Project>>("/api/projects/"),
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
        {docRes.detail || "Unable to load document."}
      </div>
    );
  }

  const doc = docRes.data;
  if (doc.status !== "draft" || doc.document_type !== "quotation") {
    redirect(`/manager/documents/${doc.id}`);
  }

  const partyRes = await serverApiFetch<Party>(`/api/parties/${doc.party}/`);
  const initialParty = partyRes.ok ? partyRes.data : null;
  const units = unitsRes.ok ? unitsRes.data.results : [];
  const projects = projectsRes.ok
    ? projectsRes.data.results.filter((p) => p.is_active)
    : [];

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/manager/documents/${doc.id}`}
          className="text-sm font-medium text-brand hover:text-brand-dark hover:underline"
        >
          &larr; Back to {formatDocNumber(doc.number, doc.revision)}
        </Link>
        <h1 className="mt-2 font-heading text-2xl font-bold text-navy">
          Edit Quotation {formatDocNumber(doc.number, doc.revision)}
        </h1>
      </div>

      <QuotationForm
        mode="edit"
        initialDocument={doc}
        initialParty={initialParty}
        units={units}
        projects={projects}
      />
    </div>
  );
}
