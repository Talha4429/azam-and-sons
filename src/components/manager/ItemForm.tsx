"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch, ApiError, type FieldErrors } from "@/lib/api";
import { firstErrorText } from "@/lib/manager/format";
import { useUnsavedChanges } from "@/lib/manager/useUnsavedChanges";
import type { Item, ItemCategory, Unit } from "@/lib/manager/types";

export default function ItemForm({
  mode,
  canWrite,
  initialItem,
  categories,
  units,
}: {
  mode: "create" | "edit";
  canWrite: boolean;
  initialItem?: Item;
  categories: ItemCategory[];
  units: Unit[];
}) {
  const router = useRouter();
  const formId = useId();

  const [name, setName] = useState(initialItem?.name ?? "");
  const [categoryId, setCategoryId] = useState(
    initialItem?.category ? String(initialItem.category) : ""
  );
  const [defaultUnitId, setDefaultUnitId] = useState(
    initialItem?.default_unit ? String(initialItem.default_unit) : ""
  );
  const [isActive, setIsActive] = useState(initialItem?.is_active ?? true);

  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  useUnsavedChanges(canWrite && isDirty);

  function markDirty() {
    if (!isDirty) setIsDirty(true);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canWrite) return;

    setFormError(null);
    setFieldErrors({});

    if (!name.trim()) {
      setFieldErrors({ name: "Name is required." });
      return;
    }

    setSaving(true);

    const payload = {
      name: name.trim(),
      category: categoryId ? Number(categoryId) : null,
      default_unit: defaultUnitId ? Number(defaultUnitId) : null,
      is_active: isActive,
    };

    try {
      if (mode === "create") {
        await apiFetch<Item>("/api/items", {
          method: "POST",
          body: payload,
        });
      } else if (initialItem) {
        await apiFetch<Item>(`/api/items/${initialItem.id}`, {
          method: "PUT",
          body: payload,
        });
      }
      setIsDirty(false);
      router.push("/manager/masters/items");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.detail);
        if (err.errors) {
          setFieldErrors(err.errors);
        }
      } else {
        setFormError("Unable to save item. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  }

  const nameError = firstErrorText(fieldErrors.name);
  const categoryName =
    categories.find((c) => String(c.id) === categoryId)?.name ?? "—";
  const unitName = (() => {
    const match = units.find((u) => String(u.id) === defaultUnitId);
    if (!match) return "—";
    return match.short_name ? `${match.name} (${match.short_name})` : match.name;
  })();

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div aria-live="polite">
        {formError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {formError}
          </div>
        )}
      </div>

      <section className="rounded-lg border border-gray-200 bg-white p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label
              htmlFor={`${formId}-name`}
              className="block text-sm font-medium text-navy"
            >
              Name *
            </label>
            {canWrite ? (
              <>
                <input
                  id={`${formId}-name`}
                  type="text"
                  required
                  disabled={saving}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setFieldErrors((prev) => {
                      const next = { ...prev };
                      delete next.name;
                      return next;
                    });
                    markDirty();
                  }}
                  aria-invalid={Boolean(nameError)}
                  aria-describedby={nameError ? `${formId}-name-err` : undefined}
                  className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
                />
                {nameError && (
                  <p
                    id={`${formId}-name-err`}
                    className="mt-1 text-xs text-red-700"
                  >
                    {nameError}
                  </p>
                )}
              </>
            ) : (
              <p className="mt-1.5 text-sm text-navy">{name || "—"}</p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${formId}-category`}
              className="block text-sm font-medium text-navy"
            >
              Category
            </label>
            {canWrite ? (
              <select
                id={`${formId}-category`}
                disabled={saving}
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  markDirty();
                }}
                className="mt-1.5 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm text-navy"
              >
                <option value="">None</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={String(cat.id)}>
                    {cat.name}
                  </option>
                ))}
              </select>
            ) : (
              <p className="mt-1.5 text-sm text-navy">{categoryName}</p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${formId}-unit`}
              className="block text-sm font-medium text-navy"
            >
              Default Unit
            </label>
            {canWrite ? (
              <select
                id={`${formId}-unit`}
                disabled={saving}
                value={defaultUnitId}
                onChange={(e) => {
                  setDefaultUnitId(e.target.value);
                  markDirty();
                }}
                className="mt-1.5 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm text-navy"
              >
                <option value="">None</option>
                {units.map((unit) => (
                  <option key={unit.id} value={String(unit.id)}>
                    {unit.short_name
                      ? `${unit.name} (${unit.short_name})`
                      : unit.name}
                  </option>
                ))}
              </select>
            ) : (
              <p className="mt-1.5 text-sm text-navy">{unitName}</p>
            )}
          </div>
        </div>

        <div className="pt-1">
          {canWrite ? (
            <label className="inline-flex items-center gap-2 text-sm text-navy">
              <input
                type="checkbox"
                disabled={saving}
                checked={isActive}
                onChange={(e) => {
                  setIsActive(e.target.checked);
                  markDirty();
                }}
                className="rounded border-gray-300"
              />
              Active
            </label>
          ) : (
            <p className="text-sm text-navy">
              Status: {isActive ? "Active" : "Inactive"}
            </p>
          )}
        </div>
      </section>

      {canWrite && (
        <div className="flex items-center justify-end gap-3">
          <Link
            href="/manager/masters/items"
            className="rounded border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-navy hover:bg-mist transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-brand px-5 py-2 text-sm font-medium text-white hover:bg-brand-dark transition-colors disabled:opacity-60"
          >
            {saving ? "Saving..." : mode === "create" ? "Create item" : "Save item"}
          </button>
        </div>
      )}
    </form>
  );
}
