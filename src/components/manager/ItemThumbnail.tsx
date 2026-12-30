import { sameText } from "@/lib/manager/format";
import type { LineItemRef } from "@/lib/manager/types";

const SIZES = {
  xs: "h-5 w-5",
  sm: "h-8 w-8",
  md: "h-10 w-10",
  lg: "h-32 w-32",
};

export default function ItemThumbnail({
  url,
  alt = "",
  size = "sm",
}: {
  url: string | null | undefined;
  alt?: string;
  size?: keyof typeof SIZES;
}) {
  const box = `${SIZES[size]} shrink-0 rounded border border-gray-200`;
  if (!url) {
    return <span aria-hidden="true" className={`${box} inline-block bg-mist`} />;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={alt}
      loading="lazy"
      className={`${box} bg-white object-cover`}
    />
  );
}

export function LineItemName({
  item,
  description,
}: {
  item?: LineItemRef | null;
  description: string;
}) {
  if (!item || sameText(item.name, description)) return null;
  return (
    <div className="mt-1 flex items-center gap-1.5 text-xs text-steel">
      {item.thumbnail_url && <ItemThumbnail url={item.thumbnail_url} size="xs" />}
      <span>Item: {item.name}</span>
    </div>
  );
}
