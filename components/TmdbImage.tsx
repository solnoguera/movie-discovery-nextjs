"use client";

// next/image with a per-kind loader that maps the requested width to TMDB's
// pre-sized renditions (DESIGN.md §6): keeps srcset + lazy loading without
// spending Vercel image-optimization quota. Client component because function
// props (loader, onError) can't be passed from a Server Component.
import Image, { type ImageLoader } from "next/image";
import { useState, type ReactNode } from "react";
import { tmdbSizedUrl, type ImageKind } from "@/lib/tmdb/images";

const loaders: Record<ImageKind, ImageLoader> = {
  poster: ({ src, width }) => tmdbSizedUrl(src, "poster", width),
  backdrop: ({ src, width }) => tmdbSizedUrl(src, "backdrop", width),
  profile: ({ src, width }) => tmdbSizedUrl(src, "profile", width),
  logo: ({ src, width }) => tmdbSizedUrl(src, "logo", width),
};

type TmdbImageProps = {
  src: string | null;
  kind: ImageKind;
  alt: string;
  /** Required with `fill` (no `size`). */
  sizes?: string;
  className?: string;
  preload?: boolean;
  /** Fixed rendered size in px. Omit to fill the positioned parent. A fixed
   *  size gives a 1x/2x srcset instead of one entry per configured width. */
  size?: number;
  /** Replaces the default placeholder (null src or broken URL). */
  fallback?: ReactNode;
};

/** Fills its (positioned) parent. A null src or a broken URL renders the same
 *  placeholder. Pass `alt=""` when the surrounding link/heading already names it. */
export function TmdbImage({
  src,
  kind,
  alt,
  sizes,
  className,
  preload,
  size,
  fallback,
}: TmdbImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) {
    return fallback ?? <ImagePlaceholder kind={kind} label={alt} />;
  }

  return (
    <Image
      src={src}
      loader={loaders[kind]}
      alt={alt}
      {...(size ? { width: size, height: size } : { fill: true, sizes })}
      preload={preload}
      className={className}
      onError={() => setFailedSrc(src)}
    />
  );
}

/** Decorative (`alt=""`) images get a hidden placeholder, as the image would be. */
function ImagePlaceholder({ kind, label }: { kind: ImageKind; label: string }) {
  if (kind === "backdrop") {
    return <div aria-hidden className="absolute inset-0 bg-surface" />;
  }
  const a11y = label
    ? { role: "img", "aria-label": label }
    : { "aria-hidden": true };
  return (
    <div
      {...a11y}
      className="absolute inset-0 flex items-center justify-center bg-surface text-zinc-600"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-8 w-8"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        aria-hidden
      >
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4" />
      </svg>
    </div>
  );
}
