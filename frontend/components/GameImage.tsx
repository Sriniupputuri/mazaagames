import Image from "next/image";
import { canResize } from "@/lib/imageHosts";

interface Props {
  src: string;
  alt: string;
  /** How wide the picture is shown, e.g. "7rem": the browser downloads a file of about that size */
  sizes: string;
  /** In view as soon as the page opens: load it first. The others wait until they are scrolled near. */
  eager?: boolean;
  draggable?: boolean;
  className?: string;
}

/** A game's picture, filling its box: resized and converted to WebP by Next.js. */
export default function GameImage({ src, alt, sizes, eager = false, draggable, className = "" }: Props) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      unoptimized={!canResize(src)}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      draggable={draggable}
      className={`object-cover ${className}`}
    />
  );
}
