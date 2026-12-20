import type { Metadata } from "next";
import Link from "next/link";
import { company, services } from "@/content/site";

export const metadata: Metadata = {
  title: "Services",
  description: company.intro,
};

export default function ServicesPage() {
  return (
    <main id="main" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 w-full">
      <h1 className="font-heading text-3xl sm:text-4xl font-bold text-navy">
        Our Services
      </h1>
      <p className="mt-3 text-steel max-w-2xl leading-relaxed">
        {company.intro}
      </p>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
        {services.map((service) => (
          <div
            key={service.name}
            className="rounded-lg border border-gray-200 bg-white p-6 sm:p-8"
          >
            <h2 className="font-heading text-2xl font-semibold text-navy">
              {service.name}
            </h2>
            <p className="mt-3 text-sm text-steel leading-relaxed">
              {service.description ||
                "Contact us to discuss your requirements."}
            </p>
          </div>
        ))}
      </div>

      <section className="mt-14 rounded-lg bg-navy text-white p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
        <div>
          <h2 className="font-heading text-2xl font-bold">Need a quotation?</h2>
          <p className="mt-2 text-sm text-mist/80 max-w-xl">
            {company.quoteLine}
          </p>
        </div>
        <Link
          href="/contact"
          className="px-6 py-3 rounded bg-brand hover:bg-brand-dark text-white text-sm font-medium transition-colors self-start sm:self-auto"
        >
          Contact us
        </Link>
      </section>
    </main>
  );
}
