import type { Metadata } from "next";
import ProductCard from "@/components/ProductCard";
import { company } from "@/content/site";
import { products } from "@/content/products";

export const metadata: Metadata = {
  title: "Products",
  description: company.about[2],
};

export default function ProductsPage() {
  return (
    <main id="main" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 w-full">
      <h1 className="font-heading text-3xl sm:text-4xl font-bold text-navy">
        Products
      </h1>
      <p className="mt-3 text-steel max-w-2xl leading-relaxed">
        {company.about[2]}
      </p>

      <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {products.map((product) => (
          <ProductCard key={product.slug} product={product} />
        ))}
      </div>
    </main>
  );
}
