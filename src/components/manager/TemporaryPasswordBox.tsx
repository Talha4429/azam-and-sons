"use client";

import { useId, useState } from "react";

export default function TemporaryPasswordBox({
  username,
  password,
  onDone,
}: {
  username: string;
  password: string;
  onDone: () => void;
}) {
  const boxId = useId();
  const [copyStatus, setCopyStatus] = useState<string | null>(null);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(password);
      setCopyStatus("Copied.");
    } catch {
      setCopyStatus("Copy failed. Select the password and copy it manually.");
    }
  }

  return (
    <section
      aria-labelledby={`${boxId}-title`}
      className="rounded-lg border border-amber-300 bg-amber-50 p-6 space-y-4"
    >
      <h2
        id={`${boxId}-title`}
        className="font-heading text-lg font-bold text-navy"
      >
        Temporary password
      </h2>

      <dl className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="font-medium text-steel">Username</dt>
        <dd className="font-mono text-navy">{username}</dd>
      </dl>

      <div>
        <label
          htmlFor={`${boxId}-password`}
          className="block text-sm font-medium text-navy"
        >
          Password
        </label>
        <div className="mt-1.5 flex flex-col sm:flex-row gap-2">
          <input
            id={`${boxId}-password`}
            type="text"
            readOnly
            value={password}
            autoComplete="off"
            spellCheck={false}
            onFocus={(e) => e.target.select()}
            className="w-full rounded border border-gray-300 bg-white px-3 py-2 font-mono text-sm text-navy"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="rounded border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-navy hover:bg-mist transition-colors"
          >
            Copy
          </button>
        </div>
        <p aria-live="polite" className="mt-1 text-xs text-steel">
          {copyStatus}
        </p>
      </div>

      <p className="text-sm text-navy">
        Shown once. Give it to the user in person or over a private channel;
        they must change it at first sign-in.
      </p>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onDone}
          className="rounded bg-brand px-5 py-2 text-sm font-medium text-white hover:bg-brand-dark transition-colors"
        >
          Done
        </button>
      </div>
    </section>
  );
}
