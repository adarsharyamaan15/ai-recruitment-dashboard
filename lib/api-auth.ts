import { NextResponse } from "next/server";
import { getServerSession, type Session } from "next-auth";
import { authOptions } from "@/lib/auth";

/** Maximum wrong guesses allowed for an emailed verification code before it is invalidated. */
export const MAX_VERIFICATION_ATTEMPTS = 5;

type AdminCheck = { session: Session; response?: undefined } | { session?: undefined; response: NextResponse };

/**
 * Resolve the current session and make sure it belongs to an administrator.
 *
 * Usage:
 *   const auth = await requireAdmin();
 *   if (auth.response) return auth.response;
 */
export async function requireAdmin(): Promise<AdminCheck> {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return { response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  if (session.user.role !== "ADMIN") {
    return { response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return { session };
}

/**
 * Accept either an administrator session or a `Authorization: Bearer <CRON_SECRET>`
 * header, so scheduled jobs (e.g. Vercel Cron, GitHub Actions) can call the route.
 */
export async function requireAdminOrCron(request: Request): Promise<AdminCheck | { session?: undefined; response?: undefined }> {
  const cronSecret = process.env.CRON_SECRET;
  const header = request.headers.get("authorization");
  if (cronSecret && header === `Bearer ${cronSecret}`) {
    return {};
  }
  return requireAdmin();
}
