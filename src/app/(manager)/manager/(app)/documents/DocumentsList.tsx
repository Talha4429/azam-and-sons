"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { apiFetch, ApiError } from "@/lib/api";
import {
  formatDate,
  formatDocNumber,
  formatDocType,
  formatMoney,
  getStatusBadge,
} from "@/lib/manager/format";
import type {
  DocumentListItem,
  DocumentStatus,
  DocumentType,
  PaginatedResponse,
} from "@/lib/manager/types";

const TYPE_OPTIONS: Array<{ value: "" | DocumentType; label: string }> = [
  { value: "", label: "All" },
  { value: "quotation", label: "Quotations" },
  { value: "po", label: "POs" },
  { value: "dc", label: "DCs" },
  { value: "bill", label: "Bills" },
];

const STATUS_OPTIONS: Array<{ value: "" | DocumentStatus; label: string }> = [
  { value: "", label: "All" },
  { value: "draft", label: "Draft" },
  { value: "finalized", label: "Finalized" },
  { value: "void", label: "Void" },
  { value: "superseded", label: "Superseded" },
];

const CREATE_ROLES = new Set(["admin", "manager", "accountant", "data_entry"]);
const BILL_CREATE_ROLES = new Set(["admin", "manager", "accountant"]);

export default function DocumentsList({ userRole }: { userRole: string }) {
  const role = userRole.toLowerCase();
  const canCreate = CREATE_ROLES.has(role);
  const canCreateBill = BILL_CREATE_ROLES.has(role);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentType = searchParams.get("type") ?? "";
  const currentStatus = searchParams.get("status") ?? "";
  const currentSearch = searchParams.get("search") ?? "";
  const rawPage = Number(searchParams.get("page") ?? "1");
  const currentPage = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

  const [searchInput, setSearchInput] = useState(currentSearch);
  const [prevSearch, setPrevSearch] = useState(currentSearch);
  if (prevSearch !== currentSearch) {
    setPrevSearch(currentSearch);
    setSearchInput(currentSearch);
  }

  const queryKey = `${currentType}|${currentStatus}|${currentSearch}|${currentPage}`;
  const [fetchState, setFetchState] = useState<{
    key: string;
    data: PaginatedResponse<DocumentListItem> | null;
    error: string | null;
  }>({
    key: "",
    data: null,
    error: null,
  });
  const [pageSize, setPageSize] = useState<number | null>(null);

  const loading = fetchState.key !== queryKey;
  const data = fetchState.key === queryKey ? fetchState.data : null;
  const error = fetchState.key === queryKey ? fetchState.error : null;

  function updateQuery(updates: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === "") {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    }
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === currentSearch) {
      return;
    }
    const timer = setTimeout(() => {
      const next = new URLSearchParams(searchParams.toString());
      if (trimmed) {
        next.set("search", trimmed);
      } else {
        next.delete("search");
      }
      next.delete("page");
      const qs = next.toString();
      router.push(qs ? `${pathname}?${qs}` : pathname);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput, currentSearch, pathname, router, searchParams]);

  useEffect(() => {
    let cancelled = false;

    const query = new URLSearchParams();
    if (currentType) query.set("type", currentType);
    if (currentStatus) query.set("status", currentStatus);
    if (currentSearch) query.set("search", currentSearch);
    if (currentPage > 1) query.set("page", String(currentPage));

    const qs = query.toString();
    const url = qs ? `/api/documents?${qs}` : "/api/documents";

    apiFetch<PaginatedResponse<DocumentListItem>>(url)
      .then((res) => {
        if (cancelled) return;
        setFetchState({ key: queryKey, data: res, error: null });
        if (res.next && res.results.length > 0) {
          setPageSize(res.results.length);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError) {
          if (err.status === 401 || err.status === 403) {
            router.push("/manager/login");
            router.refresh();
            return;
          }
          setFetchState({ key: queryKey, data: null, error: err.detail });
        } else {
          setFetchState({
            key: queryKey,
            data: null,
            error: "Unable to load documents.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    queryKey,
    currentType,
    currentStatus,
    currentSearch,
    currentPage,
    router,
  ]);

  const totalPages = (() => {
    if (!data) return 1;
    if (!data.next) {
      return currentPage;
    }
    const inferredSize = pageSize ?? data.results.length;
    if (inferredSize > 0) {
      return Math.max(currentPage + 1, Math.ceil(data.count / inferredSize));
    }
    return currentPage + 1;
  })();

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-gray-200 bg-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h1 className="font-heading text-2xl font-bold text-navy">
            Documents
          </h1>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="w-full sm:w-72">
              <label htmlFor="document-search" className="sr-only">
                Search documents
              </label>
              <input
                id="document-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search number or party..."
                className="w-full rounded border border-gray-300 px-3 py-1.5 text-sm text-navy placeholder:text-steel"
              />
            </div>
            {currentType === "bill" && canCreateBill && (
              <Link
                href="/manager/documents/create-bill"
                className="rounded border border-brand bg-white px-4 py-1.5 text-sm font-medium text-brand hover:bg-mist transition-colors text-center whitespace-nowrap"
              >
                New bill from DCs
              </Link>
            )}
            {canCreate && (
              <Link
                href="/manager/documents/new"
                className="rounded bg-brand px-4 py-1.5 text-sm font-medium text-white hover:bg-brand-dark transition-colors text-center whitespace-nowrap"
              >
                New quotation
              </Link>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-steel mr-1">
              Type:
            </span>
            {TYPE_OPTIONS.map((option) => {
              const active = currentType === option.value;
              return (
                <button
                  key={option.value || "all-types"}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    updateQuery({
                      type: option.value || null,
                      page: null,
                    })
                  }
                  className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
                    active
                      ? "bg-brand text-white border-brand"
                      : "bg-white text-navy border-gray-300 hover:bg-mist"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-steel mr-1">
              Status:
            </span>
            {STATUS_OPTIONS.map((option) => {
              const active = currentStatus === option.value;
              return (
                <button
                  key={option.value || "all-statuses"}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    updateQuery({
                      status: option.value || null,
                      page: null,
                    })
                  }
                  className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
                    active
                      ? "bg-navy text-white border-navy"
                      : "bg-white text-navy border-gray-300 hover:bg-mist"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {loading && (
        <div className="rounded-lg border border-gray-200 bg-white p-8 text-center text-sm text-steel">
          Loading documents...
        </div>
      )}

      {!loading && error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-800">
          {error}
        </div>
      )}

      {!loading && !error && data && data.results.length === 0 && (
        <div className="rounded-lg border border-gray-200 bg-white p-8 text-center text-sm text-steel">
          No documents match the current filters.
        </div>
      )}

      {!loading && !error && data && data.results.length > 0 && (
        <div className="rounded-lg border border-gray-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-mist border-b border-gray-200 text-xs uppercase tracking-wide text-steel">
                <tr>
                  <th className="px-4 py-3 font-semibold">Number</th>
                  <th className="px-4 py-3 font-semibold">Type</th>
                  <th className="px-4 py-3 font-semibold">Party</th>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.results.map((doc) => {
                  const badge = getStatusBadge(doc.status);
                  return (
                    <tr
                      key={doc.id}
                      className="hover:bg-mist/50 transition-colors"
                    >
                      <td className="px-4 py-3 font-medium text-navy whitespace-nowrap">
                        <Link
                          href={`/manager/documents/${doc.id}`}
                          className="text-brand hover:text-brand-dark hover:underline"
                        >
                          {formatDocNumber(doc.number, doc.revision)}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-navy whitespace-nowrap">
                        {formatDocType(doc.document_type)}
                      </td>
                      <td className="px-4 py-3 text-navy">{doc.party_name}</td>
                      <td className="px-4 py-3 text-steel whitespace-nowrap">
                        {formatDate(doc.date)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-navy font-medium whitespace-nowrap">
                        {doc.document_type === "dc"
                          ? "—"
                          : formatMoney(doc.total)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="border-t border-gray-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm text-steel">
            <span>
              Page {currentPage} of {totalPages} ({data.count} total)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!data.previous || currentPage <= 1}
                onClick={() =>
                  updateQuery({
                    page: currentPage > 2 ? String(currentPage - 1) : null,
                  })
                }
                className="rounded border border-gray-300 bg-white px-3 py-1 text-sm font-medium text-navy hover:bg-mist disabled:opacity-50 disabled:pointer-events-none"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={!data.next}
                onClick={() =>
                  updateQuery({
                    page: String(currentPage + 1),
                  })
                }
                className="rounded border border-gray-300 bg-white px-3 py-1 text-sm font-medium text-navy hover:bg-mist disabled:opacity-50 disabled:pointer-events-none"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
