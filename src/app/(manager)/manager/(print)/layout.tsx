import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { checkManagerSession } from "@/lib/manager/session";
import ServerUnreachable from "@/components/manager/ServerUnreachable";

export const metadata: Metadata = {
  title: "Print Document",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function ManagerPrintLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await checkManagerSession();

  if (!session.ok) {
    return <ServerUnreachable detail={session.detail} />;
  }

  if (session.user.must_change_password) {
    redirect("/manager/change-password");
  }

  return (
    <>
      <style>{`
        @page {
          size: A4;
          margin: 10mm 12mm;
        }
        @media print {
          html,
          body {
            background: #ffffff !important;
            margin: 0 !important;
            padding: 0 !important;
          }
        }
      `}</style>
      <div className="min-h-screen bg-gray-200 py-6 px-4 print:min-h-0 print:bg-white print:p-0">
        {children}
      </div>
    </>
  );
}
