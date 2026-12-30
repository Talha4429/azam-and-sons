"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch, ApiError, type FieldErrors } from "@/lib/api";
import { firstErrorText } from "@/lib/manager/format";
import { useUnsavedChanges } from "@/lib/manager/useUnsavedChanges";
import type { Party, PartyCategory } from "@/lib/manager/types";

interface ContactDraft {
  key: string;
  id?: number;
  name: string;
  designation: string;
  email: string;
  phone: string;
}

export default function PartyForm({
  mode,
  canWrite,
  initialParty,
  categories,
}: {
  mode: "create" | "edit";
  canWrite: boolean;
  initialParty?: Party;
  categories: PartyCategory[];
}) {
  const router = useRouter();
  const formId = useId();
  const nextKeyRef = useRef(1);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const cancelRemoveRef = useRef<HTMLButtonElement | null>(null);
  const pendingRemoveRef = useRef<{
    index: number;
    trigger: HTMLButtonElement | null;
  } | null>(null);

  function nextContactKey(): string {
    const key = `contact-${nextKeyRef.current}`;
    nextKeyRef.current += 1;
    return key;
  }

  const [name, setName] = useState(initialParty?.name ?? "");
  const [categoryId, setCategoryId] = useState(
    initialParty?.category ? String(initialParty.category) : ""
  );
  const [isCustomer, setIsCustomer] = useState(
    initialParty?.is_customer ?? true
  );
  const [isSupplier, setIsSupplier] = useState(
    initialParty?.is_supplier ?? false
  );
  const [isActive, setIsActive] = useState(initialParty?.is_active ?? true);
  const [address, setAddress] = useState(initialParty?.address ?? "");
  const [phone, setPhone] = useState(initialParty?.phone ?? "");
  const [fax, setFax] = useState(initialParty?.fax ?? "");
  const [email, setEmail] = useState(initialParty?.email ?? "");
  const [ntnNumber, setNtnNumber] = useState(initialParty?.ntn_number ?? "");
  const [gstNumber, setGstNumber] = useState(initialParty?.gst_number ?? "");

  const [contacts, setContacts] = useState<ContactDraft[]>(() =>
    (initialParty?.contacts ?? []).map((c) => ({
      key: `saved-${c.id}`,
      id: c.id,
      name: c.name,
      designation: c.designation ?? "",
      email: c.email ?? "",
      phone: c.phone ?? "",
    }))
  );

  const [confirmRemoveIndex, setConfirmRemoveIndex] = useState<number | null>(
    null
  );
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  useUnsavedChanges(canWrite && isDirty);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (confirmRemoveIndex !== null) {
      if (!dialog.open) {
        dialog.showModal();
      }
      cancelRemoveRef.current?.focus();
    } else if (dialog.open) {
      dialog.close();
      pendingRemoveRef.current?.trigger?.focus();
      pendingRemoveRef.current = null;
    }
  }, [confirmRemoveIndex]);

  function markDirty() {
    if (!isDirty) setIsDirty(true);
  }

  function addContact() {
    setContacts((prev) => [
      ...prev,
      {
        key: nextContactKey(),
        name: "",
        designation: "",
        email: "",
        phone: "",
      },
    ]);
    markDirty();
  }

  function updateContact(index: number, patch: Partial<ContactDraft>) {
    setContacts((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row))
    );
    markDirty();
  }

  function handleRemoveContactClick(
    index: number,
    event: React.MouseEvent<HTMLButtonElement>
  ) {
    const contact = contacts[index];
    if (!contact) return;
    if (contact.id === undefined) {
      setContacts((prev) => prev.filter((_, idx) => idx !== index));
      markDirty();
      return;
    }
    pendingRemoveRef.current = { index, trigger: event.currentTarget };
    setConfirmRemoveIndex(index);
  }

  function confirmRemoveContact() {
    if (confirmRemoveIndex === null) return;
    const idxToRemove = confirmRemoveIndex;
    setConfirmRemoveIndex(null);
    setContacts((prev) => prev.filter((_, idx) => idx !== idxToRemove));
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
      is_customer: isCustomer,
      is_supplier: isSupplier,
      is_active: isActive,
      address: address.trim(),
      phone: phone.trim(),
      fax: fax.trim(),
      email: email.trim(),
      ntn_number: ntnNumber.trim(),
      gst_number: gstNumber.trim(),
      contacts: contacts.map((c) => {
        const base = {
          name: c.name.trim(),
          designation: c.designation.trim(),
          email: c.email.trim(),
          phone: c.phone.trim(),
        };
        return c.id !== undefined ? { id: c.id, ...base } : base;
      }),
    };

    try {
      if (mode === "create") {
        await apiFetch<Party>("/api/parties", {
          method: "POST",
          body: payload,
        });
      } else if (initialParty) {
        await apiFetch<Party>(`/api/parties/${initialParty.id}`, {
          method: "PUT",
          body: payload,
        });
      }
      setIsDirty(false);
      router.push("/manager/masters/parties");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.detail);
        if (err.errors) {
          setFieldErrors(err.errors);
        }
      } else {
        setFormError("Unable to save party. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  }

  const nameError = firstErrorText(fieldErrors.name);
  const categoryName =
    categories.find((c) => String(c.id) === categoryId)?.name ?? "—";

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
          <div>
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
        </div>

        <div className="flex flex-wrap gap-6 pt-1">
          {canWrite ? (
            <>
              <label className="inline-flex items-center gap-2 text-sm text-navy">
                <input
                  type="checkbox"
                  disabled={saving}
                  checked={isCustomer}
                  onChange={(e) => {
                    setIsCustomer(e.target.checked);
                    markDirty();
                  }}
                  className="rounded border-gray-300"
                />
                Customer
              </label>

              <label className="inline-flex items-center gap-2 text-sm text-navy">
                <input
                  type="checkbox"
                  disabled={saving}
                  checked={isSupplier}
                  onChange={(e) => {
                    setIsSupplier(e.target.checked);
                    markDirty();
                  }}
                  className="rounded border-gray-300"
                />
                Supplier
              </label>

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
            </>
          ) : (
            <div className="flex flex-wrap gap-4 text-sm text-navy">
              <span>Customer: {isCustomer ? "Yes" : "No"}</span>
              <span>Supplier: {isSupplier ? "Yes" : "No"}</span>
              <span>Status: {isActive ? "Active" : "Inactive"}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label
              htmlFor={`${formId}-address`}
              className="block text-sm font-medium text-navy"
            >
              Address
            </label>
            {canWrite ? (
              <textarea
                id={`${formId}-address`}
                rows={2}
                disabled={saving}
                value={address}
                onChange={(e) => {
                  setAddress(e.target.value);
                  markDirty();
                }}
                className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
              />
            ) : (
              <p className="mt-1.5 text-sm text-navy whitespace-pre-wrap">
                {address || "—"}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${formId}-phone`}
              className="block text-sm font-medium text-navy"
            >
              Phone
            </label>
            {canWrite ? (
              <input
                id={`${formId}-phone`}
                type="text"
                disabled={saving}
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  markDirty();
                }}
                className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
              />
            ) : (
              <p className="mt-1.5 text-sm text-navy">{phone || "—"}</p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${formId}-fax`}
              className="block text-sm font-medium text-navy"
            >
              Fax
            </label>
            {canWrite ? (
              <input
                id={`${formId}-fax`}
                type="text"
                disabled={saving}
                value={fax}
                onChange={(e) => {
                  setFax(e.target.value);
                  markDirty();
                }}
                className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
              />
            ) : (
              <p className="mt-1.5 text-sm text-navy">{fax || "—"}</p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${formId}-email`}
              className="block text-sm font-medium text-navy"
            >
              Email
            </label>
            {canWrite ? (
              <input
                id={`${formId}-email`}
                type="email"
                disabled={saving}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  markDirty();
                }}
                className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
              />
            ) : (
              <p className="mt-1.5 text-sm text-navy">{email || "—"}</p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${formId}-ntn`}
              className="block text-sm font-medium text-navy"
            >
              NTN Number
            </label>
            {canWrite ? (
              <input
                id={`${formId}-ntn`}
                type="text"
                disabled={saving}
                value={ntnNumber}
                onChange={(e) => {
                  setNtnNumber(e.target.value);
                  markDirty();
                }}
                className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
              />
            ) : (
              <p className="mt-1.5 text-sm text-navy">{ntnNumber || "—"}</p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${formId}-gst`}
              className="block text-sm font-medium text-navy"
            >
              GST Number
            </label>
            {canWrite ? (
              <input
                id={`${formId}-gst`}
                type="text"
                disabled={saving}
                value={gstNumber}
                onChange={(e) => {
                  setGstNumber(e.target.value);
                  markDirty();
                }}
                className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
              />
            ) : (
              <p className="mt-1.5 text-sm text-navy">{gstNumber || "—"}</p>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-gray-200 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-heading text-lg font-semibold text-navy">
            Contacts
          </h2>
          {canWrite && (
            <button
              type="button"
              disabled={saving}
              onClick={addContact}
              className="rounded border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-navy hover:bg-mist transition-colors"
            >
              Add contact
            </button>
          )}
        </div>

        {contacts.length === 0 ? (
          <p className="text-sm text-steel">No contacts added.</p>
        ) : (
          <div className="space-y-3">
            {contacts.map((contact, index) => (
              <div
                key={contact.key}
                className="rounded border border-gray-200 p-4 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <label
                      htmlFor={`${formId}-c-name-${contact.key}`}
                      className="block text-xs font-medium text-navy"
                    >
                      Contact Name{canWrite && " *"}
                    </label>
                    {canWrite ? (
                      <input
                        id={`${formId}-c-name-${contact.key}`}
                        type="text"
                        required
                        disabled={saving}
                        value={contact.name}
                        onChange={(e) =>
                          updateContact(index, { name: e.target.value })
                        }
                        className="mt-1 w-full rounded border border-gray-300 px-2.5 py-1.5 text-sm text-navy"
                      />
                    ) : (
                      <p className="mt-1 text-sm text-navy">
                        {contact.name || "—"}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor={`${formId}-c-desig-${contact.key}`}
                      className="block text-xs font-medium text-navy"
                    >
                      Designation
                    </label>
                    {canWrite ? (
                      <input
                        id={`${formId}-c-desig-${contact.key}`}
                        type="text"
                        disabled={saving}
                        value={contact.designation}
                        onChange={(e) =>
                          updateContact(index, { designation: e.target.value })
                        }
                        className="mt-1 w-full rounded border border-gray-300 px-2.5 py-1.5 text-sm text-navy"
                      />
                    ) : (
                      <p className="mt-1 text-sm text-navy">
                        {contact.designation || "—"}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor={`${formId}-c-email-${contact.key}`}
                      className="block text-xs font-medium text-navy"
                    >
                      Email
                    </label>
                    {canWrite ? (
                      <input
                        id={`${formId}-c-email-${contact.key}`}
                        type="email"
                        disabled={saving}
                        value={contact.email}
                        onChange={(e) =>
                          updateContact(index, { email: e.target.value })
                        }
                        className="mt-1 w-full rounded border border-gray-300 px-2.5 py-1.5 text-sm text-navy"
                      />
                    ) : (
                      <p className="mt-1 text-sm text-navy">
                        {contact.email || "—"}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor={`${formId}-c-phone-${contact.key}`}
                      className="block text-xs font-medium text-navy"
                    >
                      Phone
                    </label>
                    {canWrite ? (
                      <input
                        id={`${formId}-c-phone-${contact.key}`}
                        type="text"
                        disabled={saving}
                        value={contact.phone}
                        onChange={(e) =>
                          updateContact(index, { phone: e.target.value })
                        }
                        className="mt-1 w-full rounded border border-gray-300 px-2.5 py-1.5 text-sm text-navy"
                      />
                    ) : (
                      <p className="mt-1 text-sm text-navy">
                        {contact.phone || "—"}
                      </p>
                    )}
                  </div>
                </div>

                {canWrite && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={(e) => handleRemoveContactClick(index, e)}
                      className="text-xs font-medium text-red-700 hover:underline"
                    >
                      Remove contact
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {canWrite && (
        <div className="flex items-center justify-end gap-3">
          <Link
            href="/manager/masters/parties"
            className="rounded border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-navy hover:bg-mist transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-brand px-5 py-2 text-sm font-medium text-white hover:bg-brand-dark transition-colors disabled:opacity-60"
          >
            {saving ? "Saving..." : mode === "create" ? "Create party" : "Save party"}
          </button>
        </div>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby={`${formId}-remove-contact-title`}
        onCancel={(e) => {
          e.preventDefault();
          setConfirmRemoveIndex(null);
        }}
        className="m-auto w-full max-w-md rounded-lg border border-gray-200 bg-white p-0 shadow-xl backdrop:bg-navy/40"
      >
        <div className="p-6 space-y-4">
          <h2
            id={`${formId}-remove-contact-title`}
            className="font-heading text-lg font-bold text-navy"
          >
            Remove Saved Contact
          </h2>
          <p className="text-sm text-steel">
            Are you sure you want to remove{" "}
            <span className="font-medium text-navy">
              {confirmRemoveIndex !== null
                ? contacts[confirmRemoveIndex]?.name || "this contact"
                : "this contact"}
            </span>
            ? It will be deleted when you save the party.
          </p>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              ref={cancelRemoveRef}
              type="button"
              onClick={() => setConfirmRemoveIndex(null)}
              className="rounded border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-navy hover:bg-mist transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmRemoveContact}
              className="rounded bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800 transition-colors"
            >
              Remove
            </button>
          </div>
        </div>
      </dialog>
    </form>
  );
}
