import Link from "next/link";
import { redirect } from "next/navigation";
import { checkManagerSession } from "@/lib/manager/session";
import { formatRole } from "@/lib/manager/format";
import ServerUnreachable from "@/components/manager/ServerUnreachable";
import LogoutButton from "@/components/manager/LogoutButton";

const documentLinks = [
  { label: "All", href: "/manager/documents" },
  { label: "Quotations", href: "/manager/documents?type=quotation" },
  { label: "POs", href: "/manager/documents?type=po" },
  { label: "DCs", href: "/manager/documents?type=dc" },
  { label: "Bills", href: "/manager/documents?type=bill" },
];

const masterLinks = [
  { label: "Parties", href: "/manager/masters/parties" },
  { label: "Items", href: "/manager/masters/items" },
  { label: "Categories", href: "/manager/masters/categories" },
  { label: "Units", href: "/manager/masters/units" },
  { label: "Projects", href: "/manager/masters/projects" },
  { label: "Terms templates", href: "/manager/masters/terms" },
  { label: "Company", href: "/manager/masters/company" },
];

export default async function ManagerAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await checkManagerSession();

  if (!session.ok) {
    return <ServerUnreachable detail={session.detail} />;
  }

  const user = session.user;
  if (user.must_change_password) {
    redirect("/manager/change-password");
  }

  const displayName = user.full_name || user.username;
  const isAdmin = user.role.toLowerCase() === "admin";
  const visibleMasterLinks = isAdmin
    ? [...masterLinks, { label: "Staff", href: "/manager/staff" }]
    : masterLinks;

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
            <Link
              href="/manager/change-password"
              className="text-sm font-medium text-brand hover:text-brand-dark hover:underline"
            >
              Change password
            </Link>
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

            <div>
              <span className="block px-3 py-2 text-sm font-semibold text-navy">
                Masters
              </span>
              <ul className="mt-1 space-y-0.5 pl-3 border-l border-gray-200 ml-3">
                {visibleMasterLinks.map((item) => (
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
