import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const { name, email, phone, type } = await request.json();
    if (!type || (type !== 'client' && type !== 'expert')) {
      return NextResponse.json({ error: 'Invalid type' }, { status: 400 });
    }
    const lead = await prisma.demoLead.create({
      data: {
        name: name || null,
        email: email || null,
        phone: phone || null,
        type,
      },
    });
    return NextResponse.json({ lead });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to save lead' }, { status: 500 });
  }
} 