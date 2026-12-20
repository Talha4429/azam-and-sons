import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function NotFound() {
  return (
    <>
      <Header />
      <main
        id="main"
        className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 py-20 w-full flex flex-col items-start justify-center"
      >
      <p className="text-sm font-semibold uppercase tracking-wider text-brand">
        404
      </p>
      <h1 className="mt-2 font-heading text-3xl sm:text-4xl font-bold text-navy">
        Page not found
      </h1>
      <p className="mt-3 text-steel max-w-md leading-relaxed">
        The page you are looking for could not be found or may have moved.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <Link
          href="/"
          className="px-6 py-3 rounded bg-brand hover:bg-brand-dark text-white text-sm font-medium transition-colors"
        >
          Back to home
        </Link>
        <Link
          href="/products"
          className="text-sm font-medium text-navy hover:text-brand transition-colors"
        >
          Browse products
        </Link>
      </div>
    </main>
      <Footer />
    </>
  );
}
