"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import type { PaginatedResponse, Party } from "@/lib/manager/types";

export default function PartyPicker({
  inputId,
  label = "Customer",
  selectedParty,
  onSelectParty,
  onClearParty,
  initialQuery = "",
  readOnly = false,
  error,
}: {
  inputId: string;
  label?: string;
  selectedParty: Party | null;
  onSelectParty: (party: Party) => void;
  onClearParty?: () => void;
  initialQuery?: string;
  readOnly?: boolean;
  error?: string | null;
}) {
  const [query, setQuery] = useState(
    selectedParty?.name ?? initialQuery
  );
  const [prevSelectedId, setPrevSelectedId] = useState<number | null>(
    selectedParty?.id ?? null
  );
  if ((selectedParty?.id ?? null) !== prevSelectedId) {
    setPrevSelectedId(selectedParty?.id ?? null);
    if (selectedParty) {
      setQuery(selectedParty.name);
    }
  }

  const [results, setResults] = useState<Party[]>([]);
  const [searching, setSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  useEffect(() => {
    if (readOnly || !dropdownOpen) {
      return;
    }
    let cancelled = false;
    const trimmed = query.trim();
    const timer = setTimeout(() => {
      setSearching(true);
      const qs = new URLSearchParams({ is_customer: "true", is_active: "true" });
      if (trimmed) {
        qs.set("search", trimmed);
      }
      apiFetch<PaginatedResponse<Party>>(`/api/parties?${qs.toString()}`)
        .then((res) => {
          if (cancelled) return;
          setResults(res.results);
          setSearching(false);
        })
        .catch(() => {
          if (cancelled) return;
          setResults([]);
          setSearching(false);
        });
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, dropdownOpen, readOnly]);

  return (
    <div className="relative">
      <label
        htmlFor={inputId}
        className="block text-sm font-medium text-navy"
      >
        {label}
        {!readOnly && " *"}
      </label>
      {readOnly ? (
        <input
          id={inputId}
          type="text"
          readOnly
          value={query}
          className="mt-1.5 w-full rounded border border-gray-300 bg-mist px-3 py-2 text-sm text-navy"
        />
      ) : (
        <>
          <input
            id={inputId}
            type="text"
            role="combobox"
            aria-expanded={dropdownOpen}
            aria-controls={`${inputId}-list`}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${inputId}-err` : undefined}
            autoComplete="off"
            placeholder="Search customers..."
            value={query}
            onFocus={() => setDropdownOpen(true)}
            onChange={(e) => {
              const value = e.target.value;
              setQuery(value);
              if (selectedParty && value !== selectedParty.name) {
                onClearParty?.();
              }
              setDropdownOpen(true);
            }}
            className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
          />
          {dropdownOpen && (
            <div
              id={`${inputId}-list`}
              role="listbox"
              className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded border border-gray-200 bg-white shadow-lg"
            >
              {searching ? (
                <div className="px-3 py-2 text-sm text-steel">Searching...</div>
              ) : results.length === 0 ? (
                <div className="px-3 py-2 text-sm text-steel">
                  No customers found
                </div>
              ) : (
                results.map((party) => (
                  <button
                    key={party.id}
                    type="button"
                    role="option"
                    aria-selected={selectedParty?.id === party.id}
                    onClick={() => {
                      setQuery(party.name);
                      setDropdownOpen(false);
                      onSelectParty(party);
                    }}
                    className="w-full text-left px-3 py-2 text-sm text-navy hover:bg-mist"
                  >
                    {party.name}
                  </button>
                ))
              )}
            </div>
          )}
        </>
      )}
      {error && (
        <p id={`${inputId}-err`} className="mt-1 text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
