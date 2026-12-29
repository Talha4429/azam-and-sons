"use client";

import { useEffect, useId, useRef, useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import { firstErrorText } from "@/lib/manager/format";
import { useUnsavedChanges } from "@/lib/manager/useUnsavedChanges";

export interface SimpleListItem {
  id: number;
  name: string;
  short_name?: string;
  is_active?: boolean;
}

export default function SimpleListManager({
  title,
  endpoint,
  canWrite,
  initialItems,
  hasShortName = false,
  hasActiveToggle = false,
}: {
  title: string;
  endpoint: string;
  canWrite: boolean;
  initialItems: SimpleListItem[];
  hasShortName?: boolean;
  hasActiveToggle?: boolean;
}) {
  const sectionId = useId();
  const [items, setItems] = useState<SimpleListItem[]>(initialItems);
  const [newName, setNewName] = useState("");
  const [newShortName, setNewShortName] = useState("");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editShortName, setEditShortName] = useState("");
  const [savingRowId, setSavingRowId] = useState<number | null>(null);
  const [rowError, setRowError] = useState<Record<number, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);

  const editingItem = items.find((item) => item.id === editingId);
  const isDirty =
    newName.trim() !== "" ||
    newShortName.trim() !== "" ||
    (editingItem !== undefined &&
      (editName !== editingItem.name ||
        editShortName !== (editingItem.short_name ?? "")));

  useUnsavedChanges(canWrite && isDirty);

  const [pendingFocusId, setPendingFocusId] = useState<number | null>(null);
  const rowRefs = useRef<Record<number, HTMLLIElement | null>>({});

  useEffect(() => {
    if (pendingFocusId === null) return;
    const el = rowRefs.current[pendingFocusId];
    if (el) {
      el.focus();
      setPendingFocusId(null);
    }
  }, [items, pendingFocusId]);

  async function handleAdd(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canWrite) return;

    const trimmed = newName.trim();
    if (!trimmed) {
      setAddError("Name is required.");
      return;
    }

    setAddError(null);
    setGeneralError(null);
    setAdding(true);

    const payload: Record<string, unknown> = { name: trimmed };
    if (hasShortName) {
      payload.short_name = newShortName.trim();
    }
    if (hasActiveToggle) {
      payload.is_active = true;
    }

    try {
      const created = await apiFetch<SimpleListItem>(endpoint, {
        method: "POST",
        body: payload,
      });
      setItems((prev) =>
        [...prev, created].sort((a, b) => a.name.localeCompare(b.name))
      );
      setNewName("");
      setNewShortName("");
      setPendingFocusId(created.id);
    } catch (err) {
      if (err instanceof ApiError) {
        const nameErr = err.errors ? firstErrorText(err.errors.name) : null;
        setAddError(nameErr || err.detail);
      } else {
        setAddError("Unable to add item.");
      }
    } finally {
      setAdding(false);
    }
  }

  function startEdit(item: SimpleListItem) {
    setEditingId(item.id);
    setEditName(item.name);
    setEditShortName(item.short_name ?? "");
    setRowError((prev) => {
      const next = { ...prev };
      delete next[item.id];
      return next;
    });
  }

  function cancelEdit(itemId: number) {
    setEditingId(null);
    setEditName("");
    setEditShortName("");
    setRowError((prev) => {
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
  }

  async function saveEdit(item: SimpleListItem) {
    if (!canWrite) return;
    const trimmed = editName.trim();
    if (!trimmed) {
      setRowError((prev) => ({ ...prev, [item.id]: "Name is required." }));
      return;
    }

    setSavingRowId(item.id);
    setRowError((prev) => {
      const next = { ...prev };
      delete next[item.id];
      return next;
    });
    setGeneralError(null);

    const payload: Record<string, unknown> = { name: trimmed };
    if (hasShortName) {
      payload.short_name = editShortName.trim();
    }

    try {
      const updated = await apiFetch<SimpleListItem>(
        `${endpoint}/${item.id}`,
        {
          method: "PATCH",
          body: payload,
        }
      );
      setItems((prev) =>
        prev
          .map((row) => (row.id === item.id ? updated : row))
          .sort((a, b) => a.name.localeCompare(b.name))
      );
      setEditingId(null);
    } catch (err) {
      if (err instanceof ApiError) {
        const nameErr = err.errors ? firstErrorText(err.errors.name) : null;
        setRowError((prev) => ({
          ...prev,
          [item.id]: nameErr || err.detail,
        }));
      } else {
        setRowError((prev) => ({
          ...prev,
          [item.id]: "Unable to save changes.",
        }));
      }
    } finally {
      setSavingRowId(null);
    }
  }

  async function toggleActive(item: SimpleListItem) {
    if (!canWrite || !hasActiveToggle) return;
    setSavingRowId(item.id);
    setGeneralError(null);

    try {
      const updated = await apiFetch<SimpleListItem>(
        `${endpoint}/${item.id}`,
        {
          method: "PATCH",
          body: { is_active: !item.is_active },
        }
      );
      setItems((prev) =>
        prev.map((row) => (row.id === item.id ? updated : row))
      );
    } catch (err) {
      if (err instanceof ApiError) {
        setGeneralError(err.detail);
      } else {
        setGeneralError("Unable to update status.");
      }
    } finally {
      setSavingRowId(null);
    }
  }

  return (
    <section className="rounded-lg border border-gray-200 bg-white p-6 space-y-4">
      <h2 className="font-heading text-lg font-semibold text-navy">{title}</h2>

      <div aria-live="polite">
        {generalError && (
          <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            {generalError}
          </div>
        )}
      </div>

      {canWrite && (
        <form onSubmit={handleAdd} className="space-y-2">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-48">
              <label
                htmlFor={`${sectionId}-add-name`}
                className="block text-xs font-medium text-navy"
              >
                New {title.toLowerCase()} name
              </label>
              <input
                id={`${sectionId}-add-name`}
                type="text"
                disabled={adding}
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  if (addError) setAddError(null);
                }}
                aria-invalid={Boolean(addError)}
                aria-describedby={addError ? `${sectionId}-add-err` : undefined}
                placeholder="Enter name..."
                className="mt-1 w-full rounded border border-gray-300 px-3 py-1.5 text-sm text-navy"
              />
            </div>

            {hasShortName && (
              <div className="w-36">
                <label
                  htmlFor={`${sectionId}-add-short`}
                  className="block text-xs font-medium text-navy"
                >
                  Short name
                </label>
                <input
                  id={`${sectionId}-add-short`}
                  type="text"
                  disabled={adding}
                  value={newShortName}
                  onChange={(e) => setNewShortName(e.target.value)}
                  placeholder="e.g. Kg"
                  className="mt-1 w-full rounded border border-gray-300 px-3 py-1.5 text-sm text-navy"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={adding}
              className="rounded bg-brand px-4 py-1.5 text-sm font-medium text-white hover:bg-brand-dark transition-colors disabled:opacity-60"
            >
              {adding ? "Adding..." : "Add"}
            </button>
          </div>
          {addError && (
            <p id={`${sectionId}-add-err`} className="text-xs text-red-700">
              {addError}
            </p>
          )}
        </form>
      )}

      {items.length === 0 ? (
        <p className="text-sm text-steel">No entries yet.</p>
      ) : (
        <ul className="divide-y divide-gray-200 border-t border-gray-200">
          {items.map((item) => {
            const isEditing = canWrite && editingId === item.id;
            const isBusy = savingRowId === item.id;
            const errText = rowError[item.id];

            return (
              <li
                key={item.id}
                ref={(el) => {
                  rowRefs.current[item.id] = el;
                }}
                tabIndex={-1}
                className="py-3 flex flex-col gap-2 focus:outline-none"
              >
                {isEditing ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex-1 min-w-44">
                      <label
                        htmlFor={`${sectionId}-edit-${item.id}`}
                        className="sr-only"
                      >
                        Rename {item.name}
                      </label>
                      <input
                        id={`${sectionId}-edit-${item.id}`}
                        type="text"
                        autoFocus
                        disabled={isBusy}
                        value={editName}
                        onChange={(e) => {
                          setEditName(e.target.value);
                          if (errText) {
                            setRowError((prev) => {
                              const next = { ...prev };
                              delete next[item.id];
                              return next;
                            });
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            void saveEdit(item);
                          } else if (e.key === "Escape") {
                            e.preventDefault();
                            cancelEdit(item.id);
                          }
                        }}
                        aria-invalid={Boolean(errText)}
                        aria-describedby={
                          errText ? `${sectionId}-err-${item.id}` : undefined
                        }
                        className="w-full rounded border border-gray-300 px-3 py-1.5 text-sm text-navy"
                      />
                    </div>

                    {hasShortName && (
                      <div className="w-32">
                        <label
                          htmlFor={`${sectionId}-edit-short-${item.id}`}
                          className="sr-only"
                        >
                          Short name for {item.name}
                        </label>
                        <input
                          id={`${sectionId}-edit-short-${item.id}`}
                          type="text"
                          disabled={isBusy}
                          value={editShortName}
                          onChange={(e) => setEditShortName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              void saveEdit(item);
                            } else if (e.key === "Escape") {
                              e.preventDefault();
                              cancelEdit(item.id);
                            }
                          }}
                          className="w-full rounded border border-gray-300 px-3 py-1.5 text-sm text-navy"
                        />
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void saveEdit(item)}
                      className="rounded bg-brand px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-dark transition-colors disabled:opacity-60"
                    >
                      {isBusy ? "Saving..." : "Save"}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => cancelEdit(item.id)}
                      className="rounded border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-navy hover:bg-mist transition-colors disabled:opacity-60"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-medium text-navy">{item.name}</span>
                      {hasShortName && item.short_name && (
                        <span className="text-steel">({item.short_name})</span>
                      )}
                      {hasActiveToggle && (
                        <span
                          className={`inline-block rounded-full border px-2 py-0.5 text-xs font-medium ${
                            item.is_active
                              ? "bg-green-50 text-green-800 border-green-300"
                              : "bg-gray-100 text-gray-700 border-gray-300"
                          }`}
                        >
                          {item.is_active ? "Active" : "Inactive"}
                        </span>
                      )}
                    </div>

                    {canWrite && (
                      <div className="flex items-center gap-2">
                        {hasActiveToggle && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void toggleActive(item)}
                            className="rounded border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium text-navy hover:bg-mist transition-colors disabled:opacity-60"
                          >
                            {item.is_active ? "Deactivate" : "Activate"}
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => startEdit(item)}
                          className="rounded border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium text-navy hover:bg-mist transition-colors disabled:opacity-60"
                        >
                          Rename
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {errText && (
                  <p
                    id={`${sectionId}-err-${item.id}`}
                    className="text-xs text-red-700"
                  >
                    {errText}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
