"use client";

// Mounted once in the root layout. Remembers the first pathname of this page
// load; any later change means there's an in-app entry to go back to.
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { markInAppNavigation } from "@/lib/navigation";

export function NavigationTracker() {
  const pathname = usePathname();
  const firstPathname = useRef(pathname);

  useEffect(() => {
    if (pathname !== firstPathname.current) markInAppNavigation();
  }, [pathname]);

  return null;
}
