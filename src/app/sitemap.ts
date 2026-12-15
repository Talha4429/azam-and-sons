import type { MetadataRoute } from "next";
import { products } from "@/content/products";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = (
    process.env.SITE_URL ?? "http://localhost:3000"
  ).replace(/\/+$/, "");

  const staticRoutes = ["", "/about", "/services", "/contact", "/products"].map(
    (route) => ({
      url: `${baseUrl}${route}`,
    })
  );

  const productRoutes = products.map((product) => ({
    url: `${baseUrl}/products/${product.slug}`,
  }));

  return [...staticRoutes, ...productRoutes];
}
