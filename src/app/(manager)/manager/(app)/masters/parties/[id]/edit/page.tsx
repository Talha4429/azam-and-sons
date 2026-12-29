import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser, serverApiFetch } from "@/lib/server-api";
import { fetchAllPages } from "@/lib/manager/fetch-all";
import type { Party, PartyCategory } from "@/lib/manager/types";
import PartyForm from "@/components/manager/PartyForm";

const WRITER_ROLES = new Set(["admin", "manager"]);

export default async function EditPartyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [me, partyRes, categoriesRes] = await Promise.all([
    getCurrentUser(),
    serverApiFetch<Party>(`/api/parties/${encodeURIComponent(id)}/`),
    fetchAllPages<PartyCategory>("/api/party-categories/"),
  ]);

  if (!me.ok && (me.status === 401 || me.status === 403)) {
    redirect("/manager/login");
  }
  if (!partyRes.ok) {
    if (partyRes.status === 404) {
      notFound();
    }
    if (partyRes.status === 401 || partyRes.status === 403) {
      redirect("/manager/login");
    }
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        {partyRes.detail || "Unable to load party."}
      </div>
    );
  }

  const canWrite = me.ok && WRITER_ROLES.has(me.data.role.toLowerCase());
  const categories = categoriesRes.ok ? categoriesRes.data : [];

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/manager/masters/parties"
          className="text-sm font-medium text-brand hover:text-brand-dark hover:underline"
        >
          &larr; Back to parties
        </Link>
        <h1 className="mt-2 font-heading text-2xl font-bold text-navy">
          {partyRes.data.name}
        </h1>
      </div>

      <PartyForm
        mode="edit"
        canWrite={canWrite}
        initialParty={partyRes.data}
        categories={categories}
      />
    </div>
  );
}
