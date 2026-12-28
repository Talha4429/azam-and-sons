"use client";

import Link from "next/link";

export default function PrintToolbar({ documentId }: { documentId: number }) {
  return (
    <div className="print:hidden w-full max-w-[210mm] mx-auto mb-4 flex flex-wrap items-center justify-between gap-3 rounded border border-gray-300 bg-white px-4 py-2.5 text-sm shadow-sm">
      <div className="flex items-center gap-3">
        <Link
          href={`/manager/documents/${documentId}`}
          className="font-medium text-brand hover:text-brand-dark hover:underline"
        >
          &larr; Back to document
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="rounded bg-brand px-3.5 py-1.5 font-medium text-white hover:bg-brand-dark transition-colors"
        >
          Print
        </button>
      </div>
      <p className="text-xs text-steel">
        To save a PDF, choose Save as PDF as the destination in the print dialog
      </p>
    </div>
  );
}
