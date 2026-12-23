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
import DocumentForm from "@/components/manager/DocumentForm";
import DcEditForm from "@/components/manager/DcEditForm";
import BillEditForm from "@/components/manager/BillEditForm";
import { formatDocNumber, formatDocType } from "@/lib/manager/format";

export default async function EditDocumentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const docRes = await serverApiFetch<DocumentDetail>(
    `/api/documents/${encodeURIComponent(id)}/`
  );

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
  if (doc.status !== "draft") {
    redirect(`/manager/documents/${doc.id}`);
  }

  let formNode: React.ReactNode;

  if (doc.document_type === "quotation" || doc.document_type === "po") {
    const [partyRes, unitsRes, projectsRes] = await Promise.all([
      serverApiFetch<Party>(`/api/parties/${doc.party}/`),
      serverApiFetch<PaginatedResponse<Unit>>("/api/units/"),
      serverApiFetch<PaginatedResponse<Project>>("/api/projects/"),
    ]);

    const initialParty = partyRes.ok ? partyRes.data : null;
    const units = unitsRes.ok ? unitsRes.data.results : [];
    const projects = projectsRes.ok
      ? projectsRes.data.results.filter((p) => p.is_active)
      : [];

    formNode = (
      <DocumentForm
        mode="edit"
        documentType={doc.document_type}
        initialDocument={doc}
        initialParty={initialParty}
        units={units}
        projects={projects}
      />
    );
  } else if (doc.document_type === "dc") {
    formNode = <DcEditForm initialDocument={doc} />;
  } else {
    formNode = <BillEditForm initialDocument={doc} />;
  }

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
          Edit {formatDocType(doc.document_type)}{" "}
          {formatDocNumber(doc.number, doc.revision)}
        </h1>
      </div>

      {formNode}
    </div>
  );
}
