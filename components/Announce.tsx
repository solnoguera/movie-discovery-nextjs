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
    if (region) region.textContent = text;
  }, [text, regionId]);
  return null;
}
