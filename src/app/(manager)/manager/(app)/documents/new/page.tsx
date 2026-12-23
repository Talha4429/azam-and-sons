import Link from "next/link";
import { redirect } from "next/navigation";
import { serverApiFetch } from "@/lib/server-api";
import type { PaginatedResponse, Project, Unit } from "@/lib/manager/types";
import DocumentForm from "@/components/manager/DocumentForm";

export default async function NewQuotationPage() {
  const [unitsRes, projectsRes] = await Promise.all([
    serverApiFetch<PaginatedResponse<Unit>>("/api/units/"),
    serverApiFetch<PaginatedResponse<Project>>("/api/projects/"),
  ]);

  if (
    (!unitsRes.ok && (unitsRes.status === 401 || unitsRes.status === 403)) ||
    (!projectsRes.ok &&
      (projectsRes.status === 401 || projectsRes.status === 403))
  ) {
    redirect("/manager/login");
  }

  const units = unitsRes.ok ? unitsRes.data.results : [];
  const projects = projectsRes.ok
    ? projectsRes.data.results.filter((p) => p.is_active)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            href="/manager/documents"
            className="text-sm font-medium text-brand hover:text-brand-dark hover:underline"
          >
            &larr; Back to documents
          </Link>
          <h1 className="mt-2 font-heading text-2xl font-bold text-navy">
            New Quotation
          </h1>
        </div>
      </div>

      <DocumentForm
        mode="create"
        documentType="quotation"
        units={units}
        projects={projects}
      />
    </div>
  );
}
