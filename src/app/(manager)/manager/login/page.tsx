"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, ApiError } from "@/lib/api";

const UNREACHABLE_STATUSES = new Set([500, 502, 503, 504]);
const UNREACHABLE_MESSAGE =
  "Cannot reach the server. Please try again in a moment.";

export default function ManagerLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await apiFetch("/api/auth/csrf");
      await apiFetch("/api/auth/login", {
        method: "POST",
        body: { username, password },
      });
      router.push("/manager");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        if (!err.hasDetail && UNREACHABLE_STATUSES.has(err.status)) {
          setError(UNREACHABLE_MESSAGE);
        } else {
          setError(err.detail);
        }
      } else {
        setError(UNREACHABLE_MESSAGE);
      }
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-mist px-4 py-12">
      <div className="w-full max-w-sm rounded-lg border border-gray-200 bg-white p-6 sm:p-8 shadow-sm">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-steel">
            Azam &amp; Sons
          </p>
          <h1 className="mt-1 font-heading text-2xl font-bold text-navy">
            Manager Sign In
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div aria-live="polite" className="min-h-0">
            {error && (
              <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                {error}
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="username"
              className="block text-sm font-medium text-navy"
            >
              Username
            </label>
            <input
              id="username"
              name="username"
              type="text"
              autoComplete="username"
              required
              disabled={submitting}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy disabled:bg-mist disabled:text-steel"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-navy"
            >
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              disabled={submitting}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy disabled:bg-mist disabled:text-steel"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded bg-brand px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-dark transition-colors disabled:opacity-60"
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
