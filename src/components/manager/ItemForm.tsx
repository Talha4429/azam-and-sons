"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch, ApiError, type FieldErrors } from "@/lib/api";
import { errorBanner, firstErrorText } from "@/lib/manager/format";
import { useUnsavedChanges } from "@/lib/manager/useUnsavedChanges";
import type { Item, ItemCategory, Unit } from "@/lib/manager/types";
import ItemThumbnail from "./ItemThumbnail";

const PICTURE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const PICTURE_MAX_BYTES = 5 * 1024 * 1024;
const FIELD_ERROR_KEYS = ["name", "picture"];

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
  const [pictureFile, setPictureFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [removePicture, setRemovePicture] = useState(false);
  const pictureInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const savedPictureUrl = removePicture
    ? null
    : initialItem?.thumbnail_url ?? initialItem?.picture_url ?? null;
  const shownPictureUrl = previewUrl ?? savedPictureUrl;

  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  useUnsavedChanges(canWrite && isDirty);

  function markDirty() {
    if (!isDirty) setIsDirty(true);
  }

  function clearPictureError() {
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.picture;
      return next;
    });
  }

  function handlePictureChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!PICTURE_TYPES.includes(file.type)) {
      setFieldErrors((prev) => ({
        ...prev,
        picture: "The picture must be a JPEG, PNG or WebP image.",
      }));
      return;
    }
    if (file.size > PICTURE_MAX_BYTES) {
      setFieldErrors((prev) => ({
        ...prev,
        picture: "The picture must be 5 MB or smaller.",
      }));
      return;
    }
    clearPictureError();
    setPictureFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    markDirty();
  }

  function handleRemovePicture() {
    clearPictureError();
    if (pictureFile) {
      setPictureFile(null);
      setPreviewUrl(null);
    } else {
      setRemovePicture(true);
    }
    markDirty();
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

    let body: unknown = payload;
    if (pictureFile) {
      const form = new FormData();
      form.append("name", payload.name);
      form.append("category", categoryId);
      form.append("default_unit", defaultUnitId);
      form.append("is_active", String(isActive));
      form.append("picture", pictureFile);
      body = form;
    }

    try {
      if (mode === "create") {
        await apiFetch<Item>("/api/items", {
          method: "POST",
          body,
        });
      } else if (initialItem) {
        await apiFetch<Item>(`/api/items/${initialItem.id}`, {
          method: "PUT",
          body,
        });
        if (removePicture && !pictureFile && initialItem.picture_url) {
          await apiFetch<Item>(`/api/items/${initialItem.id}/remove-picture`, {
            method: "POST",
            body: {},
          });
        }
      }
      setIsDirty(false);
      router.push("/manager/masters/items");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(errorBanner(err, FIELD_ERROR_KEYS));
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
  const pictureError = firstErrorText(fieldErrors.picture);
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
              Name{canWrite && " *"}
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

          <div className="md:col-span-2">
            <p className="block text-sm font-medium text-navy">Picture</p>
            <div className="mt-1.5 flex flex-wrap items-start gap-4">
              {shownPictureUrl ? (
                <ItemThumbnail url={shownPictureUrl} alt={name} size="lg" />
              ) : (
                <div className="flex h-32 w-32 shrink-0 items-center justify-center rounded border border-dashed border-gray-300 bg-mist text-xs text-steel">
                  No picture
                </div>
              )}
              {canWrite && (
                <div className="space-y-2">
                  <input
                    ref={pictureInputRef}
                    id={`${formId}-picture`}
                    type="file"
                    accept={PICTURE_TYPES.join(",")}
                    disabled={saving}
                    onChange={handlePictureChange}
                    className="hidden"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => pictureInputRef.current?.click()}
                      aria-describedby={`${formId}-picture-hint${
                        pictureError ? ` ${formId}-picture-err` : ""
                      }`}
                      className="rounded border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-navy hover:bg-mist transition-colors disabled:opacity-60"
                    >
                      {shownPictureUrl ? "Replace picture" : "Choose picture"}
                    </button>
                    {shownPictureUrl && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleRemovePicture}
                        className="rounded border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 transition-colors disabled:opacity-60"
                      >
                        Remove picture
                      </button>
                    )}
                  </div>
                  <p id={`${formId}-picture-hint`} className="text-xs text-steel">
                    JPEG, PNG or WebP, up to 5 MB.
                    {pictureFile &&
                      ` New picture: ${pictureFile.name}, saved when you save the item.`}
                    {removePicture &&
                      !pictureFile &&
                      " The picture will be removed when you save the item."}
                  </p>
                  {pictureError && (
                    <p
                      id={`${formId}-picture-err`}
                      className="text-xs text-red-700"
                    >
                      {pictureError}
                    </p>
                  )}
                </div>
              )}
            </div>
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
