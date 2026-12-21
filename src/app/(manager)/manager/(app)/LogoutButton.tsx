"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";

export default function LogoutButton() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  async function handleLogout() {
    setSubmitting(true);
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Proceed to login even if the session was already cleared.
    } finally {
      router.push("/manager/login");
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={submitting}
      className="rounded border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-navy hover:bg-mist transition-colors disabled:opacity-60"
    >
      {submitting ? "Logging out..." : "Log out"}
    </button>
  );
}
