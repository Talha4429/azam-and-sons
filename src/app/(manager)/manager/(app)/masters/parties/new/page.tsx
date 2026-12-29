import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/server-api";
import { fetchAllPages } from "@/lib/manager/fetch-all";
import type { PartyCategory } from "@/lib/manager/types";
import PartyForm from "@/components/manager/PartyForm";

const WRITER_ROLES = new Set(["admin", "manager"]);

export default async function NewPartyPage() {
  const [me, categoriesRes] = await Promise.all([
    getCurrentUser(),
    fetchAllPages<PartyCategory>("/api/party-categories/"),
  ]);

  if (!me.ok && (me.status === 401 || me.status === 403)) {
    redirect("/manager/login");
  }
  if (
    !categoriesRes.ok &&
    (categoriesRes.status === 401 || categoriesRes.status === 403)
  ) {
    redirect("/manager/login");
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
          New Party
        </h1>
      </div>

      {canWrite ? (
        <PartyForm mode="create" canWrite={true} categories={categories} />
      ) : (
        <div className="rounded-lg border border-gray-200 bg-white p-6 text-sm text-steel">
          You have read-only access to master data and cannot create parties.
        </div>
      )}
    </div>
  );
}
