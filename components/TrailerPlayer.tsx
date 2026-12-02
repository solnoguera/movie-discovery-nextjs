"use client";

// Thumbnail first, iframe only on click (DESIGN.md §6): no YouTube JS or
// cookies until the visitor asks for the video. Without JS it's a link to
// youtube.com (D13).
import Image from "next/image";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import type { Trailer } from "@/lib/tmdb/types";

export function TrailerPlayer({
  trailer,
  movieTitle,
}: {
  trailer: Trailer;
  movieTitle: string;
}) {
  const [playing, setPlaying] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // The link that had focus unmounts when the iframe replaces it: move focus
  // to the player so keyboard users can pause it without tabbing from the top.
  useEffect(() => {
    if (playing) iframeRef.current?.focus();
  }, [playing]);
  const key = encodeURIComponent(trailer.youtubeKey);
  const label = trailer.type === "Teaser" ? "Watch teaser" : "Watch trailer";

  // A real link to YouTube, so the trailer works without JS. With JS, a plain
  // click plays it inline instead; modified clicks (new tab) keep the link.
  function onClick(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    setPlaying(true);
  }

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-surface">
      {playing ? (
        <iframe
          ref={iframeRef}
          src={`https://www.youtube-nocookie.com/embed/${key}?autoplay=1&rel=0`}
          title={`${movieTitle}: ${trailer.name || trailer.type}`}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          className="absolute inset-0 h-full w-full"
        />
      ) : (
        <a
          href={`https://www.youtube.com/watch?v=${key}`}
          aria-label={`${label}: ${movieTitle}`}
          onClick={onClick}
          className="group absolute inset-0 block h-full w-full outline-hidden focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-inset"
        >
          <Image
            src={`https://img.youtube.com/vi/${key}/hqdefault.jpg`}
            alt=""
            fill
            unoptimized
            sizes="(min-width: 1024px) 720px, 100vw"
            className="object-cover opacity-80 transition-opacity duration-300 group-hover:opacity-100"
          />
          <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
          <span className="absolute bottom-5 left-5 flex items-center gap-3 text-sm font-medium text-white">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-bg transition-transform duration-300 group-hover:scale-105">
              <svg
                viewBox="0 0 24 24"
                className="ml-0.5 h-5 w-5 fill-current"
                aria-hidden
              >
                <path d="M8 5.5v13l11-6.5-11-6.5z" />
              </svg>
            </span>
            {label}
          </span>
        </a>
      )}
    </div>
  );
}
