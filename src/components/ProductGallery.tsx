"use client";

import { useState } from "react";
import Image from "next/image";

export default function ProductGallery({
  name,
  images,
}: {
  name: string;
  images: string[];
}) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (images.length === 0) {
    return null;
  }

  const hasMultiple = images.length > 1;

  const showPrev = () => {
    setActiveIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const showNext = () => {
    setActiveIndex((prev) => (prev + 1) % images.length);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!hasMultiple) {
      return;
    }

    if (event.key === "ArrowLeft") {
      event.preventDefault();
      showPrev();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      showNext();
    }
  };

  return (
    <div onKeyDown={handleKeyDown}>
      <div className="relative aspect-[4/3] w-full rounded-lg overflow-hidden bg-mist border border-gray-200">
        {images.map((src, index) => (
          <Image
            key={src}
            src={src}
            alt={`${name}, view ${index + 1} of ${images.length}`}
            fill
            priority={index === 0}
            loading={index === 0 ? undefined : "lazy"}
            className={`object-cover transition-opacity duration-300 ${
              index === activeIndex
                ? "opacity-100"
                : "opacity-0 pointer-events-none"
            }`}
          />
        ))}

        {hasMultiple && (
          <>
            <button
              type="button"
              onClick={showPrev}
              aria-label="Previous image"
              className="hidden sm:flex items-center justify-center absolute left-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-navy/65 hover:bg-navy/85 text-white text-xl transition-colors"
            >
              &#8249;
            </button>
            <button
              type="button"
              onClick={showNext}
              aria-label="Next image"
              className="hidden sm:flex items-center justify-center absolute right-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-navy/65 hover:bg-navy/85 text-white text-xl transition-colors"
            >
              &#8250;
            </button>
          </>
        )}
      </div>

      {hasMultiple && (
        <div className="mt-3 flex flex-wrap gap-3">
          {images.map((src, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={src}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`Show image ${index + 1} of ${images.length}`}
                aria-current={isActive ? "true" : undefined}
                className={`relative w-20 aspect-[4/3] rounded overflow-hidden border-2 bg-mist transition-colors ${
                  isActive
                    ? "border-brand"
                    : "border-gray-200 hover:border-steel"
                }`}
              >
                <Image
                  src={src}
                  alt=""
                  fill
                  loading="lazy"
                  className="object-cover"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
