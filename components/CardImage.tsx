"use client";

import { useState } from "react";
import { thumbUrl } from "@/lib/supabase";

/**
 * Shows the small thumbnail of a photo in a card. Photos uploaded before
 * thumbnails existed have none, so it falls back to the full photo.
 */
export function CardImage({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [url, setUrl] = useState(() => thumbUrl(src));
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt={alt} loading="lazy" decoding="async" className={className} onError={() => url !== src && setUrl(src)} />
  );
}
