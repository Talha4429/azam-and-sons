"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch, ApiError } from "@/lib/api";
import { formatDate, formatDocNumber } from "@/lib/manager/format";
import type {
  DocumentListItem,
  PaginatedResponse,
} from "@/lib/manager/types";
import PaginationControls from "@/components/manager/PaginationControls";

export default function BillPoPicker() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number | null>(null);
  const [state, setState] = useState<{
    key: string;
    data: PaginatedResponse<DocumentListItem> | null;
    error: string | null;
  }>({ key: "", data: null, error: null });

  const key = `${search}|${page}`;
  const loading = state.key !== key;
  const data = state.key === key ? state.data : null;
  const error = state.key === key ? state.error : null;

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === search) return;
    const timer = setTimeout(() => {
      setSearch(trimmed);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, search]);

  useEffect(() => {
    let cancelled = false;
    const requestKey = `${search}|${page}`;
    const qs = new URLSearchParams({
      type: "po",
      status: "finalized",
      has_unbilled_dcs: "true",
      page: String(page),
    });
    if (search) qs.set("search", search);

    apiFetch<PaginatedResponse<DocumentListItem>>(
      `/api/documents?${qs.toString()}`
    )
      .then((res) => {
        if (cancelled) return;
        setState({ key: requestKey, data: res, error: null });
        if (res.next && res.results.length > 0) {
          setPageSize(res.results.length);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setState({
          key: requestKey,
          data: null,
          error: err instanceof ApiError ? err.detail : "Unable to load POs.",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [search, page]);

  const totalPages = (() => {
    if (!data) return 1;
    if (!data.next) return page;
    const inferredSize = pageSize ?? data.results.length;
    if (inferredSize > 0) {
      return Math.max(page + 1, Math.ceil(data.count / inferredSize));
    }
    return page + 1;
  })();

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-gray-200 bg-white p-4 sm:p-5">
        <label
          htmlFor="bill-po-search"
          className="block text-sm font-medium text-navy"
        >
          Find PO
        </label>
        <input
          id="bill-po-search"
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="PO number, customer PO number or party..."
          className="mt-1.5 w-full sm:max-w-md rounded border border-gray-300 px-3 py-2 text-sm text-navy placeholder:text-steel"
        />
      </div>

      {loading && (
        <div className="rounded-lg border border-gray-200 bg-white p-8 text-center text-sm text-steel">
          Loading POs...
        </div>
      )}

      {!loading && error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-800">
          {error}
        </div>
      )}

      {!loading && !error && data && data.results.length === 0 && (
        <div className="rounded-lg border border-gray-200 bg-white p-8 text-center text-sm text-steel">
          {search
            ? "No PO with items still to bill matches this search."
            : "No PO has delivered items still to bill."}
        </div>
      )}

      {!loading && !error && data && data.results.length > 0 && (
        <div className="rounded-lg border border-gray-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-mist border-b border-gray-200 text-xs uppercase tracking-wide text-steel">
                <tr>
                  <th className="px-4 py-3 font-semibold">PO</th>
                  <th className="px-4 py-3 font-semibold">Customer PO</th>
                  <th className="px-4 py-3 font-semibold">Party</th>
                  <th className="px-4 py-3 font-semibold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.results.map((po) => (
                  <tr key={po.id} className="hover:bg-mist/50 transition-colors">
                    <td className="px-4 py-3 font-medium whitespace-nowrap">
                      <Link
                        href={`/manager/documents/create-bill?po=${po.id}`}
                        className="text-brand hover:text-brand-dark hover:underline"
                      >
                        {formatDocNumber(po.number, po.revision)}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-steel whitespace-nowrap">
                      {po.customer_po_number || "—"}
                    </td>
                    <td className="px-4 py-3 text-navy">{po.party_name}</td>
                    <td className="px-4 py-3 text-steel whitespace-nowrap">
                      {formatDate(po.date)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <PaginationControls
            currentPage={page}
            totalPages={totalPages}
            count={data.count}
            hasPrevious={Boolean(data.previous)}
            hasNext={Boolean(data.next)}
            onPrevious={() => setPage((p) => Math.max(1, p - 1))}
            onNext={() => setPage((p) => p + 1)}
          />
        </div>
      )}
    </div>
  );
}
