import Link from "next/link";
import { company, contact } from "@/content/site";
import { products } from "@/content/products";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto bg-navy text-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <h2 className="font-heading text-xl font-bold">{company.name}</h2>
          <p className="mt-3 text-sm text-mist/80 leading-relaxed">
            Supplier of industrial pipes, fittings, valves and flanges in Lahore
            since {company.founded}.
          </p>
        </div>

        <div>
          <h3 className="font-heading text-base font-semibold uppercase tracking-wider text-mist">
            Products
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-mist/80">
            {products.map((product) => (
              <li key={product.slug}>
                <Link
                  href={`/products/${product.slug}`}
                  className="hover:text-white transition-colors"
                >
                  {product.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-heading text-base font-semibold uppercase tracking-wider text-mist">
            Contact
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-mist/80">
            <li>{contact.address}</li>
            <li>
              <a
                href={contact.phoneHref}
                className="hover:text-white transition-colors"
              >
                Phone: {contact.phone}
              </a>
            </li>
            <li>
              <a
                href={contact.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white transition-colors"
              >
                WhatsApp: {contact.whatsapp}
              </a>
            </li>
            <li>
              <a
                href={`mailto:${contact.email}`}
                className="hover:text-white transition-colors"
              >
                {contact.email}
              </a>
            </li>
            <li>Hours: {contact.hours}</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 text-xs text-mist/70">
          &copy; {year} {company.name}. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
