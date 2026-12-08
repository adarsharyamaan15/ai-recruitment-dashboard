"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";

/**
 * Ensures that when users navigate with the browser back/forward buttons
 * into dashboard routes, we trigger a fresh data refresh. This helps avoid
 * stale "Loading your dashboard..." states that can appear when React
 * restores a cached tree without re-running server data fetching.
 */
export default function BackNavigationRefresher() {
  const router = useRouter();
  const pathname = usePathname() ?? "";
  const pendingPopStateRef = useRef(false);

  // Track when a back/forward navigation happens
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handlePopState = () => {
      pendingPopStateRef.current = true;
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  // After the router has applied the new pathname from a popstate navigation,
  // force a full reload when landing on "/", and refresh dashboard routes to
  // ensure we don't show stale UI when navigating back/forward.
  useEffect(() => {
    if (!pendingPopStateRef.current) return;

    pendingPopStateRef.current = false;

    if (typeof window !== "undefined" && pathname === "/") {
      window.location.reload();
    } else if (
      pathname.startsWith("/consumer-dashboard") ||
      pathname.startsWith("/provider-dashboard")
    ) {
      router.refresh();
    }
  }, [pathname, router]);

  // When a page is restored from the browser back/forward cache (bfcache),
  // force a full reload so we don't show stale markup from previous builds
  // (such as the legacy dashboard loader) layered above the current app.
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        window.location.reload();
      }
    };

    window.addEventListener("pageshow", handlePageShow);
    return () => {
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, [pathname]);

  // Detect and aggressively hide any legacy "Loading your dashboard..." UI
  // that might still be present in the DOM (from old markup or cached HTML),
  // and keep watching for it in case it's injected later (e.g. extensions).
  useEffect(() => {
    if (typeof document === "undefined") return;
    const phrase = "Loading your dashboard";
    const subPhrase = "Preparing your workspace";
    const body = document.body;
    if (!body) return;

    const scanAndClean = (source: "initial" | "mutation") => {
      const bodyText = body.innerText || "";
      const found = bodyText.includes(phrase) || bodyText.includes(subPhrase);

      let removedCount = 0;
      const matchedSnippets: string[] = [];

      if (found) {
        // If we're on the landing page and legacy loader text is present,
        // force a one-time hard reload (equivalent to manual reload) to
        // completely clear any stale markup from previous navigations.
        if (typeof window !== "undefined" && pathname === "/") {
          try {
            const reloadKey = "ard_legacy_loader_reloaded";
            const hasReloaded = window.sessionStorage.getItem(reloadKey) === "1";
            if (!hasReloaded) {
              window.sessionStorage.setItem(reloadKey, "1");
              window.location.reload();
              return;
            }
          } catch {
            // Ignore sessionStorage errors and fall back to cleaning.
          }
        }

        // Walk the DOM and hide any element whose visible text includes
        // the legacy phrases, so the stale loader can't overlay the page.
        const walker = document.createTreeWalker(
          body,
          NodeFilter.SHOW_ELEMENT,
          null
        );

        while (walker.nextNode()) {
          const el = walker.currentNode as HTMLElement;
          const text = (el.innerText || "").trim();
          if (!text) continue;
          if (text.includes(phrase) || text.includes(subPhrase)) {
            el.style.display = "none";
            removedCount += 1;
            matchedSnippets.push(text.slice(0, 120));
          }
        }

        if (removedCount > 0) {
        }
      } else {
      }
    };

    // Initial scan on mount / path change
    scanAndClean("initial");

    // Watch for later injections while we stay on this pathname
    const observer = new MutationObserver(() => {
      scanAndClean("mutation");
    });
    observer.observe(body, { childList: true, subtree: true });

    return () => observer.disconnect();
  }, [pathname]);

  return null;
}


