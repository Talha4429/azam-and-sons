"use client";

import { useId, useState } from "react";
import { apiFetch, ApiError, type FieldErrors } from "@/lib/api";
import { firstErrorText, formatDocType } from "@/lib/manager/format";
import { useUnsavedChanges } from "@/lib/manager/useUnsavedChanges";
import type {
  DocumentType,
  PaginatedResponse,
  TermsTemplate,
} from "@/lib/manager/types";

const DOC_TYPES: DocumentType[] = ["quotation", "po", "dc", "bill"];

async function fetchAllTermsTemplates(): Promise<TermsTemplate[]> {
  const all: TermsTemplate[] = [];
  let page = 1;
  while (true) {
    const res = await apiFetch<PaginatedResponse<TermsTemplate>>(
      `/api/terms-templates?page=${page}`
    );
    all.push(...res.results);
    if (!res.next || res.results.length === 0) {
      break;
    }
    page += 1;
  }
  return all;
}

export default function TermsManager({
  canWrite,
  initialTemplates,
}: {
  canWrite: boolean;
  initialTemplates: TermsTemplate[];
}) {
  const formId = useId();
  const [templates, setTemplates] = useState<TermsTemplate[]>(initialTemplates);

  const [editingMode, setEditingMode] = useState<
    | { kind: "edit"; template: TermsTemplate }
    | { kind: "create"; documentType: DocumentType }
    | null
  >(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [isActive, setIsActive] = useState(false);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isDirty, setIsDirty] = useState(false);

  useUnsavedChanges(canWrite && editingMode !== null && isDirty);

  function openEdit(template: TermsTemplate) {
    setEditingMode({ kind: "edit", template });
    setTitle(template.title);
    setBody(template.body);
    setIsActive(template.is_active);
    setFormError(null);
    setFieldErrors({});
    setIsDirty(false);
  }

  function openCreate(documentType: DocumentType) {
    setEditingMode({ kind: "create", documentType });
    setTitle("");
    setBody("");
    setIsActive(false);
    setFormError(null);
    setFieldErrors({});
    setIsDirty(false);
  }

  function closeForm() {
    if (saving) return;
    setEditingMode(null);
    setFormError(null);
    setFieldErrors({});
    setIsDirty(false);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canWrite || !editingMode) return;

    setFormError(null);
    setFieldErrors({});

    if (!title.trim()) {
      setFieldErrors({ title: "Title is required." });
      return;
    }

    setSaving(true);

    try {
      if (editingMode.kind === "create") {
        await apiFetch<TermsTemplate>("/api/terms-templates", {
          method: "POST",
          body: {
            document_type: editingMode.documentType,
            title: title.trim(),
            body,
            is_active: isActive,
          },
        });
      } else {
        await apiFetch<TermsTemplate>(
          `/api/terms-templates/${editingMode.template.id}`,
          {
            method: "PATCH",
            body: {
              title: title.trim(),
              body,
              is_active: isActive,
            },
          }
        );
      }

      const refreshed = await fetchAllTermsTemplates();
      setTemplates(refreshed);
      setIsDirty(false);
      setEditingMode(null);
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.detail);
        if (err.errors) {
          setFieldErrors(err.errors);
        }
      } else {
        setFormError("Unable to save template. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  }

  const titleError = firstErrorText(fieldErrors.title);
  const activeDocType = editingMode
    ? editingMode.kind === "create"
      ? editingMode.documentType
      : editingMode.template.document_type
    : null;

  return (
    <div className="space-y-6">
      {editingMode && canWrite && (
        <form
          onSubmit={handleSubmit}
          className="rounded-lg border border-gray-200 bg-white p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-4 border-b border-gray-200 pb-3">
            <h2 className="font-heading text-lg font-semibold text-navy">
              {editingMode.kind === "create"
                ? `New ${formatDocType(editingMode.documentType)} Template`
                : `Edit ${formatDocType(editingMode.template.document_type)} Template`}
            </h2>
            <button
              type="button"
              disabled={saving}
              onClick={closeForm}
              className="text-sm font-medium text-steel hover:text-navy"
            >
              Cancel
            </button>
          </div>

          <div aria-live="polite">
            {formError && (
              <div className="rounded border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-800">
                {formError}
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor={`${formId}-title`}
              className="block text-sm font-medium text-navy"
            >
              Title *
            </label>
            <input
              id={`${formId}-title`}
              type="text"
              required
              disabled={saving}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setFieldErrors((prev) => {
                  const next = { ...prev };
                  delete next.title;
                  return next;
                });
                setIsDirty(true);
              }}
              aria-invalid={Boolean(titleError)}
              aria-describedby={titleError ? `${formId}-title-err` : undefined}
              className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
            />
            {titleError && (
              <p
                id={`${formId}-title-err`}
                className="mt-1 text-xs text-red-700"
              >
                {titleError}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${formId}-body`}
              className="block text-sm font-medium text-navy"
            >
              Body (one term per line)
            </label>
            <textarea
              id={`${formId}-body`}
              rows={6}
              disabled={saving}
              value={body}
              onChange={(e) => {
                setBody(e.target.value);
                setIsDirty(true);
              }}
              aria-describedby={`${formId}-body-hint`}
              className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
            />
            <p id={`${formId}-body-hint`} className="mt-1 text-xs text-steel">
              In quotation terms, {"{validity_days}"} is replaced by the
              quotation&apos;s validity days. Type it exactly like that. Other
              document types print it as typed.
            </p>
          </div>

          <div className="space-y-2">
            <label className="inline-flex items-center gap-2 text-sm text-navy">
              <input
                type="checkbox"
                disabled={saving}
                checked={isActive}
                onChange={(e) => {
                  setIsActive(e.target.checked);
                  setIsDirty(true);
                }}
                className="rounded border-gray-300"
              />
              Active template
            </label>
            {isActive && activeDocType && (
              <p className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                This becomes the active template for{" "}
                {formatDocType(activeDocType)}; the previous one is deactivated.
                Existing documents keep their own terms text.
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={closeForm}
              className="rounded border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-navy hover:bg-mist transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-dark transition-colors disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save template"}
            </button>
          </div>
        </form>
      )}

      {DOC_TYPES.map((docType) => {
        const group = templates.filter((t) => t.document_type === docType);
        return (
          <section
            key={docType}
            className="rounded-lg border border-gray-200 bg-white p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-4 border-b border-gray-200 pb-3">
              <h2 className="font-heading text-lg font-semibold text-navy">
                {formatDocType(docType)}
              </h2>
              {canWrite && (
                <button
                  type="button"
                  onClick={() => openCreate(docType)}
                  className="rounded border border-gray-300 bg-white px-3 py-1 text-xs font-medium text-navy hover:bg-mist transition-colors"
                >
                  New template
                </button>
              )}
            </div>

            {group.length === 0 ? (
              <p className="text-sm text-steel">
                No templates for {formatDocType(docType)}.
              </p>
            ) : (
              <div className="space-y-4">
                {group.map((tmpl) => (
                  <div
                    key={tmpl.id}
                    className="rounded border border-gray-200 p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-navy">
                          {tmpl.title}
                        </h3>
                        {tmpl.is_active && (
                          <span className="inline-block rounded-full border border-green-300 bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-800">
                            Active
                          </span>
                        )}
                      </div>
                      {canWrite && (
                        <button
                          type="button"
                          onClick={() => openEdit(tmpl)}
                          className="rounded border border-gray-300 bg-white px-3 py-1 text-xs font-medium text-navy hover:bg-mist transition-colors"
                        >
                          Edit
                        </button>
                      )}
                    </div>
                    <p className="text-sm text-steel whitespace-pre-wrap">
                      {tmpl.body || "—"}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
