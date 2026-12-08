import { afterEach, describe, expect, it, vi } from "vitest";
import { DEMO_ACCOUNTS, DEMO_ROLES, isDemoModeEnabled, isDemoRole } from "@/lib/demo";

describe("demo accounts", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("defines one seeded .test account per role", () => {
    expect(DEMO_ROLES).toEqual(["client", "expert", "admin"]);
    expect(DEMO_ACCOUNTS.client.role).toBe("CONSUMER");
    expect(DEMO_ACCOUNTS.expert.role).toBe("PROVIDER");
    expect(DEMO_ACCOUNTS.admin.role).toBe("ADMIN");
    for (const role of DEMO_ROLES) expect(DEMO_ACCOUNTS[role].email).toMatch(/@demo\.test$/);
  });

  it("only accepts known roles", () => {
    expect(isDemoRole("admin")).toBe(true);
    expect(isDemoRole("superuser")).toBe(false);
    expect(isDemoRole(undefined)).toBe(false);
  });

  it("is off unless NEXT_PUBLIC_DEMO_MODE is exactly 'true'", () => {
    vi.stubEnv("NEXT_PUBLIC_DEMO_MODE", undefined);
    expect(isDemoModeEnabled()).toBe(false);
    vi.stubEnv("NEXT_PUBLIC_DEMO_MODE", "1");
    expect(isDemoModeEnabled()).toBe(false);
    vi.stubEnv("NEXT_PUBLIC_DEMO_MODE", "true");
    expect(isDemoModeEnabled()).toBe(true);
  });
});
