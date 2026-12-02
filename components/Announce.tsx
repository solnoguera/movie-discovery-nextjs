"use client";

// Writes a status message into a live region that already exists on the page
// (#search-status, outside the Suspense boundary), so screen readers announce
// it. A live region mounted together with its text is often not announced.
import { useEffect } from "react";

export function Announce({
  text,
  regionId,
}: {
  text: string;
  regionId: string;
}) {
  useEffect(() => {
    const region = document.getElementById(regionId);
    if (!region) return;
    // Clear first so identical consecutive messages are announced again.
    region.textContent = "";
    const id = setTimeout(() => {
      region.textContent = text;
    }, 50);
    return () => clearTimeout(id);
  }, [text, regionId]);
  return null;
}
