"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { apiFetch, ApiError } from "@/lib/api";
import { formatDateTime, formatRole } from "@/lib/manager/format";
import {
  STAFF_ROLES,
  type PaginatedResponse,
  type StaffUser,
} from "@/lib/manager/types";
import PaginationControls from "@/components/manager/PaginationControls";

const ACTIVE_OPTIONS = [
  { value: "", label: "All" },
  { value: "true", label: "Active" },
  { value: "false", label: "Inactive" },
];

const ROLE_OPTIONS = [
  { value: "", label: "All" },
  ...STAFF_ROLES.map((value) => ({ value, label: formatRole(value) })),
];

export default function StaffList() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentSearch = searchParams.get("search") ?? "";
  const currentRole = searchParams.get("role") ?? "";
  const currentActive = searchParams.get("is_active") ?? "";
  const rawPage = Number(searchParams.get("page") ?? "1");
  const currentPage = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

  const [searchInput, setSearchInput] = useState(currentSearch);
  const [prevSearch, setPrevSearch] = useState(currentSearch);
  if (prevSearch !== currentSearch) {
    setPrevSearch(currentSearch);
    setSearchInput(currentSearch);
  }

  const queryKey = `${currentSearch}|${currentRole}|${currentActive}|${currentPage}`;
  const [fetchState, setFetchState] = useState<{
    key: string;
    data: PaginatedResponse<StaffUser> | null;
    error: string | null;
  }>({ key: "", data: null, error: null });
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
    if (currentSearch) query.set("search", currentSearch);
    if (currentRole) query.set("role", currentRole);
    if (currentActive) query.set("is_active", currentActive);
    if (currentPage > 1) query.set("page", String(currentPage));

    const qs = query.toString();
    const url = qs ? `/api/users?${qs}` : "/api/users";

    apiFetch<PaginatedResponse<StaffUser>>(url)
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
            error: "Unable to load staff.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [queryKey, currentSearch, currentRole, currentActive, currentPage, router]);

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
          <h1 className="font-heading text-2xl font-bold text-navy">Staff</h1>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="w-full sm:w-72">
              <label htmlFor="staff-search" className="sr-only">
                Search staff
              </label>
              <input
                id="staff-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search username or name..."
                className="w-full rounded border border-gray-300 px-3 py-1.5 text-sm text-navy placeholder:text-steel"
              />
            </div>
            <Link
              href="/manager/staff/new"
              className="rounded bg-brand px-4 py-1.5 text-sm font-medium text-white hover:bg-brand-dark transition-colors text-center whitespace-nowrap"
            >
              New staff member
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-steel mr-1">
            Role:
          </span>
          {ROLE_OPTIONS.map((option) => {
            const active = currentRole === option.value;
            return (
              <button
                key={option.value || "all-roles"}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  updateQuery({ role: option.value || null, page: null })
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

          <span className="text-xs font-semibold uppercase tracking-wide text-steel ml-2 mr-1">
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
                  updateQuery({ is_active: option.value || null, page: null })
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

      {loading && (
        <div className="rounded-lg border border-gray-200 bg-white p-8 text-center text-sm text-steel">
          Loading staff...
        </div>
      )}

      {!loading && error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-800">
          {error}
        </div>
      )}

      {!loading && !error && data && data.results.length === 0 && (
        <div className="rounded-lg border border-gray-200 bg-white p-8 text-center text-sm text-steel">
          No staff members match the current filters.
        </div>
      )}

      {!loading && !error && data && data.results.length > 0 && (
        <div className="rounded-lg border border-gray-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-mist border-b border-gray-200 text-xs uppercase tracking-wide text-steel">
                <tr>
                  <th className="px-4 py-3 font-semibold">Username</th>
                  <th className="px-4 py-3 font-semibold">Full name</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Active</th>
                  <th className="px-4 py-3 font-semibold">Last login</th>
                  <th className="px-4 py-3 font-semibold">Password</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.results.map((user) => (
                  <tr
                    key={user.id}
                    className="hover:bg-mist/50 transition-colors"
                  >
                    <td className="px-4 py-3 font-medium text-navy">
                      <Link
                        href={`/manager/staff/${user.id}`}
                        className="text-brand hover:text-brand-dark hover:underline"
                      >
                        {user.username}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-steel">
                      {user.full_name || "—"}
                    </td>
                    <td className="px-4 py-3 text-steel whitespace-nowrap">
                      {formatRole(user.role)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          user.is_active
                            ? "bg-green-50 text-green-800 border-green-300"
                            : "bg-gray-100 text-gray-700 border-gray-300"
                        }`}
                      >
                        {user.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-steel whitespace-nowrap">
                      {formatDateTime(user.last_login)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {user.must_change_password ? (
                        <span className="inline-block rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                          Must change
                        </span>
                      ) : (
                        <span className="text-steel">—</span>
                      )}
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
