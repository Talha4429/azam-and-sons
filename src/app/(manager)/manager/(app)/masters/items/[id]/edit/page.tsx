import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser, serverApiFetch } from "@/lib/server-api";
import { fetchAllPages } from "@/lib/manager/fetch-all";
import type { Item, ItemCategory, Unit } from "@/lib/manager/types";
import ItemForm from "@/components/manager/ItemForm";

const WRITER_ROLES = new Set(["admin", "manager"]);

export default async function EditItemPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [me, itemRes, categoriesRes, unitsRes] = await Promise.all([
    getCurrentUser(),
    serverApiFetch<Item>(`/api/items/${encodeURIComponent(id)}/`),
    fetchAllPages<ItemCategory>("/api/item-categories/"),
    fetchAllPages<Unit>("/api/units/"),
  ]);

  if (!me.ok && (me.status === 401 || me.status === 403)) {
    redirect("/manager/login");
  }
  if (!itemRes.ok) {
    if (itemRes.status === 404) {
      notFound();
    }
    if (itemRes.status === 401 || itemRes.status === 403) {
      redirect("/manager/login");
    }
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        {itemRes.detail || "Unable to load item."}
      </div>
    );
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
          {itemRes.data.name}
        </h1>
      </div>

      <ItemForm
        mode="edit"
        canWrite={canWrite}
        initialItem={itemRes.data}
        categories={categories}
        units={units}
      />
    </div>
  );
}
