import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "./prisma";
import { compare } from "bcryptjs";
import { Role } from "@prisma/client";
import { normalizeEmail } from "./email-validation";
import { isEmailBlacklisted } from "./email-blacklist";
import { trackServerLogin } from "./metaServerTracking";
import { DEMO_ACCOUNTS, isDemoModeEnabled, isDemoRole } from "./demo";

declare module "next-auth" {
  interface User {
    id: string;
    email: string;
    name?: string | null;
    phone?: string | null;
    role: Role;
    uniqueId?: string | null;
  }

  interface Session {
    user: User;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: Role;
    uniqueId?: string | null;
  }
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        role: { label: "Role", type: "text" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Invalid credentials");
        }

        // Normalize email and perform a case-insensitive lookup to support legacy mixed-case records
        const normalizedEmail = normalizeEmail(credentials.email);

        const user = await prisma.user.findFirst({
          where: {
            email: {
              equals: normalizedEmail,
              mode: "insensitive",
            },
          },
        });

        if (!user) {
          throw new Error("Invalid credentials");
        }

        // Check if account is locked (skip for admin accounts)
        if (user.role !== "ADMIN" && user.accountLockedUntil && user.accountLockedUntil > new Date()) {
          const lockTimeRemaining = Math.ceil((user.accountLockedUntil.getTime() - new Date().getTime()) / (1000 * 60));
          throw new Error(`Account locked due to multiple failed login attempts. Please try again in ${lockTimeRemaining} minutes or reset your password.`);
        }

        const isPasswordValid = await compare(credentials.password, user.password);

        if (!isPasswordValid) {
          // Skip account locking logic for admin accounts
          if (user.role !== "ADMIN") {
            // Increment failed login attempts
            const newFailedAttempts = user.failedLoginAttempts + 1;
            const shouldLockAccount = newFailedAttempts >= 3;
            
            const updateData: any = {
              failedLoginAttempts: newFailedAttempts,
              lastFailedLoginAt: new Date(),
            };

            // Lock account for 30 minutes after 3 failed attempts
            if (shouldLockAccount) {
              updateData.accountLockedUntil = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes
            }

            try {
              await prisma.user.update({
                where: { id: user.id },
                data: updateData,
              });
            } catch (err) {
              console.error("Failed to update failed login attempts", err);
            }

            if (shouldLockAccount) {
              throw new Error("Account locked due to multiple failed login attempts. Please reset your password to unlock your account.");
            } else {
              const remainingAttempts = 3 - newFailedAttempts;
              throw new Error(`Invalid credentials. ${remainingAttempts} attempt(s) remaining before account lock.`);
            }
          } else {
            // For admin accounts, just throw a generic error without locking
            throw new Error("Invalid credentials");
          }
        }

        // Block blacklisted emails for client and expert accounts (admins can still sign in)
        if (user.role !== Role.ADMIN && (await isEmailBlacklisted(user.email))) {
          throw new Error("This email is not permitted to sign in.");
        }

        // Prevent admin login through normal login route
        // Admins must use the admin login route which passes role: "ADMIN"
        if (user.role === "ADMIN" && (!credentials.role || credentials.role !== "ADMIN")) {
          throw new Error("Admin accounts cannot login through this route. ");
        }

        // Check if the user's role matches the requested role
        if (credentials.role && user.role !== credentials.role) {
          throw new Error("Invalid role");
        }

        // Reset failed login attempts and unlock account on successful login (only for non-admin accounts)
        try {
          const updateData: any = { 
            lastLoginAt: new Date(), 
            lastActiveAt: new Date(),
          };
          
          // Only reset lock-related fields for non-admin accounts
          if (user.role !== "ADMIN") {
            updateData.failedLoginAttempts = 0;
            updateData.accountLockedUntil = null;
            updateData.lastFailedLoginAt = null;
          }
          
          await prisma.user.update({
            where: { id: user.id },
            data: updateData,
          });
        } catch (err) {
          console.error("Failed to update last login timestamps", err);
        }

        try {
          await trackServerLogin({
            email: user.email,
            role: user.role,
          });
        } catch (trackingError) {
          console.error("Meta login tracking failed:", trackingError);
        }

        // Ensure user has unique ID (generate if missing)
        let uniqueId = user.uniqueId;
        if (!uniqueId) {
          const { ensureUserUniqueId } = await import('@/lib/utils/unique-id');
          try {
            uniqueId = await ensureUserUniqueId(user.id);
          } catch (err) {
            console.error('Failed to generate unique ID on login:', err);
          }
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          phone: user.phone,
          role: user.role,
          uniqueId: uniqueId || null,
        };
      },
    }),
    // Passwordless sign-in for the seeded demo accounts. Only active when
    // NEXT_PUBLIC_DEMO_MODE=true; see lib/demo.ts.
    CredentialsProvider({
      id: "demo",
      name: "demo",
      credentials: {
        role: { label: "Role", type: "text" },
      },
      async authorize(credentials) {
        if (!isDemoModeEnabled()) {
          throw new Error("Demo accounts are disabled on this deployment.");
        }
        const demoRole = credentials?.role;
        if (!isDemoRole(demoRole)) {
          throw new Error("Unknown demo account.");
        }
        const account = DEMO_ACCOUNTS[demoRole];
        const user = await prisma.user.findUnique({ where: { email: account.email } });
        if (!user || user.role !== account.role) {
          throw new Error("Demo data is missing. Run `npm run db:seed` first.");
        }

        let uniqueId = user.uniqueId;
        if (!uniqueId) {
          const { ensureUserUniqueId } = await import("@/lib/utils/unique-id");
          uniqueId = await ensureUserUniqueId(user.id).catch(() => null);
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          phone: user.phone,
          role: user.role,
          uniqueId: uniqueId || null,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.uniqueId = user.uniqueId;
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id;
        session.user.role = token.role;
        session.user.uniqueId = token.uniqueId as string | null | undefined;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  secret: process.env.NEXTAUTH_SECRET,
}; 