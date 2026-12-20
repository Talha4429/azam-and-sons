import type { Metadata } from "next";
import Link from "next/link";
import { company, industries } from "@/content/site";

export const metadata: Metadata = {
  title: "About",
  description: company.about[0],
};

export default function AboutPage() {
  return (
    <main id="main" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 w-full">
      <h1 className="font-heading text-3xl sm:text-4xl font-bold text-navy">
        About Azam &amp; Sons
      </h1>

      <div className="mt-6 space-y-4 max-w-3xl text-steel leading-relaxed">
        {company.about.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>

      <section className="mt-12 pt-10 border-t border-gray-200">
        <h2 className="font-heading text-2xl font-bold text-navy">
          Standards we supply to
        </h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {company.standards.map((standard) => (
            <li
              key={standard}
              className="px-3 py-1.5 rounded bg-mist text-navy text-sm font-medium border border-gray-200"
            >
              {standard}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12 pt-10 border-t border-gray-200">
        <h2 className="font-heading text-2xl font-bold text-navy">
          Industries we serve
        </h2>
        <ul className="mt-4 flex flex-wrap gap-3">
          {industries.map((industry) => (
            <li
              key={industry}
              className="px-4 py-2 rounded-full bg-mist border border-gray-200 text-sm font-medium text-navy"
            >
              {industry}
            </li>
          ))}
        </ul>
      </section>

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
