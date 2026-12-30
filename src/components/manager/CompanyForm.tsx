"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, ApiError, type FieldErrors } from "@/lib/api";
import { firstErrorText } from "@/lib/manager/format";
import { useUnsavedChanges } from "@/lib/manager/useUnsavedChanges";
import type { CompanyProfile } from "@/lib/manager/types";

export default function CompanyForm({
  canWrite,
  initialCompany,
}: {
  canWrite: boolean;
  initialCompany: CompanyProfile;
}) {
  const router = useRouter();
  const formId = useId();

  const [name, setName] = useState(initialCompany.name);
  const [tagline, setTagline] = useState(initialCompany.tagline);
  const [subtitle, setSubtitle] = useState(initialCompany.subtitle);
  const [specialityText, setSpecialityText] = useState(
    initialCompany.speciality_text
  );
  const [dealsInText, setDealsInText] = useState(initialCompany.deals_in_text);
  const [gstNumber, setGstNumber] = useState(initialCompany.gst_number);
  const [ntnNumber, setNtnNumber] = useState(initialCompany.ntn_number);
  const [address, setAddress] = useState(initialCompany.address);
  const [phones, setPhones] = useState(initialCompany.phones);
  const [fax, setFax] = useState(initialCompany.fax);
  const [emails, setEmails] = useState(initialCompany.emails);

  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useUnsavedChanges(canWrite && isDirty);

  function markDirty() {
    if (!isDirty) setIsDirty(true);
    if (successMessage) setSuccessMessage(null);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canWrite) return;

    setFormError(null);
    setFieldErrors({});
    setSuccessMessage(null);

    if (!name.trim()) {
      setFieldErrors({ name: "Company name is required." });
      return;
    }

    setSaving(true);

    try {
      await apiFetch<CompanyProfile>("/api/company", {
        method: "PATCH",
        body: {
          name: name.trim(),
          tagline: tagline.trim(),
          subtitle: subtitle.trim(),
          speciality_text: specialityText.trim(),
          deals_in_text: dealsInText.trim(),
          gst_number: gstNumber.trim(),
          ntn_number: ntnNumber.trim(),
          address: address.trim(),
          phones: phones.trim(),
          fax: fax.trim(),
          emails: emails.trim(),
        },
      });
      setIsDirty(false);
      setSuccessMessage("Company profile saved.");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.detail);
        if (err.errors) {
          setFieldErrors(err.errors);
        }
      } else {
        setFormError("Unable to save company profile. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  }

  const nameError = firstErrorText(fieldErrors.name);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-navy">
        These details print on the header and footer of every document.
      </div>

      <div aria-live="polite" className="space-y-2">
        {formError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {formError}
          </div>
        )}
        {successMessage && (
          <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-900">
            {successMessage}
          </div>
        )}
      </div>

      <section className="rounded-lg border border-gray-200 bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-center gap-4 border-b border-gray-200 pb-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logo.png"
            alt={initialCompany.name}
            className="h-16 w-auto object-contain rounded border border-gray-200 p-1"
          />
          <div className="text-xs text-steel space-y-1">
            <p className="font-medium text-navy">Company Logo</p>
            <p>
              The logo is read-only here and is changed by replacing the image
              file.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label
              htmlFor={`${formId}-name`}
              className="block text-sm font-medium text-navy"
            >
              Company Name{canWrite && " *"}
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
              htmlFor={`${formId}-tagline`}
              className="block text-sm font-medium text-navy"
            >
              Tagline
            </label>
            {canWrite ? (
              <input
                id={`${formId}-tagline`}
                type="text"
                disabled={saving}
                value={tagline}
                onChange={(e) => {
                  setTagline(e.target.value);
                  markDirty();
                }}
                className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
              />
            ) : (
              <p className="mt-1.5 text-sm text-navy">{tagline || "—"}</p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${formId}-subtitle`}
              className="block text-sm font-medium text-navy"
            >
              Subtitle
            </label>
            {canWrite ? (
              <input
                id={`${formId}-subtitle`}
                type="text"
                disabled={saving}
                value={subtitle}
                onChange={(e) => {
                  setSubtitle(e.target.value);
                  markDirty();
                }}
                className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
              />
            ) : (
              <p className="mt-1.5 text-sm text-navy">{subtitle || "—"}</p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${formId}-speciality`}
              className="block text-sm font-medium text-navy"
            >
              Speciality In
            </label>
            {canWrite ? (
              <textarea
                id={`${formId}-speciality`}
                rows={2}
                disabled={saving}
                value={specialityText}
                onChange={(e) => {
                  setSpecialityText(e.target.value);
                  markDirty();
                }}
                className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
              />
            ) : (
              <p className="mt-1.5 text-sm text-navy whitespace-pre-wrap">
                {specialityText || "—"}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${formId}-deals-in`}
              className="block text-sm font-medium text-navy"
            >
              Deals In
            </label>
            {canWrite ? (
              <textarea
                id={`${formId}-deals-in`}
                rows={2}
                disabled={saving}
                value={dealsInText}
                onChange={(e) => {
                  setDealsInText(e.target.value);
                  markDirty();
                }}
                className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
              />
            ) : (
              <p className="mt-1.5 text-sm text-navy whitespace-pre-wrap">
                {dealsInText || "—"}
              </p>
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

          <div className="md:col-span-2">
            <label
              htmlFor={`${formId}-address`}
              className="block text-sm font-medium text-navy"
            >
              Address
            </label>
            {canWrite ? (
              <input
                id={`${formId}-address`}
                type="text"
                disabled={saving}
                value={address}
                onChange={(e) => {
                  setAddress(e.target.value);
                  markDirty();
                }}
                className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
              />
            ) : (
              <p className="mt-1.5 text-sm text-navy">{address || "—"}</p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${formId}-phones`}
              className="block text-sm font-medium text-navy"
            >
              Phones
            </label>
            {canWrite ? (
              <input
                id={`${formId}-phones`}
                type="text"
                disabled={saving}
                value={phones}
                onChange={(e) => {
                  setPhones(e.target.value);
                  markDirty();
                }}
                className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
              />
            ) : (
              <p className="mt-1.5 text-sm text-navy">{phones || "—"}</p>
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

          <div className="md:col-span-2">
            <label
              htmlFor={`${formId}-emails`}
              className="block text-sm font-medium text-navy"
            >
              Emails
            </label>
            {canWrite ? (
              <input
                id={`${formId}-emails`}
                type="text"
                disabled={saving}
                value={emails}
                onChange={(e) => {
                  setEmails(e.target.value);
                  markDirty();
                }}
                className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
              />
            ) : (
              <p className="mt-1.5 text-sm text-navy">{emails || "—"}</p>
            )}
          </div>
        </div>
      </section>

      {canWrite && (
        <div className="flex items-center justify-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-brand px-5 py-2 text-sm font-medium text-white hover:bg-brand-dark transition-colors disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save company profile"}
          </button>
        </div>
      )}
    </form>
  );
}
