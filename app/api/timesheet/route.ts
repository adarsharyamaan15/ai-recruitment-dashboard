import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// POST: Create a new timesheet
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const data = await req.json();
  // Validate required fields
  if (!data.providerId || !data.clientId || !data.blocks || !data.status) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }
  try {
    const timesheet = await prisma.timesheet.create({
      data: {
        providerId: data.providerId,
        clientId: data.clientId,
        projectId: data.projectId || null,
        blocks: data.blocks,
        status: data.status,
      },
    });
    return NextResponse.json(timesheet, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to create timesheet' }, { status: 500 });
  }
}

// GET: List timesheets for current user (as provider or client)
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const userId = session.user.id;
  try {
    const timesheets = await prisma.timesheet.findMany({
      where: {
        OR: [
          { providerId: userId },
          { clientId: userId },
        ],
      },
      include: {
        client: { select: { id: true, name: true, email: true } },
        provider: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(timesheets);
  } catch (err) {
    return NextResponse.json({ error: 'Failed to fetch timesheets' }, { status: 500 });
  }
}

// PATCH: Update timesheet status
export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const data = await req.json();
  if (!data.id || !data.status) {
    return NextResponse.json({ error: 'Missing id or status' }, { status: 400 });
  }
  try {
    const updated = await prisma.timesheet.update({
      where: { id: data.id },
      data: { status: data.status },
    });
    return NextResponse.json(updated);
  } catch (err) {
    return NextResponse.json({ error: 'Failed to update timesheet' }, { status: 500 });
  }
} 