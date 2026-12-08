import { afterEach, describe, expect, it, vi } from "vitest";

describe("brand configuration", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("builds absolute URLs from NEXT_PUBLIC_APP_URL without double slashes", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://jobs.example.org/");
    const { absoluteUrl, SITE_URL } = await import("@/lib/brand");
    expect(SITE_URL).toBe("https://jobs.example.org");
    expect(absoluteUrl("/login")).toBe("https://jobs.example.org/login");
    expect(absoluteUrl("login")).toBe("https://jobs.example.org/login");
  });

  it("falls back to localhost and exposes no contact details", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", undefined);
    vi.stubEnv("NEXTAUTH_URL", undefined);
    const brand = await import("@/lib/brand");
    expect(brand.SITE_URL).toBe("http://localhost:3000");
    expect(brand.ALERTS_EMAIL).toBe("");
    expect(brand.AUTHOR.name).toBe("Adarsh Aryamaan");
    expect(brand.BRAND.issuesUrl).toMatch(/^https:\/\/github\.com\/adarsharyamaan15\//);
    expect(Object.keys(brand)).not.toContain("SUPPORT_EMAIL");
  });
});
