import Link from "next/link";
import { serverApiFetch } from "@/lib/server-api";
import type { ManagerUser } from "@/lib/manager/types";

const documentCategories = [
  {
    title: "Quotations",
    description: "View customer price quotations and revisions.",
    href: "/manager/documents?type=quotation",
  },
  {
    title: "Purchase Orders (POs)",
    description: "View purchase orders and line delivery/billing progress.",
    href: "/manager/documents?type=po",
  },
  {
    title: "Delivery Challans (DCs)",
    description: "View delivery challans and dispatch references.",
    href: "/manager/documents?type=dc",
  },
  {
    title: "Bills",
    description: "View customer bills and GST invoice records.",
    href: "/manager/documents?type=bill",
  },
];

export default async function ManagerDashboardPage() {
  const me = await serverApiFetch<ManagerUser>("/api/auth/me/");
  const displayName = me.ok
    ? me.data.full_name || me.data.username
    : "Manager";

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <h1 className="font-heading text-2xl font-bold text-navy">
          Welcome, {displayName}
        </h1>
        <p className="mt-1 text-sm text-steel">
          Select a document list below to browse records.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {documentCategories.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="block rounded-lg border border-gray-200 bg-white p-5 hover:border-brand hover:bg-mist/40 transition-colors"
          >
            <h2 className="font-heading text-lg font-semibold text-navy">
              {item.title}
            </h2>
            <p className="mt-1 text-sm text-steel">{item.description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
