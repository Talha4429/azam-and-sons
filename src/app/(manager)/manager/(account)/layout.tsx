import Link from "next/link";
import { checkManagerSession } from "@/lib/manager/session";
import ServerUnreachable from "@/components/manager/ServerUnreachable";
import LogoutButton from "@/components/manager/LogoutButton";

export default async function ManagerAccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await checkManagerSession();

  if (!session.ok) {
    return <ServerUnreachable detail={session.detail} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-mist">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            href="/manager"
            className="font-heading text-lg font-bold text-navy hover:text-brand transition-colors"
          >
            Azam &amp; Sons
          </Link>
          <LogoutButton />
        </div>
      </header>

      <div className="flex-1 w-full max-w-md mx-auto px-4 py-10">
        {children}
      </div>
    </div>
  );
}
