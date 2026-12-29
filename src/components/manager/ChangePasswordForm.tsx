"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, ApiError, type FieldErrors } from "@/lib/api";
import { firstErrorText } from "@/lib/manager/format";

function toList(val: string | string[] | undefined): string[] {
  if (!val) return [];
  return typeof val === "string" ? [val] : val;
}

export default function ChangePasswordForm() {
  const router = useRouter();
  const formId = useId();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    if (newPassword !== confirmPassword) {
      setFieldErrors({ confirm_password: "The new passwords do not match." });
      return;
    }

    setSaving(true);
    try {
      await apiFetch("/api/auth/change-password", {
        method: "POST",
        body: { current_password: currentPassword, new_password: newPassword },
      });
      router.push("/manager");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401 || err.status === 403) {
          router.push("/manager/login");
          router.refresh();
          return;
        }
        const errors = err.errors ?? {};
        setFieldErrors(errors);
        if (!errors.current_password && !errors.new_password) {
          setFormError(err.detail);
        }
      } else {
        setFormError("Unable to change password. Please try again.");
      }
      setSaving(false);
    }
  }

  const currentError = firstErrorText(fieldErrors.current_password);
  const newErrors = toList(fieldErrors.new_password);
  const confirmError = firstErrorText(fieldErrors.confirm_password);

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div aria-live="polite">
        {formError && (
          <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            {formError}
          </div>
        )}
      </div>

      <div>
        <label
          htmlFor={`${formId}-current`}
          className="block text-sm font-medium text-navy"
        >
          Current password
        </label>
        <input
          id={`${formId}-current`}
          type="password"
          autoComplete="current-password"
          required
          disabled={saving}
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          aria-invalid={Boolean(currentError)}
          aria-describedby={currentError ? `${formId}-current-err` : undefined}
          className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy disabled:bg-mist disabled:text-steel"
        />
        {currentError && (
          <p id={`${formId}-current-err`} className="mt-1 text-xs text-red-700">
            {currentError}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor={`${formId}-new`}
          className="block text-sm font-medium text-navy"
        >
          New password
        </label>
        <input
          id={`${formId}-new`}
          type="password"
          autoComplete="new-password"
          required
          disabled={saving}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          aria-invalid={newErrors.length > 0}
          aria-describedby={`${formId}-new-hint${
            newErrors.length > 0 ? ` ${formId}-new-err` : ""
          }`}
          className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy disabled:bg-mist disabled:text-steel"
        />
        <p id={`${formId}-new-hint`} className="mt-1 text-xs text-steel">
          At least 10 characters, not a common password, not only digits.
        </p>
        {newErrors.length > 0 && (
          <ul
            id={`${formId}-new-err`}
            className="mt-1 list-disc pl-5 space-y-0.5 text-xs text-red-700"
          >
            {newErrors.map((msg) => (
              <li key={msg}>{msg}</li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <label
          htmlFor={`${formId}-confirm`}
          className="block text-sm font-medium text-navy"
        >
          Confirm new password
        </label>
        <input
          id={`${formId}-confirm`}
          type="password"
          autoComplete="new-password"
          required
          disabled={saving}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          aria-invalid={Boolean(confirmError)}
          aria-describedby={confirmError ? `${formId}-confirm-err` : undefined}
          className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy disabled:bg-mist disabled:text-steel"
        />
        {confirmError && (
          <p id={`${formId}-confirm-err`} className="mt-1 text-xs text-red-700">
            {confirmError}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={saving}
        className="w-full rounded bg-brand px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-dark transition-colors disabled:opacity-60"
      >
        {saving ? "Saving..." : "Change password"}
      </button>
    </form>
  );
}
