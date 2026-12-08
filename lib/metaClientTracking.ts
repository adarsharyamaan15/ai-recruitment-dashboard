// Client-side helpers for Meta Pixel tracking
// Uses the globally-initialized `fbq` function injected via `next/script` in the app layout.

export type MetaEventParams = Record<string, unknown>;

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;
const IS_PRODUCTION = process.env.NODE_ENV === "production";

function getFbq(): ((...args: unknown[]) => void) | null {
  if (typeof window === "undefined") return null;
  if (!IS_PRODUCTION) return null;
  if (!PIXEL_ID) return null;
  const fbq = window.fbq;
  if (typeof fbq !== "function") return null;
  return fbq;
}

export function trackPageView(params?: MetaEventParams): void {
  trackEvent("PageView", params);
}

export function trackEvent(eventName: string, params?: MetaEventParams): void {
  const fbq = getFbq();
  if (!fbq) return;

  try {
    if (params && Object.keys(params).length > 0) {
      fbq("track", eventName, params);
    } else {
      fbq("track", eventName);
    }
  } catch (error) {
    // Never throw from analytics helpers
    if (process.env.NODE_ENV !== "production") {
       
      console.error("[MetaPixel] Failed to track event", eventName, error);
    }
  }
}

