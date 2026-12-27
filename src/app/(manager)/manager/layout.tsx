import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";

export const metadata: Metadata = {
  title: "Manager",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function ManagerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();

  if (!process.env.API_ORIGIN?.trim()) {
    notFound();
  }

  return (
    <main id="main" className="flex-1 w-full">
      {children}
    </main>
  );
}
