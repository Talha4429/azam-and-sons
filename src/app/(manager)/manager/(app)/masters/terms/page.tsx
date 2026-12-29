import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/server-api";
import { fetchAllPages } from "@/lib/manager/fetch-all";
import type { TermsTemplate } from "@/lib/manager/types";
import TermsManager from "@/components/manager/TermsManager";

export default async function TermsTemplatesPage() {
  const [me, termsRes] = await Promise.all([
    getCurrentUser(),
    fetchAllPages<TermsTemplate>("/api/terms-templates/"),
  ]);

  if (!me.ok && (me.status === 401 || me.status === 403)) {
    redirect("/manager/login");
  }
  if (!termsRes.ok && (termsRes.status === 401 || termsRes.status === 403)) {
    redirect("/manager/login");
  }

  const canWrite = me.ok && me.data.role.toLowerCase() === "admin";

  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl font-bold text-navy">
        Terms Templates
      </h1>

      {!termsRes.ok ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-800">
          {termsRes.detail || "Unable to load terms templates."}
        </div>
      ) : (
        <TermsManager canWrite={canWrite} initialTemplates={termsRes.data} />
      )}
    </div>
  );
}
