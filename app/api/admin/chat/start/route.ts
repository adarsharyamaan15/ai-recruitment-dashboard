import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const bodySchema = z.object({ userId: z.string().min(1) });

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if ((session.user as any).role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const parsed = bodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid body" }, { status: 400 });
    }
    const { userId } = parsed.data;

    const target = await prisma.user.findUnique({ where: { id: userId } });
    if (!target) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // If target is an expert (PROVIDER), create/fetch conversation with admin as client
    if ((target as any).role === "PROVIDER") {
      const clientId = session.user.id; // admin acts as client here
      const expertId = target.id;
      const conversationId = [clientId, expertId].sort().join("-");

      const existing = await prisma.conversation.findUnique({ where: { id: conversationId } });
      if (existing) {
        return NextResponse.json({ conversationId });
      }

      await prisma.conversation.create({
        data: {
          id: conversationId,
          clientId,
          expertId,
          lastMessageAt: null,
        },
      });
      return NextResponse.json({ conversationId });
    }

    // If target is a client (CONSUMER), require a proxy provider to pair with
    if ((target as any).role === "CONSUMER") {
      // Try to resolve proxy provider from env or first approved provider
      const proxyProviderId = process.env.ADMIN_PROXY_PROVIDER_ID;
      let providerIdToUse: string | null = null;

      if (proxyProviderId) {
        const provider = await prisma.user.findFirst({ where: { id: proxyProviderId, role: "PROVIDER" } });
        providerIdToUse = provider?.id ?? null;
      }

      if (!providerIdToUse) {
        const anyProvider = await prisma.user.findFirst({ where: { role: "PROVIDER" }, orderBy: { createdAt: "asc" } });
        providerIdToUse = anyProvider?.id ?? null;
      }

      if (!providerIdToUse) {
        return NextResponse.json(
          {
            error:
              "No provider available to initiate conversation with client. Set ADMIN_PROXY_PROVIDER_ID env to a provider user id.",
          },
          { status: 409 }
        );
      }

      const conversationId = [target.id, providerIdToUse].sort().join("-");
      const existing = await prisma.conversation.findUnique({ where: { id: conversationId } });
      if (!existing) {
        await prisma.conversation.create({
          data: {
            id: conversationId,
            clientId: target.id,
            expertId: providerIdToUse,
            lastMessageAt: null,
          },
        });
      }
      return NextResponse.json({ conversationId });
    }

    return NextResponse.json({ error: "Unsupported target role" }, { status: 400 });
  } catch (error) {
    console.error("Admin start chat POST error", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}


