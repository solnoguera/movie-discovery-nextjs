import { initials } from "@/lib/initials";
import type { CastMember } from "@/lib/tmdb/types";
import { TmdbImage } from "./TmdbImage";

export function CastList({ cast }: { cast: CastMember[] }) {
  return (
    <ul className="grid grid-cols-3 gap-x-4 gap-y-6 sm:grid-cols-4 md:grid-cols-6">
      {cast.map((person) => (
        <li key={person.id}>
          <div className="relative aspect-[2/3] overflow-hidden rounded-md bg-surface">
            <TmdbImage
              src={person.profileUrl}
              kind="profile"
              alt=""
              sizes="(min-width: 768px) 150px, 30vw"
              className="object-cover"
              fallback={<InitialsPlaceholder name={person.name} />}
            />
          </div>
          <p className="mt-2 text-sm leading-snug font-medium text-zinc-100">
            {person.name}
          </p>
          {person.character && (
            <p className="text-xs leading-snug text-zinc-400">
              {person.character}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

/** No photo (or a broken one): initials on a bg-surface circle (D13). The slot
 *  switches to the page background so the circle reads as the placeholder. */
function InitialsPlaceholder({ name }: { name: string }) {
  return (
    <div
      aria-hidden
      className="absolute inset-0 flex items-center justify-center bg-bg ring-1 ring-white/5 ring-inset"
    >
      <span className="flex aspect-square w-3/5 items-center justify-center rounded-full bg-surface font-display text-3xl text-zinc-400 sm:text-4xl">
        {initials(name)}
      </span>
    </div>
  );
}
