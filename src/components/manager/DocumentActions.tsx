"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch, ApiError } from "@/lib/api";
import { getLocalTodayIso } from "@/lib/manager/format";
import type {
  DocumentDetail,
  DocumentStatus,
  DocumentType,
} from "@/lib/manager/types";

type ActionKind =
  | "void"
  | "finalize"
  | "definalize"
  | "revise"
  | "create-po"
  | "post";

const DRAFT_VOID_ROLES = new Set([
  "admin",
  "manager",
  "accountant",
  "data_entry",
]);
const QUOTATION_FLOW_ROLES = new Set(["admin", "manager", "accountant"]);

export default function DocumentActions({
  documentId,
  documentType,
  status,
  isPosted,
  userRole,
  poId,
  deliveryComplete,
  hasUnbilled,
}: {
  documentId: number;
  documentType: DocumentType;
  status: DocumentStatus;
  isPosted: boolean;
  userRole: string;
  poId: number | null;
  deliveryComplete: boolean;
  hasUnbilled: boolean;
}) {
  const router = useRouter();
  const dialogId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const firstInputRef = useRef<HTMLTextAreaElement | HTMLInputElement | null>(
    null
  );
  const confirmButtonRef = useRef<HTMLButtonElement | null>(null);

  const [activeAction, setActiveAction] = useState<ActionKind | null>(null);
  const [reason, setReason] = useState("");
  const [customerPoNumber, setCustomerPoNumber] = useState("");
  const [customerPoDate, setCustomerPoDate] = useState(getLocalTodayIso);
  const [submitting, setSubmitting] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const role = userRole.toLowerCase();
  const isAdmin = role === "admin";

  const showEdit = status === "draft";
  const showVoid = status === "draft" && DRAFT_VOID_ROLES.has(role);
  const showFinalize = status === "draft" && isAdmin;

  const showCreatePo =
    status === "finalized" &&
    documentType === "quotation" &&
    QUOTATION_FLOW_ROLES.has(role);
  const showCreateDc =
    status === "finalized" &&
    documentType === "po" &&
    QUOTATION_FLOW_ROLES.has(role);
  const showCreateBill =
    status === "finalized" &&
    (documentType === "po" || documentType === "dc") &&
    poId !== null &&
    QUOTATION_FLOW_ROLES.has(role);
  const createBillHref =
    documentType === "dc"
      ? `/manager/documents/create-bill?po=${poId}&dc=${documentId}`
      : `/manager/documents/create-bill?po=${poId}`;
  const disabledReasons = [
    showCreateDc && deliveryComplete
      ? "Everything on this PO has been delivered."
      : null,
    showCreateBill && !hasUnbilled && documentType === "dc"
      ? "Everything on this DC has been billed."
      : null,
  ].filter((reason): reason is string => reason !== null);
  const showRevise =
    status === "finalized" &&
    documentType === "quotation" &&
    QUOTATION_FLOW_ROLES.has(role);
  const showPost =
    status === "finalized" &&
    documentType === "bill" &&
    !isPosted &&
    isAdmin;
  const showDefinalize = status === "finalized" && !isPosted && isAdmin;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (activeAction) {
      if (!dialog.open) {
        dialog.showModal();
      }
      if (firstInputRef.current) {
        firstInputRef.current.focus();
      } else if (confirmButtonRef.current) {
        confirmButtonRef.current.focus();
      }
    } else if (dialog.open) {
      dialog.close();
      triggerRef.current?.focus();
    }
  }, [activeAction]);

  function openDialog(
    action: ActionKind,
    event: React.MouseEvent<HTMLButtonElement>
  ) {
    triggerRef.current = event.currentTarget;
    setDialogError(null);
    setReason("");
    setCustomerPoNumber("");
    setCustomerPoDate(getLocalTodayIso());
    setActiveAction(action);
  }

  function closeDialog() {
    if (submitting) return;
    setActiveAction(null);
    setDialogError(null);
  }

  async function handleConfirm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeAction) return;

    if (activeAction === "definalize" && !reason.trim()) {
      setDialogError("A reason is required to de-finalize this document.");
      return;
    }

    if (activeAction === "create-po") {
      if (!customerPoNumber.trim()) {
        setDialogError("Customer PO number is required.");
        return;
      }
      if (!customerPoDate) {
        setDialogError("Customer PO date is required.");
        return;
      }
    }

    setDialogError(null);
    setSubmitting(true);

    try {
      if (activeAction === "void") {
        await apiFetch<DocumentDetail>(`/api/documents/${documentId}/void`, {
          method: "POST",
          body: { reason: reason.trim() },
        });
        setActiveAction(null);
        setSuccessMessage("Document marked as void.");
        router.refresh();
      } else if (activeAction === "finalize") {
        await apiFetch<DocumentDetail>(
          `/api/documents/${documentId}/finalize`,
          {
            method: "POST",
            body: {},
          }
        );
        setActiveAction(null);
        setSuccessMessage("Document finalized.");
        router.refresh();
      } else if (activeAction === "definalize") {
        await apiFetch<DocumentDetail>(
          `/api/documents/${documentId}/definalize`,
          {
            method: "POST",
            body: { reason: reason.trim() },
          }
        );
        setActiveAction(null);
        setSuccessMessage("Document returned to draft.");
        router.refresh();
      } else if (activeAction === "post") {
        await apiFetch<DocumentDetail>(`/api/documents/${documentId}/post`, {
          method: "POST",
          body: {},
        });
        setActiveAction(null);
        setSuccessMessage("Bill posted.");
        router.refresh();
      } else if (activeAction === "revise") {
        const created = await apiFetch<DocumentDetail>(
          `/api/documents/${documentId}/revise`,
          {
            method: "POST",
            body: {},
          }
        );
        setActiveAction(null);
        setSuccessMessage("New draft revision created.");
        router.push(`/manager/documents/${created.id}`);
        router.refresh();
      } else if (activeAction === "create-po") {
        const created = await apiFetch<DocumentDetail>(
          `/api/documents/${documentId}/create-po`,
          {
            method: "POST",
            body: {
              customer_po_number: customerPoNumber.trim(),
              customer_po_date: customerPoDate,
            },
          }
        );
        setActiveAction(null);
        setSuccessMessage("Purchase order draft created.");
        router.push(`/manager/documents/${created.id}`);
        router.refresh();
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setDialogError(err.detail);
      } else {
        setDialogError("Request failed. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  const dialogMeta: Record<
    ActionKind,
    { title: string; description: string; confirmLabel: string; danger?: boolean }
  > = {
    void: {
      title: "Void Draft",
      description:
        "Voiding a draft is permanent and its document number will not be reused.",
      confirmLabel: "Void document",
      danger: true,
    },
    finalize: {
      title: "Finalize Document",
      description:
        "Finalizing locks this document for editing and enables downstream actions.",
      confirmLabel: "Finalize",
    },
    definalize: {
      title: "De-finalize Document",
      description:
        "Return this finalized document to draft status. Please provide a reason.",
      confirmLabel: "De-finalize",
    },
    revise: {
      title: "Revise Quotation",
      description:
        "This will mark the current quotation as superseded and create a new draft revision.",
      confirmLabel: "Create revision",
    },
    "create-po": {
      title: "Create Purchase Order",
      description:
        "Enter the customer's PO details to create a draft PO from this quotation.",
      confirmLabel: "Create PO",
    },
    post: {
      title: "Post Bill",
      description:
        "Posting marks this finalized bill as posted and prevents de-finalizing.",
      confirmLabel: "Post bill",
    },
  };

  const currentMeta = activeAction ? dialogMeta[activeAction] : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={`/manager/print/${documentId}`}
          target="_blank"
          rel="noopener"
          className="rounded border border-gray-300 bg-white px-3.5 py-1.5 text-sm font-medium text-navy hover:bg-mist transition-colors"
        >
          Print / PDF
        </Link>

        {showEdit && (
            <Link
              href={`/manager/documents/${documentId}/edit`}
              className="rounded border border-gray-300 bg-white px-3.5 py-1.5 text-sm font-medium text-navy hover:bg-mist transition-colors"
            >
              Edit
            </Link>
          )}

          {showFinalize && (
            <button
              type="button"
              onClick={(e) => openDialog("finalize", e)}
              className="rounded bg-brand px-3.5 py-1.5 text-sm font-medium text-white hover:bg-brand-dark transition-colors"
            >
              Finalize
            </button>
          )}

          {showCreatePo && (
            <button
              type="button"
              onClick={(e) => openDialog("create-po", e)}
              className="rounded bg-brand px-3.5 py-1.5 text-sm font-medium text-white hover:bg-brand-dark transition-colors"
            >
              Create PO
            </button>
          )}

          {showCreateDc &&
            (deliveryComplete ? (
              <span
                aria-disabled="true"
                className="rounded bg-gray-200 px-3.5 py-1.5 text-sm font-medium text-steel cursor-not-allowed"
              >
                Create DC
              </span>
            ) : (
              <Link
                href={`/manager/documents/${documentId}/create-dc`}
                className="rounded bg-brand px-3.5 py-1.5 text-sm font-medium text-white hover:bg-brand-dark transition-colors"
              >
                Create DC
              </Link>
            ))}

          {showCreateBill &&
            (hasUnbilled ? (
              <Link
                href={createBillHref}
                className="rounded bg-brand px-3.5 py-1.5 text-sm font-medium text-white hover:bg-brand-dark transition-colors"
              >
                Create bill
              </Link>
            ) : (
              documentType === "dc" && (
                <span
                  aria-disabled="true"
                  className="rounded bg-gray-200 px-3.5 py-1.5 text-sm font-medium text-steel cursor-not-allowed"
                >
                  Create bill
                </span>
              )
            ))}

          {showRevise && (
            <button
              type="button"
              onClick={(e) => openDialog("revise", e)}
              className="rounded border border-gray-300 bg-white px-3.5 py-1.5 text-sm font-medium text-navy hover:bg-mist transition-colors"
            >
              Revise
            </button>
          )}

          {showPost && (
            <button
              type="button"
              onClick={(e) => openDialog("post", e)}
              className="rounded bg-brand px-3.5 py-1.5 text-sm font-medium text-white hover:bg-brand-dark transition-colors"
            >
              Post
            </button>
          )}

          {showDefinalize && (
            <button
              type="button"
              onClick={(e) => openDialog("definalize", e)}
              className="rounded border border-amber-300 bg-amber-50 px-3.5 py-1.5 text-sm font-medium text-amber-900 hover:bg-amber-100 transition-colors"
            >
              De-finalize
            </button>
          )}

          {showVoid && (
            <button
              type="button"
              onClick={(e) => openDialog("void", e)}
              className="rounded border border-red-300 bg-red-50 px-3.5 py-1.5 text-sm font-medium text-red-800 hover:bg-red-100 transition-colors"
            >
              Void
            </button>
          )}
      </div>

      {disabledReasons.length > 0 && (
        <div className="space-y-0.5 text-xs text-steel">
          {disabledReasons.map((reason) => (
            <p key={reason}>{reason}</p>
          ))}
        </div>
      )}

      <div aria-live="polite">
        {successMessage && (
          <div className="rounded border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-900">
            {successMessage}
          </div>
        )}
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby={`${dialogId}-title`}
        onCancel={(e) => {
          e.preventDefault();
          closeDialog();
        }}
        className="m-auto w-full max-w-md rounded-lg border border-gray-200 bg-white p-0 shadow-xl backdrop:bg-navy/40"
      >
        {currentMeta && (
          <form onSubmit={handleConfirm} className="p-6 space-y-4">
            <div>
              <h2
                id={`${dialogId}-title`}
                className="font-heading text-lg font-bold text-navy"
              >
                {currentMeta.title}
              </h2>
              <p className="mt-1 text-sm text-steel">
                {currentMeta.description}
              </p>
            </div>

            <div aria-live="polite">
              {dialogError && (
                <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                  {dialogError}
                </div>
              )}
            </div>

            {(activeAction === "void" || activeAction === "definalize") && (
              <div>
                <label
                  htmlFor={`${dialogId}-reason`}
                  className="block text-sm font-medium text-navy"
                >
                  {activeAction === "definalize"
                    ? "Reason *"
                    : "Reason (optional)"}
                </label>
                <textarea
                  id={`${dialogId}-reason`}
                  ref={(el) => {
                    firstInputRef.current = el;
                  }}
                  rows={3}
                  required={activeAction === "definalize"}
                  disabled={submitting}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
                />
              </div>
            )}

            {activeAction === "create-po" && (
              <div className="space-y-3">
                <div>
                  <label
                    htmlFor={`${dialogId}-po-number`}
                    className="block text-sm font-medium text-navy"
                  >
                    Customer PO Number *
                  </label>
                  <input
                    id={`${dialogId}-po-number`}
                    ref={(el) => {
                      firstInputRef.current = el;
                    }}
                    type="text"
                    required
                    disabled={submitting}
                    value={customerPoNumber}
                    onChange={(e) => setCustomerPoNumber(e.target.value)}
                    className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
                  />
                </div>
                <div>
                  <label
                    htmlFor={`${dialogId}-po-date`}
                    className="block text-sm font-medium text-navy"
                  >
                    Customer PO Date *
                  </label>
                  <input
                    id={`${dialogId}-po-date`}
                    type="date"
                    required
                    disabled={submitting}
                    value={customerPoDate}
                    onChange={(e) => setCustomerPoDate(e.target.value)}
                    className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={closeDialog}
                className="rounded border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-navy hover:bg-mist transition-colors disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                ref={confirmButtonRef}
                type="submit"
                disabled={submitting}
                className={`rounded px-4 py-2 text-sm font-medium text-white transition-colors disabled:opacity-60 ${
                  currentMeta.danger
                    ? "bg-red-700 hover:bg-red-800"
                    : "bg-brand hover:bg-brand-dark"
                }`}
              >
                {submitting ? "Working..." : currentMeta.confirmLabel}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  );
}
