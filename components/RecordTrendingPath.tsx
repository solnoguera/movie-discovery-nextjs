"use client";

// Rendered by / and /week: remembers which trending tab was seen last (D13).
import { useEffect } from "react";
import { setLastTrendingPath, type TrendingPath } from "@/lib/navigation";

export function RecordTrendingPath({ path }: { path: TrendingPath }) {
  useEffect(() => {
    setLastTrendingPath(path);
  }, [path]);
  return null;
}
