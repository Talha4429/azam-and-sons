"use client";

export default function PaginationControls({
  currentPage,
  totalPages,
  count,
  hasPrevious,
  hasNext,
  onPrevious,
  onNext,
}: {
  currentPage: number;
  totalPages: number;
  count: number;
  hasPrevious: boolean;
  hasNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
}) {
  return (
    <div className="border-t border-gray-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm text-steel">
      <span>
        Page {currentPage} of {totalPages} ({count} total)
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={!hasPrevious || currentPage <= 1}
          onClick={onPrevious}
          className="rounded border border-gray-300 bg-white px-3 py-1 text-sm font-medium text-navy hover:bg-mist disabled:opacity-50 disabled:pointer-events-none"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={!hasNext}
          onClick={onNext}
          className="rounded border border-gray-300 bg-white px-3 py-1 text-sm font-medium text-navy hover:bg-mist disabled:opacity-50 disabled:pointer-events-none"
        >
          Next
        </button>
      </div>
    </div>
  );
}
