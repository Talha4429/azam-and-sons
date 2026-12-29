import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/server-api";
import { fetchAllPages } from "@/lib/manager/fetch-all";
import type { ItemCategory, PartyCategory } from "@/lib/manager/types";
import SimpleListManager from "@/components/manager/SimpleListManager";

const WRITER_ROLES = new Set(["admin", "manager"]);

export default async function CategoriesPage() {
  const [me, partyCatsRes, itemCatsRes] = await Promise.all([
    getCurrentUser(),
    fetchAllPages<PartyCategory>("/api/party-categories/"),
    fetchAllPages<ItemCategory>("/api/item-categories/"),
  ]);

  if (!me.ok && (me.status === 401 || me.status === 403)) {
    redirect("/manager/login");
  }
  if (
    (!partyCatsRes.ok &&
      (partyCatsRes.status === 401 || partyCatsRes.status === 403)) ||
    (!itemCatsRes.ok &&
      (itemCatsRes.status === 401 || itemCatsRes.status === 403))
  ) {
    redirect("/manager/login");
  }

  const canWrite = me.ok && WRITER_ROLES.has(me.data.role.toLowerCase());
  const partyCategories = partyCatsRes.ok ? partyCatsRes.data : [];
  const itemCategories = itemCatsRes.ok ? itemCatsRes.data : [];

  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl font-bold text-navy">Categories</h1>

      <SimpleListManager
        title="Party Categories"
        endpoint="/api/party-categories"
        canWrite={canWrite}
        initialItems={partyCategories}
      />

      <SimpleListManager
        title="Item Categories"
        endpoint="/api/item-categories"
        canWrite={canWrite}
        initialItems={itemCategories}
      />
    </div>
  );
}
