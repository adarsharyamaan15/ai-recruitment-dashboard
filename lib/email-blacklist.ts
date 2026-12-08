import { prisma } from "@/lib/prisma";
import { normalizeEmail } from "@/lib/email-validation";

/**
 * Returns true if the normalized email appears on the admin email blacklist.
 */
export async function isEmailBlacklisted(rawEmail: string): Promise<boolean> {
  const email = normalizeEmail(rawEmail);
  if (!email) return false;
  const entry = await prisma.emailBlacklist.findUnique({
    where: { email },
    select: { id: true },
  });
  return entry !== null;
}
