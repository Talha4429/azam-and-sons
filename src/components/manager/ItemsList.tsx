"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { apiFetch, ApiError } from "@/lib/api";
import type {
  Item,
  ItemCategory,
  PaginatedResponse,
  Unit,
} from "@/lib/manager/types";
import PaginationControls from "@/components/manager/PaginationControls";
import ItemThumbnail from "@/components/manager/ItemThumbnail";

const ACTIVE_OPTIONS = [
  { value: "", label: "All" },
  { value: "true", label: "Active" },
  { value: "false", label: "Inactive" },
];

export default function ItemsList({
  canWrite,
  categories,
  units,
}: {
  canWrite: boolean;
  categories: ItemCategory[];
  units: Unit[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentSearch = searchParams.get("search") ?? "";
  const currentCategory = searchParams.get("category") ?? "";
  const currentActive = searchParams.get("is_active") ?? "";
  const rawPage = Number(searchParams.get("page") ?? "1");
  const currentPage = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

  const [searchInput, setSearchInput] = useState(currentSearch);
  const [prevSearch, setPrevSearch] = useState(currentSearch);
  if (prevSearch !== currentSearch) {
    setPrevSearch(currentSearch);
    setSearchInput(currentSearch);
  }

  const queryKey = `${currentSearch}|${currentCategory}|${currentActive}|${currentPage}`;
  const [fetchState, setFetchState] = useState<{
    key: string;
    data: PaginatedResponse<Item> | null;
    error: string | null;
  }>({ key: "", data: null, error: null });
  const [pageSize, setPageSize] = useState<number | null>(null);

  const loading = fetchState.key !== queryKey;
  const data = fetchState.key === queryKey ? fetchState.data : null;
  const error = fetchState.key === queryKey ? fetchState.error : null;

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));
  const unitMap = new Map(
    units.map((u) => [u.id, u.short_name || u.name])
  );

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
    if (currentSearch) query.set("search", currentSearch);
    if (currentCategory) query.set("category", currentCategory);
    if (currentActive) query.set("is_active", currentActive);
    if (currentPage > 1) query.set("page", String(currentPage));

    const qs = query.toString();
    const url = qs ? `/api/items?${qs}` : "/api/items";

    apiFetch<PaginatedResponse<Item>>(url)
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
            error: "Unable to load items.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    queryKey,
    currentSearch,
    currentCategory,
    currentActive,
    currentPage,
    router,
  ]);

  const totalPages = (() => {
    if (!data) return 1;
    if (!data.next) return currentPage;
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
          <h1 className="font-heading text-2xl font-bold text-navy">Items</h1>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="w-full sm:w-72">
              <label htmlFor="item-search" className="sr-only">
                Search items
              </label>
              <input
                id="item-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search item name..."
                className="w-full rounded border border-gray-300 px-3 py-1.5 text-sm text-navy placeholder:text-steel"
              />
            </div>
            {canWrite && (
              <Link
                href="/manager/masters/items/new"
                className="rounded bg-brand px-4 py-1.5 text-sm font-medium text-white hover:bg-brand-dark transition-colors text-center whitespace-nowrap"
              >
                New item
              </Link>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label
              htmlFor="item-category-filter"
              className="text-xs font-semibold uppercase tracking-wide text-steel"
            >
              Category:
            </label>
            <select
              id="item-category-filter"
              value={currentCategory}
              onChange={(e) =>
                updateQuery({
                  category: e.target.value || null,
                  page: null,
                })
              }
              className="rounded border border-gray-300 bg-white px-2.5 py-1 text-xs text-navy"
            >
              <option value="">All</option>
              {categories.map((cat) => (
                <option key={cat.id} value={String(cat.id)}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-steel mr-1">
              Status:
            </span>
            {ACTIVE_OPTIONS.map((option) => {
              const active = currentActive === option.value;
              return (
                <button
                  key={option.value || "all-active"}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    updateQuery({
                      is_active: option.value || null,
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
          Loading items...
        </div>
      )}

      {!loading && error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-800">
          {error}
        </div>
      )}

      {!loading && !error && data && data.results.length === 0 && (
        <div className="rounded-lg border border-gray-200 bg-white p-8 text-center text-sm text-steel">
          No items match the current filters.
        </div>
      )}

      {!loading && !error && data && data.results.length > 0 && (
        <div className="rounded-lg border border-gray-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-mist border-b border-gray-200 text-xs uppercase tracking-wide text-steel">
                <tr>
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Default Unit</th>
                  <th className="px-4 py-3 font-semibold">Active</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.results.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-mist/50 transition-colors"
                  >
                    <td className="px-4 py-3 font-medium text-navy">
                      <div className="flex items-center gap-3">
                        <ItemThumbnail url={item.thumbnail_url} />
                        <Link
                          href={`/manager/masters/items/${item.id}/edit`}
                          className="text-brand hover:text-brand-dark hover:underline"
                        >
                          {item.name}
                        </Link>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-steel">
                      {item.category
                        ? categoryMap.get(item.category) ?? "—"
                        : "—"}
                    </td>
                    <td className="px-4 py-3 text-steel">
                      {item.default_unit
                        ? unitMap.get(item.default_unit) ?? "—"
                        : "—"}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          item.is_active
                            ? "bg-green-50 text-green-800 border-green-300"
                            : "bg-gray-100 text-gray-700 border-gray-300"
                        }`}
                      >
                        {item.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <PaginationControls
            currentPage={currentPage}
            totalPages={totalPages}
            count={data.count}
            hasPrevious={Boolean(data.previous)}
            hasNext={Boolean(data.next)}
            onPrevious={() =>
              updateQuery({
                page: currentPage > 2 ? String(currentPage - 1) : null,
              })
            }
            onNext={() =>
              updateQuery({
                page: String(currentPage + 1),
              })
            }
          />
        </div>
      )}
    </div>
  );
}
