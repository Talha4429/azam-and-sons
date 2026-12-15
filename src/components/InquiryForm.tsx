"use client";

import { useActionState, useState } from "react";
import { products } from "@/content/products";
import { sendInquiry, type InquiryState } from "@/app/contact/actions";

const initialState: InquiryState = {
  status: "idle",
};

export default function InquiryForm({
  defaultProduct = "",
}: {
  defaultProduct?: string;
}) {
  const [state, formAction, isPending] = useActionState(
    sendInquiry,
    initialState
  );

  const [name, setName] = useState(state.values?.name ?? "");
  const [company, setCompany] = useState(state.values?.company ?? "");
  const [phone, setPhone] = useState(state.values?.phone ?? "");
  const [email, setEmail] = useState(state.values?.email ?? "");
  const [product, setProduct] = useState(
    state.values?.product ?? defaultProduct
  );
  const [message, setMessage] = useState(state.values?.message ?? "");

  if (state.status === "success") {
    return (
      <div className="rounded-lg border border-green-200 bg-green-50 p-6 text-green-900">
        <h2 className="font-heading text-xl font-semibold">Inquiry sent</h2>
        <p className="mt-2 text-sm leading-relaxed">{state.message}</p>
      </div>
    );
  }

  return (
    <form
      action={formAction}
      noValidate
      className="rounded-lg border border-gray-200 bg-white p-6 sm:p-8 space-y-5"
    >
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
      />

      {state.status === "error" && state.message && (
        <div className="rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {state.message}
        </div>
      )}

      <div>
        <label
          htmlFor="name"
          className="block text-sm font-medium text-navy"
        >
          Name *
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy focus:border-brand focus:outline-none"
        />
        {state.errors?.name && (
          <p className="mt-1 text-xs text-red-600">{state.errors.name}</p>
        )}
      </div>

      <div>
        <label
          htmlFor="company"
          className="block text-sm font-medium text-navy"
        >
          Company
        </label>
        <input
          id="company"
          name="company"
          type="text"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy focus:border-brand focus:outline-none"
        />
        {state.errors?.company && (
          <p className="mt-1 text-xs text-red-600">{state.errors.company}</p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label
            htmlFor="phone"
            className="block text-sm font-medium text-navy"
          >
            Phone *
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy focus:border-brand focus:outline-none"
          />
          {state.errors?.phone && (
            <p className="mt-1 text-xs text-red-600">{state.errors.phone}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="email"
            className="block text-sm font-medium text-navy"
          >
            Email *
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy focus:border-brand focus:outline-none"
          />
          {state.errors?.email && (
            <p className="mt-1 text-xs text-red-600">{state.errors.email}</p>
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor="product"
          className="block text-sm font-medium text-navy"
        >
          Product of interest
        </label>
        <select
          id="product"
          name="product"
          value={product}
          onChange={(e) => setProduct(e.target.value)}
          className="mt-1.5 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm text-navy focus:border-brand focus:outline-none"
        >
          {products.map((item) => (
            <option key={item.slug} value={item.slug}>
              {item.name}
            </option>
          ))}
          <option value="other">Other / not sure</option>
        </select>
        {state.errors?.product && (
          <p className="mt-1 text-xs text-red-600">{state.errors.product}</p>
        )}
      </div>

      <div>
        <label
          htmlFor="message"
          className="block text-sm font-medium text-navy"
        >
          Message *
        </label>
        <textarea
          id="message"
          name="message"
          rows={5}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="mt-1.5 w-full rounded border border-gray-300 px-3 py-2 text-sm text-navy focus:border-brand focus:outline-none"
        />
        {state.errors?.message && (
          <p className="mt-1 text-xs text-red-600">{state.errors.message}</p>
        )}
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="w-full sm:w-auto px-6 py-3 rounded bg-brand hover:bg-brand-dark disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors"
      >
        {isPending ? "Sending..." : "Send inquiry"}
      </button>
    </form>
  );
}
