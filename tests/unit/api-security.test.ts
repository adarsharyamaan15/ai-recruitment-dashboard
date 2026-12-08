import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getServerSession = vi.fn();

vi.mock("next-auth", () => ({ getServerSession: (...args: unknown[]) => getServerSession(...args) }));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));

describe("requireAdmin / requireAdminOrCron", () => {
  beforeEach(() => getServerSession.mockReset());
  afterEach(() => vi.unstubAllEnvs());

  it("rejects anonymous and non-admin users", async () => {
    const { requireAdmin } = await import("@/lib/api-auth");

    getServerSession.mockResolvedValueOnce(null);
    expect((await requireAdmin()).response?.status).toBe(401);

    getServerSession.mockResolvedValueOnce({ user: { role: "CONSUMER" } });
    expect((await requireAdmin()).response?.status).toBe(403);

    getServerSession.mockResolvedValueOnce({ user: { role: "ADMIN" } });
    expect((await requireAdmin()).response).toBeUndefined();
  });

  it("accepts the cron bearer token only when CRON_SECRET is configured", async () => {
    const { requireAdminOrCron } = await import("@/lib/api-auth");
    const withToken = (token: string) =>
      new Request("http://localhost/api/jobs/sync", { headers: { authorization: `Bearer ${token}` } });

    vi.stubEnv("CRON_SECRET", "s3cret");
    expect((await requireAdminOrCron(withToken("s3cret"))).response).toBeUndefined();

    getServerSession.mockResolvedValue(null);
    expect((await requireAdminOrCron(withToken("wrong"))).response?.status).toBe(401);

    vi.stubEnv("CRON_SECRET", undefined);
    expect((await requireAdminOrCron(withToken("undefined"))).response?.status).toBe(401);
  });
});

describe("POST /api/auth/send-code", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("fails closed in production when no email provider is configured", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("RESEND_API_KEY", undefined);
    vi.doMock("@/lib/prisma", () => ({ prisma: {} }));

    const { POST } = await import("@/app/api/auth/send-code/route");
    const response = await POST(
      new Request("http://localhost/api/auth/send-code", {
        method: "POST",
        body: JSON.stringify({ email: "someone@example.com" }),
      })
    );

    expect(response.status).toBe(503);
    const body = await response.json();
    expect(body).not.toHaveProperty("code");
  });
});
