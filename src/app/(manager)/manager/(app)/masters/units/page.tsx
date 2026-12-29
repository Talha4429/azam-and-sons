import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/server-api";
import { fetchAllPages } from "@/lib/manager/fetch-all";
import type { Unit } from "@/lib/manager/types";
import SimpleListManager from "@/components/manager/SimpleListManager";

const WRITER_ROLES = new Set(["admin", "manager"]);

export default async function UnitsPage() {
  const [me, unitsRes] = await Promise.all([
    getCurrentUser(),
    fetchAllPages<Unit>("/api/units/"),
  ]);

  if (!me.ok && (me.status === 401 || me.status === 403)) {
    redirect("/manager/login");
  }
  if (!unitsRes.ok && (unitsRes.status === 401 || unitsRes.status === 403)) {
    redirect("/manager/login");
  }

  const canWrite = me.ok && WRITER_ROLES.has(me.data.role.toLowerCase());
  const units = unitsRes.ok ? unitsRes.data : [];

  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl font-bold text-navy">Units</h1>

      {!unitsRes.ok ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-800">
          {unitsRes.detail || "Unable to load units."}
        </div>
      ) : (
        <SimpleListManager
          title="Units"
          endpoint="/api/units"
          canWrite={canWrite}
          initialItems={units}
          hasShortName={true}
        />
      )}
    </div>
  );
}
