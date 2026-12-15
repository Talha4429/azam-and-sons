import Image from "next/image";
import Link from "next/link";
import { company } from "@/content/site";
import { products } from "@/content/products";
import MobileMenu from "@/components/MobileMenu";

export default function Header() {
  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3">
          <Image
            src="/images/logo.png"
            alt={company.name}
            width={44}
            height={44}
            priority
          />
          <span className="font-heading text-xl font-bold text-navy">
            {company.name}
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-navy">
          <Link href="/" className="hover:text-brand transition-colors">
            Home
          </Link>
          <Link href="/about" className="hover:text-brand transition-colors">
            About
          </Link>
          <div className="relative group">
            <Link
              href="/products"
              className="hover:text-brand transition-colors py-2 inline-block"
            >
              Products
            </Link>
            <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 transition-opacity duration-150 absolute left-0 top-full pt-1 w-56 z-50">
              <ul className="bg-white border border-gray-200 rounded-md shadow-lg py-2">
                {products.map((product) => (
                  <li key={product.slug}>
                    <Link
                      href={`/products/${product.slug}`}
                      className="block px-4 py-2 text-sm text-navy hover:bg-mist hover:text-brand focus:bg-mist focus:text-brand focus:outline-none"
                    >
                      {product.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <Link href="/services" className="hover:text-brand transition-colors">
            Services
          </Link>
          <Link href="/contact" className="hover:text-brand transition-colors">
            Contact
          </Link>
        </nav>

        <MobileMenu />
      </div>
    </header>
  );
}
