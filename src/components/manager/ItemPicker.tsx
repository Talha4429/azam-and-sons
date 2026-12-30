"use client";

import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";
import type {
  Item,
  LineItemRef,
  PaginatedResponse,
  Unit,
} from "@/lib/manager/types";
import ItemThumbnail from "./ItemThumbnail";

const LIST_MAX_HEIGHT = 256;
const LIST_MIN_WIDTH = 288;

type ListPosition = {
  left: number;
  width: number;
  top?: number;
  bottom?: number;
};

function measure(input: HTMLInputElement): ListPosition {
  const rect = input.getBoundingClientRect();
  const width = Math.max(rect.width, LIST_MIN_WIDTH);
  const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
  const spaceBelow = window.innerHeight - rect.bottom;
  if (spaceBelow < LIST_MAX_HEIGHT + 8 && rect.top > spaceBelow) {
    return { left, width, bottom: window.innerHeight - rect.top + 4 };
  }
  return { left, width, top: rect.bottom + 4 };
}

export default function ItemPicker({
  inputId,
  label,
  selectedItem,
  units,
  onSelect,
  onClear,
  error,
}: {
  inputId: string;
  label: string;
  selectedItem: LineItemRef | null;
  units: Unit[];
  onSelect: (item: Item) => void;
  onClear: () => void;
  error?: string | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(selectedItem?.name ?? "");
  const [prevSelectedId, setPrevSelectedId] = useState<number | null>(
    selectedItem?.id ?? null
  );
  if ((selectedItem?.id ?? null) !== prevSelectedId) {
    setPrevSelectedId(selectedItem?.id ?? null);
    setQuery(selectedItem?.name ?? "");
  }

  const [position, setPosition] = useState<ListPosition | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [resultState, setResultState] = useState<{
    term: string;
    items: Item[];
  } | null>(null);

  const open = position !== null;
  const term =
    selectedItem && query === selectedItem.name ? "" : query.trim();
  const searching = resultState?.term !== term;
  const results =
    resultState && resultState.term === term ? resultState.items : [];
  const highlighted = activeIndex < results.length ? activeIndex : -1;
  const listId = `${inputId}-list`;
  const optionId = (index: number) => `${inputId}-opt-${index}`;

  const unitLabels = new Map(units.map((u) => [u.id, u.short_name || u.name]));

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      const qs = new URLSearchParams({ is_active: "true" });
      if (term) qs.set("search", term);
      apiFetch<PaginatedResponse<Item>>(`/api/items?${qs.toString()}`)
        .then((res) => {
          if (!cancelled) setResultState({ term, items: res.results });
        })
        .catch(() => {
          if (!cancelled) setResultState({ term, items: [] });
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, term]);

  useEffect(() => {
    if (!open) return;
    function reposition() {
      if (inputRef.current) setPosition(measure(inputRef.current));
    }
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, true);
    return () => {
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition, true);
    };
  }, [open]);

  useEffect(() => {
    if (open && highlighted >= 0) {
      document
        .getElementById(optionId(highlighted))
        ?.scrollIntoView({ block: "nearest" });
    }
  });

  function openList() {
    if (inputRef.current) setPosition(measure(inputRef.current));
  }

  function closeList() {
    setPosition(null);
  }

  function pick(item: Item) {
    setQuery(item.name);
    closeList();
    onSelect(item);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        if (!open) {
          setActiveIndex(0);
          openList();
        } else if (results.length > 0) {
          setActiveIndex(Math.min(highlighted + 1, results.length - 1));
        }
        break;
      case "ArrowUp":
        event.preventDefault();
        if (!open) {
          setActiveIndex(0);
          openList();
        } else if (results.length > 0) {
          setActiveIndex(Math.max(highlighted - 1, 0));
        }
        break;
      case "Enter":
        event.preventDefault();
        if (open && highlighted >= 0) {
          pick(results[highlighted]);
        }
        break;
      case "Escape":
        if (open) {
          event.preventDefault();
          closeList();
        }
        break;
    }
  }

  return (
    <div>
      <label htmlFor={inputId} className="sr-only">
        {label}
      </label>
      <div className="flex items-center gap-1.5">
        {selectedItem && (
          <ItemThumbnail url={selectedItem.thumbnail_url} size="xs" />
        )}
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={
            open && highlighted >= 0 ? optionId(highlighted) : undefined
          }
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${inputId}-err` : undefined}
          autoComplete="off"
          placeholder="Search items..."
          value={query}
          onFocus={() => {
            setActiveIndex(0);
            openList();
          }}
          onBlur={() => {
            closeList();
            setQuery(selectedItem?.name ?? "");
          }}
          onChange={(e) => {
            const value = e.target.value;
            setQuery(value);
            setActiveIndex(0);
            if (!open) openList();
            if (selectedItem && value.trim() === "") {
              onClear();
            }
          }}
          onKeyDown={handleKeyDown}
          className="w-full min-w-0 rounded border border-gray-300 px-2.5 py-1.5 text-sm text-navy placeholder:text-steel"
        />
      </div>
      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          style={{ ...position, maxHeight: LIST_MAX_HEIGHT }}
          className="fixed z-30 overflow-auto rounded border border-gray-200 bg-white py-1 shadow-lg"
        >
          {searching ? (
            <li className="px-3 py-2 text-sm text-steel">Searching...</li>
          ) : results.length === 0 ? (
            <li className="px-3 py-2 text-sm text-steel">No items found</li>
          ) : (
            results.map((item, index) => (
              <li
                key={item.id}
                id={optionId(index)}
                role="option"
                aria-selected={index === highlighted}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => pick(item)}
                className={`flex cursor-pointer items-center gap-2.5 px-3 py-1.5 text-sm text-navy ${
                  index === highlighted ? "bg-mist" : ""
                }`}
              >
                <ItemThumbnail url={item.thumbnail_url} size="sm" />
                <span className="flex-1">{item.name}</span>
                {item.default_unit && unitLabels.has(item.default_unit) && (
                  <span className="text-xs text-steel">
                    {unitLabels.get(item.default_unit)}
                  </span>
                )}
              </li>
            ))
          )}
        </ul>
      )}
      {error && (
        <p id={`${inputId}-err`} className="mt-1 text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
