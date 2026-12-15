import type { Metadata } from "next";
import InquiryForm from "@/components/InquiryForm";
import TeamTabs from "@/components/TeamTabs";
import { company, contact, team, teamIntro } from "@/content/site";
import { products } from "@/content/products";

export const metadata: Metadata = {
  title: "Contact",
  description: company.quoteLine,
};

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const productParam =
    typeof params.product === "string" ? params.product : undefined;
  const matchedProduct = products.find(
    (item) => item.slug === productParam
  )?.slug;

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    contact.address
  )}`;

  return (
    <main id="main" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 w-full">
      <h1 className="font-heading text-3xl sm:text-4xl font-bold text-navy">
        Contact Us
      </h1>
      <p className="mt-3 text-steel max-w-2xl leading-relaxed">
        {company.quoteLine}
      </p>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-14 items-start">
        <div className="space-y-6 rounded-lg bg-mist p-6 sm:p-8 border border-gray-200">
          <div>
            <h2 className="font-heading text-lg font-semibold text-navy">
              Address
            </h2>
            <p className="mt-1 text-sm text-steel leading-relaxed">
              {contact.address}
            </p>
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-block text-sm font-medium text-brand hover:text-brand-dark transition-colors"
            >
              Open in Google Maps
            </a>
          </div>

          <div>
            <h2 className="font-heading text-lg font-semibold text-navy">
              Phone
            </h2>
            <a
              href={contact.phoneHref}
              className="mt-1 inline-block text-sm text-steel hover:text-brand transition-colors"
            >
              {contact.phone}
            </a>
          </div>

          <div>
            <h2 className="font-heading text-lg font-semibold text-navy">
              WhatsApp
            </h2>
            <a
              href={contact.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-block text-sm text-steel hover:text-brand transition-colors"
            >
              {contact.whatsapp}
            </a>
          </div>

          <div>
            <h2 className="font-heading text-lg font-semibold text-navy">
              Email
            </h2>
            <a
              href={`mailto:${contact.email}`}
              className="mt-1 inline-block text-sm text-steel hover:text-brand transition-colors"
            >
              {contact.email}
            </a>
          </div>

          <div>
            <h2 className="font-heading text-lg font-semibold text-navy">
              Business Hours
            </h2>
            <p className="mt-1 text-sm text-steel">{contact.hours}</p>
          </div>
        </div>

        <InquiryForm defaultProduct={matchedProduct} />
      </div>

      <section className="mt-16 pt-12 border-t border-gray-200">
        <h2 className="font-heading text-2xl sm:text-3xl font-bold text-navy">
          Our team
        </h2>
        <p className="mt-3 text-steel max-w-2xl leading-relaxed">
          {teamIntro}
        </p>
        <TeamTabs team={team} />
      </section>
    </main>
  );
}
