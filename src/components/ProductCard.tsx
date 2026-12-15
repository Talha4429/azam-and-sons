import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/content/products";

export default function ProductCard({ product }: { product: Product }) {
  return (
    <Link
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
  );
}
