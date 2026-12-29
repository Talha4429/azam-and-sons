import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/server-api";
import { fetchAllPages } from "@/lib/manager/fetch-all";
import type { ItemCategory, Unit } from "@/lib/manager/types";
import ItemForm from "@/components/manager/ItemForm";

const WRITER_ROLES = new Set(["admin", "manager"]);

export default async function NewItemPage() {
  const [me, categoriesRes, unitsRes] = await Promise.all([
    getCurrentUser(),
    fetchAllPages<ItemCategory>("/api/item-categories/"),
    fetchAllPages<Unit>("/api/units/"),
  ]);

  if (!me.ok && (me.status === 401 || me.status === 403)) {
    redirect("/manager/login");
  }
  if (
    (!categoriesRes.ok &&
      (categoriesRes.status === 401 || categoriesRes.status === 403)) ||
    (!unitsRes.ok && (unitsRes.status === 401 || unitsRes.status === 403))
  ) {
    redirect("/manager/login");
  }

  const canWrite = me.ok && WRITER_ROLES.has(me.data.role.toLowerCase());
  const categories = categoriesRes.ok ? categoriesRes.data : [];
  const units = unitsRes.ok ? unitsRes.data : [];

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/manager/masters/items"
          className="text-sm font-medium text-brand hover:text-brand-dark hover:underline"
        >
          &larr; Back to items
        </Link>
        <h1 className="mt-2 font-heading text-2xl font-bold text-navy">
          New Item
        </h1>
      </div>

      {canWrite ? (
        <ItemForm
          mode="create"
          canWrite={true}
          categories={categories}
          units={units}
        />
      ) : (
        <div className="rounded-lg border border-gray-200 bg-white p-6 text-sm text-steel">
          You have read-only access to master data and cannot create items.
        </div>
      )}
    </div>
  );
}
