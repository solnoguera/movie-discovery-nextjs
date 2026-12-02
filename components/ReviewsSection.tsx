import { REVIEWS_SHOWN } from "@/lib/tmdb/reviews";
import type { Reviews } from "@/lib/tmdb/types";
import { RatingValue } from "./RatingValue";
import { ReviewAvatar } from "./ReviewAvatar";

/** 6b: the 3 most recent reviews as plain-text excerpts. */
export function ReviewsSection({ reviews }: { reviews: Reviews }) {
  return (
    <section aria-labelledby="reviews-heading" className="mt-16">
      <h2
        id="reviews-heading"
        className="mb-6 font-display text-3xl text-zinc-50"
      >
        Reviews
      </h2>

      {reviews.items.length === 0 ? (
        <p className="text-sm text-zinc-400">No reviews yet.</p>
      ) : (
        <>
          <ul className="grid gap-6 lg:grid-cols-3">
            {reviews.items.map((review) => (
              <li key={review.id}>
                <article className="flex h-full flex-col rounded-lg bg-surface/60 p-5 ring-1 ring-white/5">
                  <header className="flex items-center gap-3">
                    <ReviewAvatar avatar={review.avatar} name={review.author} />
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-medium text-zinc-100">
                        {review.author}
                      </h3>
                      <p className="flex items-center gap-2 text-xs text-zinc-400">
                        {review.date && (
                          <time dateTime={review.createdAt}>{review.date}</time>
                        )}
                        {review.rating !== null && (
                          <RatingValue
                            rating={{ average: review.rating, count: 1 }}
                            className="text-zinc-200"
                          />
                        )}
                      </p>
                    </div>
                  </header>
                  <p className="mt-4 flex-1 text-sm leading-relaxed text-zinc-300">
                    {review.excerpt}
                  </p>
                  {review.url && (
                    <a
                      href={review.url}
                      className="mt-4 self-start text-sm font-medium text-zinc-200 underline-offset-4 outline-hidden hover:underline focus-visible:ring-2 focus-visible:ring-white/60"
                    >
                      Read more
                      <span className="sr-only">
                        {" "}
                        of {review.author}&apos;s review on TMDB
                      </span>
                    </a>
                  )}
                </article>
              </li>
            ))}
          </ul>
          {reviews.total > REVIEWS_SHOWN && (
            <a
              href={reviews.allUrl}
              className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-zinc-200 underline-offset-4 outline-hidden hover:underline focus-visible:ring-2 focus-visible:ring-white/60"
            >
              See all {reviews.total} reviews on TMDB <span aria-hidden>→</span>
            </a>
          )}
        </>
      )}
    </section>
  );
}
