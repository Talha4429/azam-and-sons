"use client";

import { useState } from "react";
import Link from "next/link";
import { products } from "@/content/products";

export default function MobileMenu() {
  const [open, setOpen] = useState(false);

  const closeMenu = () => setOpen(false);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="px-3 py-1.5 text-sm font-medium text-navy border border-gray-300 rounded hover:bg-mist transition-colors"
      >
        {open ? "Close" : "Menu"}
      </button>

      {open && (
        <nav className="absolute inset-x-0 top-full bg-white border-b border-gray-200 shadow-md px-4 py-4">
          <ul className="flex flex-col gap-3 text-sm font-medium text-navy">
            <li>
              <Link
                href="/"
                onClick={closeMenu}
                className="block py-1 hover:text-brand"
              >
                Home
              </Link>
            </li>
            <li>
              <Link
                href="/about"
                onClick={closeMenu}
                className="block py-1 hover:text-brand"
              >
                About
              </Link>
            </li>
            <li>
              <Link
                href="/products"
                onClick={closeMenu}
                className="block py-1 hover:text-brand"
              >
                Products
              </Link>
              <ul className="mt-1 pl-4 flex flex-col gap-1.5 border-l border-gray-200 text-steel font-normal">
                {products.map((product) => (
                  <li key={product.slug}>
                    <Link
                      href={`/products/${product.slug}`}
                      onClick={closeMenu}
                      className="block py-0.5 hover:text-brand"
                    >
                      {product.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
            <li>
              <Link
                href="/services"
                onClick={closeMenu}
                className="block py-1 hover:text-brand"
              >
                Services
              </Link>
            </li>
            <li>
              <Link
                href="/contact"
                onClick={closeMenu}
                className="block py-1 hover:text-brand"
              >
                Contact
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </div>
  );
}
