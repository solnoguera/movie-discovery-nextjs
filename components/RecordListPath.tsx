"use client";

// Rendered by /, /week and /search: remembers the last list seen (D13).
import { useEffect } from "react";
import { setLastListPath, type ListPath } from "@/lib/navigation";

export function RecordListPath({ path }: { path: ListPath }) {
  useEffect(() => {
    setLastListPath(path);
  }, [path]);
  return null;
}
