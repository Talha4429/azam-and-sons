"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import PaginationControls from "@/components/manager/PaginationControls";

export default function QueryPagination({
  currentPage,
  totalPages,
  count,
  hasPrevious,
  hasNext,
}: {
  currentPage: number;
  totalPages: number;
  count: number;
  hasPrevious: boolean;
  hasNext: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function goToPage(page: number) {
    const next = new URLSearchParams(searchParams.toString());
    if (page > 1) {
      next.set("page", String(page));
    } else {
      next.delete("page");
    }
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  return (
    <PaginationControls
      currentPage={currentPage}
      totalPages={totalPages}
      count={count}
      hasPrevious={hasPrevious}
      hasNext={hasNext}
      onPrevious={() => goToPage(currentPage - 1)}
      onNext={() => goToPage(currentPage + 1)}
    />
  );
}
