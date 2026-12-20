import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Manager",
  robots: {
    index: false,
    follow: false,
  },
};

export default function ManagerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main id="main" className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 py-12 w-full">
      {children}
    </main>
  );
}
