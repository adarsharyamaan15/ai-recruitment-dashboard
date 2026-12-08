import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if ((session.user as any).role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden - Admin access required" }, { status: 403 });
    }

    const leads = await prisma.demoLead.findMany({
      orderBy: { createdAt: "desc" },
    });
    
    console.log(`Fetched ${leads.length} demo leads`);
    return NextResponse.json({ leads });
  } catch (error) {
    console.error("Error fetching demo leads:", error);
    return NextResponse.json({ error: "Failed to fetch demo leads" }, { status: 500 });
  }
} 