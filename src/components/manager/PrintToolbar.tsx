"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

async function waitForImages() {
  await Promise.all(
    Array.from(document.images).map((img) => img.decode().catch(() => {}))
  );
}

export default function PrintToolbar({
  documentId,
  canShowPictures = false,
  showPictures = false,
}: {
  documentId: number;
  canShowPictures?: boolean;
  showPictures?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [preparing, setPreparing] = useState(false);
  const preparingRef = useRef(false);

  async function handlePrint() {
    if (preparingRef.current) return;
    preparingRef.current = true;
    setPreparing(true);
    await waitForImages();
    preparingRef.current = false;
    setPreparing(false);
    window.print();
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "p") {
        event.preventDefault();
        handlePrint();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  return (
    <div className="print:hidden w-full max-w-[210mm] mx-auto mb-4 flex flex-wrap items-center justify-between gap-3 rounded border border-gray-300 bg-white px-4 py-2.5 text-sm shadow-sm">
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href={`/manager/documents/${documentId}`}
          className="font-medium text-brand hover:text-brand-dark hover:underline"
        >
          &larr; Back to document
        </Link>
        <button
          type="button"
          onClick={handlePrint}
          disabled={preparing}
          className="rounded bg-brand px-3.5 py-1.5 font-medium text-white hover:bg-brand-dark transition-colors disabled:opacity-60"
        >
          {preparing ? "Preparing..." : "Print"}
        </button>
        {canShowPictures && (
          <label className="inline-flex items-center gap-2 text-navy">
            <input
              type="checkbox"
              checked={showPictures}
              onChange={(e) =>
                router.replace(
                  e.target.checked ? `${pathname}?pictures=1` : pathname,
                  { scroll: false }
                )
              }
              className="rounded border-gray-300"
            />
            Show item pictures
          </label>
        )}
      </div>
      <p className="text-xs text-steel">
        To save a PDF, choose Save as PDF as the destination in the print dialog
      </p>
    </div>
  );
}
