import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { ensureUserUniqueId } from '@/lib/utils/unique-id';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    
    // Users can only fetch their own unique ID
    if (session.user.id !== id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Ensure user has unique ID and return it
    const uniqueId = await ensureUserUniqueId(id);

    return NextResponse.json({ uniqueId });
  } catch (error) {
    console.error('Error fetching unique ID:', error);
    return NextResponse.json({ error: 'Failed to fetch unique ID' }, { status: 500 });
  }
}

