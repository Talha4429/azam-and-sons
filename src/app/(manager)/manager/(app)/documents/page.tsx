import { Suspense } from "react";
import DocumentsList from "./DocumentsList";

export default function ManagerDocumentsPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-lg border border-gray-200 bg-white p-8 text-center text-sm text-steel">
          Loading documents...
        </div>
      }
    >
      <DocumentsList />
    </Suspense>
  );
}
