import Image from "next/image";
import Link from "next/link";
import { company, contact, industries } from "@/content/site";
import { products } from "@/content/products";

export default function Home() {
  return (
    <main>
      <section className="relative min-h-[55vh] md:min-h-[70vh] flex items-center overflow-hidden">
        <Image
          src="/images/hero.jpg"
          alt={company.name}
          fill
          priority
          className="object-cover"
        />
        <div className="absolute inset-0 bg-navy/70" />
        <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 py-16 md:py-24">
          <h1 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold text-white max-w-3xl leading-tight">
            {company.tagline}
          </h1>
          <p className="mt-4 text-base sm:text-lg text-mist/90 max-w-2xl leading-relaxed">
            {company.intro}
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              href="/products"
              className="px-6 py-3 rounded bg-brand hover:bg-brand-dark text-white text-sm font-medium transition-colors"
            >
              Browse products
            </Link>
            <Link
              href="/contact"
              className="px-6 py-3 rounded border border-white text-white hover:bg-white hover:text-navy text-sm font-medium transition-colors"
            >
              Request a quote
            </Link>
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 grid grid-cols-1 md:grid-cols-2 gap-10 items-start">
        <div>
          <h2 className="font-heading text-2xl font-bold text-navy">
            About Azam &amp; Sons
          </h2>
          <p className="mt-4 text-steel leading-relaxed">{company.about[0]}</p>
        </div>

        <div>
          <h3 className="font-heading text-lg font-semibold text-navy">
            Standards we supply to
          </h3>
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
          <Link
            href="/about"
            className="mt-6 inline-block text-sm font-medium text-brand hover:text-brand-dark transition-colors"
          >
            Read more about us
          </Link>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 border-t border-gray-200">
        <h2 className="font-heading text-2xl sm:text-3xl font-bold text-navy">
          Our Products
        </h2>
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => (
            <Link
              key={product.slug}
              href={`/products/${product.slug}`}
              className="group border border-gray-200 rounded-lg overflow-hidden bg-white hover:border-brand hover:shadow-md transition-all flex flex-col"
            >
              {product.image && (
                <div className="relative aspect-[4/3] w-full bg-mist overflow-hidden">
                  <Image
                    src={product.image}
                    alt={product.name}
                    fill
                    className={
                      product.imageFit === "contain"
                        ? "object-contain p-4 group-hover:scale-105 transition-transform duration-300"
                        : "object-cover group-hover:scale-105 transition-transform duration-300"
                    }
                  />
                </div>
              )}
              <div className="p-5 flex-1 flex flex-col">
                <h3 className="font-heading text-xl font-semibold text-navy group-hover:text-brand transition-colors">
                  {product.name}
                </h3>
                <p className="mt-2 text-sm text-steel leading-relaxed line-clamp-3">
                  {product.supply ?? product.description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-mist">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-navy">
            Industries we serve
          </h2>
          <ul className="mt-6 flex flex-wrap gap-3">
            {industries.map((industry) => (
              <li
                key={industry}
                className="px-4 py-2 rounded-full bg-white border border-gray-200 text-sm font-medium text-navy"
              >
                {industry}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-navy text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold">
              Need a quotation?
            </h2>
            <p className="mt-2 text-mist/80 max-w-xl">{company.quoteLine}</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/contact"
              className="px-6 py-3 rounded bg-brand hover:bg-brand-dark text-white text-sm font-medium transition-colors"
            >
              Contact us
            </Link>
            <a
              href={contact.phoneHref}
              className="text-sm font-medium text-mist hover:text-white transition-colors"
            >
              {contact.phone}
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
