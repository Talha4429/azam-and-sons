"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch, ApiError, type FieldErrors } from "@/lib/api";
import { firstErrorText, formatRole } from "@/lib/manager/format";
import { useUnsavedChanges } from "@/lib/manager/useUnsavedChanges";
import {
  STAFF_ROLES,
  type StaffUser,
  type StaffUserCreated,
} from "@/lib/manager/types";
import TemporaryPasswordBox from "@/components/manager/TemporaryPasswordBox";

export default function StaffForm({
  mode,
  initialUser,
}: {
  mode: "create" | "edit";
  initialUser?: StaffUser;
}) {
  const router = useRouter();
  const formId = useId();

  const [username, setUsername] = useState(initialUser?.username ?? "");
  const [firstName, setFirstName] = useState(initialUser?.first_name ?? "");
  const [lastName, setLastName] = useState(initialUser?.last_name ?? "");
  const [email, setEmail] = useState(initialUser?.email ?? "");
  const [role, setRole] = useState(initialUser?.role ?? "data_entry");
  const [isActive, setIsActive] = useState(initialUser?.is_active ?? true);

  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [created, setCreated] = useState<{
    username: string;
    password: string;
  } | null>(null);

  useUnsavedChanges(isDirty);

  function markDirty() {
    if (!isDirty) setIsDirty(true);
    setSavedMessage(null);
  }

  function clearFieldError(key: string) {
    setFieldErrors((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setSavedMessage(null);
    setFieldErrors({});

    if (mode === "create" && !username.trim()) {
      setFieldErrors({ username: "Username is required." });
      return;
    }

    setSaving(true);

    const payload = {
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      email: email.trim(),
      role,
    };

    try {
      if (mode === "create") {
        const res = await apiFetch<StaffUserCreated>("/api/users", {
          method: "POST",
          body: { username: username.trim(), ...payload },
        });
        setIsDirty(false);
        setCreated({ username: res.username, password: res.temporary_password });
      } else if (initialUser) {
        await apiFetch<StaffUser>(`/api/users/${initialUser.id}`, {
          method: "PATCH",
          body: { ...payload, is_active: isActive },
        });
        setIsDirty(false);
        setSavedMessage("Changes saved.");
        router.refresh();
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.detail);
        if (err.errors) {
          setFieldErrors(err.errors);
        }
      } else {
        setFormError("Unable to save staff member. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  }

  if (created) {
    return (
      <TemporaryPasswordBox
        username={created.username}
        password={created.password}
        onDone={() => {
          setCreated(null);
          router.push("/manager/staff");
          router.refresh();
        }}
      />
    );
  }

  const usernameError = firstErrorText(fieldErrors.username);
  const firstNameError = firstErrorText(fieldErrors.first_name);
  const lastNameError = firstErrorText(fieldErrors.last_name);
  const emailError = firstErrorText(fieldErrors.email);
  const roleError = firstErrorText(fieldErrors.role);
  const activeError = firstErrorText(fieldErrors.is_active);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div aria-live="polite">
        {formError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {formError}
          </div>
        )}
        {savedMessage && (
          <div className="rounded-lg border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-800">
            {savedMessage}
          </div>
        )}
      </div>

      <section className="rounded-lg border border-gray-200 bg-white p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor={`${formId}-username`}
              className="block text-sm font-medium text-navy"
            >
              Username{mode === "create" ? " *" : ""}
            </label>
            {mode === "create" ? (
              <>
                <input
                  id={`${formId}-username`}
                  type="text"
                  required
                  autoComplete="off"
                  disabled={saving}
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    clearFieldError("username");
                    markDirty();
                  }}
                  aria-invalid={Boolean(usernameError)}
                  aria-describedby={
                    usernameError ? `${formId}-username-err` : undefined
                  }
                  className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
                />
                {usernameError && (
                  <p
                    id={`${formId}-username-err`}
                    className="mt-1 text-xs text-red-700"
                  >
                    {usernameError}
                  </p>
                )}
              </>
            ) : (
              <input
                id={`${formId}-username`}
                type="text"
                readOnly
                value={username}
                className="mt-1.5 w-full rounded border border-gray-300 bg-mist px-3 py-2 text-sm text-steel"
              />
            )}
          </div>

          <div>
            <label
              htmlFor={`${formId}-role`}
              className="block text-sm font-medium text-navy"
            >
              Role *
            </label>
            <select
              id={`${formId}-role`}
              required
              disabled={saving}
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                clearFieldError("role");
                markDirty();
              }}
              aria-invalid={Boolean(roleError)}
              aria-describedby={roleError ? `${formId}-role-err` : undefined}
              className="mt-1.5 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm text-navy"
            >
              {STAFF_ROLES.map((value) => (
                <option key={value} value={value}>
                  {formatRole(value)}
                </option>
              ))}
            </select>
            {roleError && (
              <p id={`${formId}-role-err`} className="mt-1 text-xs text-red-700">
                {roleError}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${formId}-first-name`}
              className="block text-sm font-medium text-navy"
            >
              First name
            </label>
            <input
              id={`${formId}-first-name`}
              type="text"
              disabled={saving}
              value={firstName}
              onChange={(e) => {
                setFirstName(e.target.value);
                clearFieldError("first_name");
                markDirty();
              }}
              aria-invalid={Boolean(firstNameError)}
              aria-describedby={
                firstNameError ? `${formId}-first-name-err` : undefined
              }
              className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
            />
            {firstNameError && (
              <p
                id={`${formId}-first-name-err`}
                className="mt-1 text-xs text-red-700"
              >
                {firstNameError}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${formId}-last-name`}
              className="block text-sm font-medium text-navy"
            >
              Last name
            </label>
            <input
              id={`${formId}-last-name`}
              type="text"
              disabled={saving}
              value={lastName}
              onChange={(e) => {
                setLastName(e.target.value);
                clearFieldError("last_name");
                markDirty();
              }}
              aria-invalid={Boolean(lastNameError)}
              aria-describedby={
                lastNameError ? `${formId}-last-name-err` : undefined
              }
              className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
            />
            {lastNameError && (
              <p
                id={`${formId}-last-name-err`}
                className="mt-1 text-xs text-red-700"
              >
                {lastNameError}
              </p>
            )}
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor={`${formId}-email`}
              className="block text-sm font-medium text-navy"
            >
              Email (optional)
            </label>
            <input
              id={`${formId}-email`}
              type="email"
              disabled={saving}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                clearFieldError("email");
                markDirty();
              }}
              aria-invalid={Boolean(emailError)}
              aria-describedby={emailError ? `${formId}-email-err` : undefined}
              className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
            />
            {emailError && (
              <p id={`${formId}-email-err`} className="mt-1 text-xs text-red-700">
                {emailError}
              </p>
            )}
          </div>
        </div>

        {mode === "edit" && (
          <div className="pt-1">
            <label className="inline-flex items-center gap-2 text-sm text-navy">
              <input
                type="checkbox"
                disabled={saving}
                checked={isActive}
                onChange={(e) => {
                  setIsActive(e.target.checked);
                  clearFieldError("is_active");
                  markDirty();
                }}
                className="rounded border-gray-300"
              />
              Active
            </label>
            {activeError && (
              <p className="mt-1 text-xs text-red-700">{activeError}</p>
            )}
          </div>
        )}
      </section>

      <div className="flex items-center justify-end gap-3">
        <Link
          href="/manager/staff"
          className="rounded border border-gray-300 bg-white px-5 py-2 text-sm font-medium text-navy hover:bg-mist transition-colors"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={saving}
          className="rounded bg-brand px-5 py-2 text-sm font-medium text-white hover:bg-brand-dark transition-colors disabled:opacity-60"
        >
          {saving
            ? "Saving..."
            : mode === "create"
              ? "Create staff member"
              : "Save changes"}
        </button>
      </div>
    </form>
  );
}
