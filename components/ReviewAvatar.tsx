"use client";

// Review author avatar (6b): TMDB image, external https URL (gravatar) or
// initials. Client component so a broken external URL falls back too.
import Image from "next/image";
import { useState } from "react";
import { initials } from "@/lib/initials";
import type { ReviewAvatar as Avatar } from "@/lib/tmdb/types";
import { TmdbImage } from "./TmdbImage";

const SIZE = 40;

export function ReviewAvatar({
  avatar,
  name,
}: {
  avatar: Avatar;
  name: string;
}) {
  const [externalFailed, setExternalFailed] = useState(false);
  const fallback = (
    <span
      aria-hidden
      className="absolute inset-0 flex items-center justify-center text-xs font-medium text-zinc-300"
    >
      {initials(name)}
    </span>
  );

  return (
    <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-surface ring-1 ring-white/10">
      {avatar?.kind === "tmdb" ? (
        <TmdbImage
          src={avatar.url}
          kind="profile"
          alt=""
          size={SIZE}
          className="h-full w-full object-cover"
          fallback={fallback}
        />
      ) : avatar?.kind === "external" && !externalFailed ? (
        // External host: not optimized by Next and no remotePatterns needed.
        <Image
          src={avatar.url}
          alt=""
          width={SIZE}
          height={SIZE}
          unoptimized
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
          onError={() => setExternalFailed(true)}
        />
      ) : (
        fallback
      )}
    </div>
  );
}
