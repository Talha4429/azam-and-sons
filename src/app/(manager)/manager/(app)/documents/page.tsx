import { Suspense } from "react";
import { getCurrentUser } from "@/lib/server-api";
import DocumentsList from "./DocumentsList";

export default async function ManagerDocumentsPage() {
  const me = await getCurrentUser();
  const userRole = me.ok ? me.data.role : "";

  return (
    <Suspense
      fallback={
        <div className="rounded-lg border border-gray-200 bg-white p-8 text-center text-sm text-steel">
          Loading documents...
        </div>
      }
    >
      <DocumentsList userRole={userRole} />
    </Suspense>
  );
}
