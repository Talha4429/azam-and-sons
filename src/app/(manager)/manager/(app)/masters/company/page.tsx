import { notFound, redirect } from "next/navigation";
import { getCurrentUser, serverApiFetch } from "@/lib/server-api";
import type { CompanyProfile } from "@/lib/manager/types";
import CompanyForm from "@/components/manager/CompanyForm";

export default async function CompanyProfilePage() {
  const [me, companyRes] = await Promise.all([
    getCurrentUser(),
    serverApiFetch<CompanyProfile>("/api/company/"),
  ]);

  if (!me.ok && (me.status === 401 || me.status === 403)) {
    redirect("/manager/login");
  }
  if (!companyRes.ok) {
    if (companyRes.status === 404) {
      notFound();
    }
    if (companyRes.status === 401 || companyRes.status === 403) {
      redirect("/manager/login");
    }
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        {companyRes.detail || "Unable to load company profile."}
      </div>
    );
  }

  const canWrite = me.ok && me.data.role.toLowerCase() === "admin";

  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl font-bold text-navy">
        Company Profile
      </h1>

      <CompanyForm canWrite={canWrite} initialCompany={companyRes.data} />
    </div>
  );
}
