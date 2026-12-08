import { prisma } from '@/lib/prisma';

/**
 * Generates a unique ID for a user in the format: "AB#12345"
 * - First 2 letters of the name (uppercase)
 * - Special symbol: #
 * - Sequential number (5 digits, padded with zeros)
 */
export async function generateUniqueId(name: string | null | undefined, role: 'CONSUMER' | 'PROVIDER'): Promise<string> {
  // Get first 2 letters of name, or use role-based prefix
  let prefix: string;
  if (name && name.length >= 2) {
    prefix = name.substring(0, 2).toUpperCase().replace(/[^A-Z]/g, '');
    // If name doesn't have 2 letters, pad or use role
    if (prefix.length < 2) {
      prefix = (prefix + 'X').substring(0, 2);
    }
  } else {
    // Use role-based prefix if no name
    prefix = role === 'PROVIDER' ? 'EX' : 'CL';
  }

  // Find the highest number for this prefix (case-insensitive search)
  // Query all users with this prefix pattern and find the max number
  const existingUsers = await prisma.user.findMany({
    where: {
      uniqueId: {
        not: null,
      },
    },
    select: {
      uniqueId: true,
    },
  });

  // Filter users with matching prefix and extract numbers
  const prefixUpper = prefix.toUpperCase();
  const matchingIds = existingUsers
    .map(u => u.uniqueId)
    .filter((id): id is string => {
      if (!id) return false;
      const idPrefix = id.split('#')[0]?.toUpperCase();
      return idPrefix === prefixUpper;
    })
    .map(id => {
      const match = id.match(/#(\d+)$/);
      return match ? parseInt(match[1], 10) : 0;
    });

  const nextNumber = matchingIds.length > 0 ? Math.max(...matchingIds) + 1 : 1;

  // Format: "AB#12345" (5 digits, zero-padded)
  const numberPart = nextNumber.toString().padStart(5, '0');
  return `${prefix}#${numberPart}`;
}

/**
 * Ensures a user has a unique ID, generating one if missing
 */
export async function ensureUserUniqueId(userId: string): Promise<string> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { uniqueId: true, name: true, role: true },
  });

  if (!user) {
    throw new Error('User not found');
  }

  if (user.uniqueId) {
    return user.uniqueId;
  }

  // Generate and save unique ID
  const uniqueId = await generateUniqueId(user.name, user.role as 'CONSUMER' | 'PROVIDER');
  
  await prisma.user.update({
    where: { id: userId },
    data: { uniqueId },
  });

  return uniqueId;
}

/**
 * Generates a unique payment ID in the format: "PAY-CL#12345-EX#67890-001"
 * - PAY prefix
 * - Client unique ID
 * - Expert unique ID
 * - Sequential number for payments between the same client-expert pair
 */
export async function generatePaymentUniqueId(
  clientUniqueId: string,
  expertUniqueId: string
): Promise<string> {
  // Find the highest number for this client-expert pair
  const existingPayments = await prisma.gatewayPayment.findMany({
    where: {
      clientUniqueId,
      expertUniqueId,
      paymentUniqueId: {
        not: null,
      },
    },
    select: {
      paymentUniqueId: true,
    },
    orderBy: {
      createdAt: 'desc',
    },
    take: 1,
  });

  let nextNumber = 1;
  if (existingPayments.length > 0 && existingPayments[0].paymentUniqueId) {
    const lastId = existingPayments[0].paymentUniqueId;
    // Extract the number from format "PAY-CL#12345-EX#67890-001"
    const match = lastId.match(/-(\d+)$/);
    if (match) {
      nextNumber = parseInt(match[1], 10) + 1;
    }
  }

  // Format: "PAY-CL#12345-EX#67890-001" (3 digits, zero-padded)
  const numberPart = nextNumber.toString().padStart(3, '0');
  return `PAY-${clientUniqueId}-${expertUniqueId}-${numberPart}`;
}

