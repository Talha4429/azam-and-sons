import Link from "next/link";
import { redirect } from "next/navigation";
import { serverApiFetch } from "@/lib/server-api";
import type { ManagerUser } from "@/lib/manager/types";
import { formatRole } from "@/lib/manager/format";
import LogoutButton from "./LogoutButton";

const documentLinks = [
  { label: "All", href: "/manager/documents" },
  { label: "Quotations", href: "/manager/documents?type=quotation" },
  { label: "POs", href: "/manager/documents?type=po" },
  { label: "DCs", href: "/manager/documents?type=dc" },
  { label: "Bills", href: "/manager/documents?type=bill" },
];

export default async function ManagerAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const me = await serverApiFetch<ManagerUser>("/api/auth/me/");

  if (!me.ok) {
    if (me.status === 401 || me.status === 403) {
      redirect("/manager/login");
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-mist px-4 py-12">
        <div className="w-full max-w-md rounded-lg border border-red-200 bg-white p-6 text-center shadow-sm">
          <h1 className="font-heading text-xl font-bold text-navy">
            Cannot reach the server
          </h1>
          <p className="mt-2 text-sm text-steel">
            {me.detail || "The backend service is currently unavailable. Please try again shortly."}
          </p>
        </div>
      </div>
    );
  }

  const user = me.data;
  const displayName = user.full_name || user.username;

  return (
    <div className="min-h-screen flex flex-col bg-mist">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/manager"
              className="font-heading text-lg font-bold text-navy hover:text-brand transition-colors"
            >
              Azam &amp; Sons
            </Link>
            <span className="rounded bg-mist px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-brand-dark border border-gray-200">
              Manager
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium text-navy leading-tight">
                {displayName}
              </p>
              <p className="text-xs text-steel leading-tight">
                {formatRole(user.role)}
              </p>
            </div>
            <LogoutButton />
          </div>
        </div>
      </header>

      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col md:flex-row gap-6">
        <nav
          aria-label="Manager navigation"
          className="w-full md:w-56 shrink-0"
        >
          <div className="rounded-lg border border-gray-200 bg-white p-3 space-y-4">
            <div>
              <Link
                href="/manager"
                className="block rounded px-3 py-2 text-sm font-semibold text-navy hover:bg-mist hover:text-brand transition-colors"
              >
                Dashboard
              </Link>
            </div>

            <div>
              <Link
                href="/manager/documents"
                className="block rounded px-3 py-2 text-sm font-semibold text-navy hover:bg-mist hover:text-brand transition-colors"
              >
                Documents
              </Link>
              <ul className="mt-1 space-y-0.5 pl-3 border-l border-gray-200 ml-3">
                {documentLinks.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="block rounded px-3 py-1.5 text-sm text-steel hover:bg-mist hover:text-brand transition-colors"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </nav>

        <div className="flex-1 min-w-0">{children}</div>
      </div>
    </div>
  );
}
