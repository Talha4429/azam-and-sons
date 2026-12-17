import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProductGallery from "@/components/ProductGallery";
import { products } from "@/content/products";
import { imageNote } from "@/content/site";

export function generateStaticParams() {
  return products.map((product) => ({
    slug: product.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = products.find((item) => item.slug === slug);

  if (!product) {
    return {};
  }

  return {
    title: product.name,
    description: product.description,
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = products.find((item) => item.slug === slug);

  if (!product) {
    notFound();
  }

  const otherProducts = products.filter((item) => item.slug !== product.slug);

  return (
    <main id="main" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 w-full">
      <nav aria-label="Breadcrumb" className="text-sm text-steel">
        <Link href="/" className="hover:text-brand transition-colors">
          Home
        </Link>
        <span className="mx-2">/</span>
        <Link href="/products" className="hover:text-brand transition-colors">
          Products
        </Link>
        <span className="mx-2">/</span>
        <span className="text-navy font-medium">{product.name}</span>
      </nav>

      <h1 className="mt-4 font-heading text-3xl sm:text-4xl font-bold text-navy">
        {product.name}
      </h1>

      <div
        className={
          product.image || (product.gallery && product.gallery.length > 0)
            ? "mt-8 grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 items-start"
            : "mt-8 max-w-2xl"
        }
      >
        {product.gallery && product.gallery.length > 0 ? (
          <div>
            <ProductGallery name={product.name} images={product.gallery} />
            <p className="mt-2 text-xs text-steel">{imageNote}</p>
          </div>
        ) : (
          product.image && (
            <div className="relative aspect-[4/3] w-full rounded-lg overflow-hidden bg-mist border border-gray-200">
              <Image
                src={product.image}
                alt={product.name}
                fill
                priority
                className={
                  product.imageFit === "contain"
                    ? "object-contain p-6"
                    : "object-cover"
                }
              />
            </div>
          )
        )}

        <div>
          <p className="text-base text-steel leading-relaxed">
            {product.description}
          </p>

          {product.supply && (
            <div className="mt-6">
              <h2 className="font-heading text-lg font-semibold text-navy">
                What we supply
              </h2>
              <p className="mt-2 text-steel leading-relaxed">
                {product.supply}
              </p>
            </div>
          )}

          {product.types && product.types.length > 0 && (
            <div className="mt-6">
              <h2 className="font-heading text-lg font-semibold text-navy">
                {product.typesHeading ?? "Types"}
              </h2>
              <div className="mt-3 space-y-4">
                {product.types.map((type) => (
                  <div key={type.name}>
                    <h3 className="font-heading font-semibold text-navy">
                      {type.name}
                    </h3>
                    {type.description && (
                      <p className="mt-1 text-sm text-steel leading-relaxed">
                        {type.description}
                      </p>
                    )}
                    {type.items && type.items.length > 0 && (
                      <ul className="mt-1 list-disc pl-5 space-y-1 text-sm text-steel leading-relaxed">
                        {type.items.map((item) => (
                          <li key={item.name}>
                            <span className="font-semibold text-navy">
                              {item.name}:
                            </span>{" "}
                            {item.description}
                          </li>
                        ))}
                      </ul>
                    )}
                    {type.examples && type.examples.length > 0 && (
                      <p className="mt-1 text-sm text-steel leading-relaxed">
                        Examples: {type.examples.join(", ")}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {product.summary && product.summary.length > 0 && (
            <div className="mt-6">
              <h2 className="font-heading text-lg font-semibold text-navy">
                In short
              </h2>
              <ul className="mt-2 space-y-1 text-sm text-steel leading-relaxed">
                {product.summary.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href={`/contact?product=${product.slug}`}
              className="px-6 py-3 rounded bg-brand hover:bg-brand-dark text-white text-sm font-medium transition-colors"
            >
              Request a quote
            </Link>
            <Link
              href="/products"
              className="text-sm font-medium text-navy hover:text-brand transition-colors"
            >
              All products
            </Link>
          </div>
        </div>
      </div>

      <section className="mt-16 pt-8 border-t border-gray-200">
        <h2 className="font-heading text-lg font-semibold text-navy">
          Other products
        </h2>
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          {otherProducts.map((item) => (
            <Link
              key={item.slug}
              href={`/products/${item.slug}`}
              className="text-steel hover:text-brand transition-colors"
            >
              {item.name}
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
