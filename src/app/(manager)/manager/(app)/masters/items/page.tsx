import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/server-api";
import { fetchAllPages } from "@/lib/manager/fetch-all";
import type { ItemCategory, Unit } from "@/lib/manager/types";
import ItemsList from "@/components/manager/ItemsList";

const WRITER_ROLES = new Set(["admin", "manager"]);

export default async function ItemsPage() {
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
    <ItemsList canWrite={canWrite} categories={categories} units={units} />
  );
}
