import type { Rating } from "@/lib/tmdb/types";

type RatingValueProps = {
  rating: Rating;
  className?: string;
  "aria-hidden"?: boolean;
};

/** Amber star + one-decimal average. Callers decide what to show for null. */
export function RatingValue({
  rating,
  className = "",
  ...rest
}: RatingValueProps) {
  return (
    <span
      {...rest}
      className={`inline-flex items-center gap-1 tabular-nums ${className}`}
    >
      <svg viewBox="0 0 20 20" className="fill-accent h-3.5 w-3.5" aria-hidden>
        <path d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.5 7.7l5.9-.9L10 1.5z" />
      </svg>
      <span className="sr-only">Rated </span>
      {rating.average.toFixed(1)}
      <span className="sr-only"> out of 10</span>
    </span>
  );
}
