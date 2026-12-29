"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, ApiError } from "@/lib/api";
import type { StaffPasswordReset } from "@/lib/manager/types";
import TemporaryPasswordBox from "@/components/manager/TemporaryPasswordBox";

export default function ResetPasswordButton({
  userId,
  username,
}: {
  userId: number;
  username: string;
}) {
  const router = useRouter();
  const dialogId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);

  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    username: string;
    password: string;
  } | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
      cancelRef.current?.focus();
    } else if (dialog.open) {
      dialog.close();
      triggerRef.current?.focus();
    }
  }, [open]);

  function closeDialog() {
    if (submitting) return;
    setOpen(false);
    setDialogError(null);
  }

  async function handleConfirm() {
    setSubmitting(true);
    setDialogError(null);
    try {
      const res = await apiFetch<StaffPasswordReset>(
        `/api/users/${userId}/reset-password`,
        { method: "POST", body: {} }
      );
      setResult({ username: res.username, password: res.temporary_password });
      setOpen(false);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        setDialogError(err.detail);
      } else {
        setDialogError("Unable to reset password. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      {result ? (
        <TemporaryPasswordBox
          username={result.username}
          password={result.password}
          onDone={() => setResult(null)}
        />
      ) : (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen(true)}
          className="rounded border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-800 hover:bg-red-50 transition-colors"
        >
          Reset password
        </button>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby={`${dialogId}-title`}
        onCancel={(e) => {
          e.preventDefault();
          closeDialog();
        }}
        className="m-auto w-full max-w-md rounded-lg border border-gray-200 bg-white p-0 shadow-xl backdrop:bg-navy/40"
      >
        <div className="p-6 space-y-4">
          <div>
            <h2
              id={`${dialogId}-title`}
              className="font-heading text-lg font-bold text-navy"
            >
              Reset Password
            </h2>
            <p className="mt-1 text-sm text-steel">
              Generate a new temporary password for{" "}
              <span className="font-medium text-navy">{username}</span>? They
              will be signed out everywhere and must change it at their next
              sign-in.
            </p>
          </div>

          <div aria-live="polite">
            {dialogError && (
              <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                {dialogError}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              ref={cancelRef}
              type="button"
              disabled={submitting}
              onClick={closeDialog}
              className="rounded border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-navy hover:bg-mist transition-colors disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleConfirm}
              className="rounded bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800 transition-colors disabled:opacity-60"
            >
              {submitting ? "Working..." : "Reset password"}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
