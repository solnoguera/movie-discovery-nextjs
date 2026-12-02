import type { CastMember } from "@/lib/tmdb/types";
import { TmdbImage } from "./TmdbImage";

export function CastList({ cast }: { cast: CastMember[] }) {
  return (
    <ul className="grid grid-cols-3 gap-x-4 gap-y-6 sm:grid-cols-4 md:grid-cols-6">
      {cast.map((person) => (
        <li key={person.id}>
          <div className="bg-surface relative aspect-[2/3] overflow-hidden rounded-md">
            <TmdbImage
              src={person.profileUrl}
              kind="profile"
              alt=""
              sizes="(min-width: 768px) 150px, 30vw"
              className="object-cover"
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
