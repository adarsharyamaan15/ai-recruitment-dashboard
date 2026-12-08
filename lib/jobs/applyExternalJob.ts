import { prisma } from "@/lib/prisma";

export function splitUserName(name: string | null | undefined): {
  firstName: string;
  lastName: string;
} {
  const trimmed = name?.trim();
  if (!trimmed) {
    return { firstName: "Applicant", lastName: "—" };
  }
  const parts = trimmed.split(/\s+/);
  const firstName = parts[0] ?? "Applicant";
  const lastName = parts.slice(1).join(" ") || firstName;
  return { firstName, lastName };
}

/**
 * Builds application payload from the signed-in user profile.
 * External jobs: save locally, then redirect to employer apply URL (no extra form).
 */
export async function getExternalApplicationFromUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      name: true,
      email: true,
      phone: true,
      providerProfile: { select: { cvUrl: true } },
    },
  });

  if (!user?.email) {
    return null;
  }

  const { firstName, lastName } = splitUserName(user.name);

  return {
    firstName,
    lastName,
    email: user.email,
    phone: user.phone,
    resumeUrl: user.providerProfile?.cvUrl ?? null,
    coverLetter: null as string | null,
    candidateData: {
      source: "session_profile",
      appliedAt: new Date().toISOString(),
    },
  };
}
