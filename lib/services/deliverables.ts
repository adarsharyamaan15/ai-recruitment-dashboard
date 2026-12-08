import { prisma } from '@/lib/prisma';

export async function seedDeliverablesFromProposal(opts: {
  projectId: string;
  proposalDeliverables: Array<{ title: string; description?: string }>;
  projectBudget: number;
}) {
  const count = Math.min(5, Math.max(1, opts.proposalDeliverables.length));
  // Use 90% of budget for deliverables since 10% is already taken as security deposit
  const remainingBudget = opts.projectBudget * 0.9;
  const each = Math.floor((remainingBudget * 100) / count) / 100; // basic split, rounding down to 2 decimals
  const rows = opts.proposalDeliverables.slice(0, count).map((d, i) => ({
    projectId: opts.projectId,
    title: d.title,
    description: d.description ?? null,
    amount: each,
    order: i + 1,
  }));
  await prisma.projectDeliverable.createMany({ data: rows });
}

export async function ensureDeliverableBelongsToProject(deliverableId: string, projectId: string) {
  const d = await prisma.projectDeliverable.findUnique({ where: { id: deliverableId }, select: { projectId: true } });
  if (!d || d.projectId !== projectId) {
    throw new Error('Deliverable does not belong to the selected project');
  }
}


