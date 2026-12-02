"use client";

// Shares one useTransition between the search form and the results (D16):
// while a new query renders on the server, the previous results stay on
// screen, dimmed, and the form shows "Searching…". Results remain server HTML
// passed in as children, so they're visible without JS.
import {
  createContext,
  useContext,
  useTransition,
  type ReactNode,
  type TransitionStartFunction,
} from "react";

type Pending = { isPending: boolean; startTransition: TransitionStartFunction };
const PendingContext = createContext<Pending | null>(null);

export function SearchPendingProvider({ children }: { children: ReactNode }) {
  const [isPending, startTransition] = useTransition();
  return (
    <PendingContext value={{ isPending, startTransition }}>
      {children}
    </PendingContext>
  );
}

export function useSearchPending(): Pending {
  const value = useContext(PendingContext);
  if (!value)
    throw new Error(
      "useSearchPending must be used inside SearchPendingProvider",
    );
  return value;
}

/** Dims the previous results while the next query is pending. */
export function PendingArea({ children }: { children: ReactNode }) {
  const { isPending } = useSearchPending();
  return (
    <div
      aria-busy={isPending}
      className={`transition-opacity duration-200 ${isPending ? "opacity-40" : ""}`}
    >
      {children}
    </div>
  );
}
