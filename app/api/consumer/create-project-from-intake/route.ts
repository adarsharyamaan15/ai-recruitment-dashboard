import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ensureUserUniqueId } from "@/lib/utils/unique-id";
import { trackServerIntakeLead } from "@/lib/metaServerTracking";

function parseBudgetToFloat(budget: unknown): number | null {
  if (typeof budget === "number") return budget;
  if (typeof budget === "string") {
    const digits = budget.replace(/[^\d.]/g, "");
    if (!digits) return null;
    const n = Number(digits);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const {
      title,
      description,
      startDate,
      endDate,
      budget,
      budgetInr,
      priceRange,
      deliverables,
      // Optional intake metadata (used for ClientProject mirror + matching)
      domain,
      companyStage,
      serviceType,
      primaryGoals,
      targetAudience,
      techStack,
      constraints,
      links,
      domains,
    } = body || {};

    if (!title || !description) {
      return NextResponse.json({ error: "Missing title/description" }, { status: 400 });
    }
    if (!startDate || !endDate) {
      return NextResponse.json({ error: "Missing start/end date" }, { status: 400 });
    }

    // Prevent duplicate project creation: check for existing projects with same title/description
    try {
      // First check for very recent projects (within last 2 minutes) - quick duplicate prevention
      const recentExisting = await prisma.clientProject.findFirst({
        where: {
          clientId: session.user.id,
          createdAt: {
            gte: new Date(Date.now() - 2 * 60 * 1000), // within last 2 minutes
          },
        },
        orderBy: { createdAt: "desc" },
      });
      if (recentExisting) {
        return NextResponse.json({ id: recentExisting.id }, { status: 200 });
      }

      // Also check for existing projects with the same title and description (broader duplicate prevention)
      // Check both ClientProject and Project tables to be thorough
      const titleStr = String(title).trim();
      const descStr = String(description).trim();
      
      // Check for exact matches first
      const duplicateClientProject = await prisma.clientProject.findFirst({
        where: {
          clientId: session.user.id,
          title: titleStr,
          description: descStr,
        },
        orderBy: { createdAt: "desc" },
      });
      if (duplicateClientProject) {
        // Return existing project ID instead of creating a duplicate
        return NextResponse.json({ id: duplicateClientProject.id }, { status: 200 });
      }

      // Also check for projects with same title (even if description differs slightly)
      // This prevents creating duplicates when sending the same project to multiple experts
      const duplicateByTitle = await prisma.clientProject.findFirst({
        where: {
          clientId: session.user.id,
          title: titleStr,
          createdAt: {
            gte: new Date(Date.now() - 24 * 60 * 60 * 1000), // within last 24 hours
          },
        },
        orderBy: { createdAt: "desc" },
      });
      if (duplicateByTitle) {
        // Return existing project ID instead of creating a duplicate
        return NextResponse.json({ id: duplicateByTitle.id }, { status: 200 });
      }

      // Also check the Project table for duplicates
      const duplicateProject = await prisma.project.findFirst({
        where: {
          clientId: session.user.id,
          title: titleStr,
          description: descStr,
        },
        orderBy: { createdAt: "desc" },
      });
      if (duplicateProject) {
        // Check if there's a corresponding ClientProject for this Project
        const correspondingClientProject = await prisma.clientProject.findFirst({
          where: {
            clientId: session.user.id,
            title: titleStr,
          },
          orderBy: { createdAt: "desc" },
        });
        if (correspondingClientProject) {
          return NextResponse.json({ id: correspondingClientProject.id }, { status: 200 });
        }
        // If no ClientProject exists, we'll still create one but link it to the existing Project
        // This prevents creating duplicate Projects
      }
    } catch (error) {
      console.error('Error checking for duplicate projects:', error);
      // Continue with project creation if duplicate check fails
    }

    // Determine numeric budget from step-4 inputs
    const budgetFloat =
      parseBudgetToFloat(budget) ??
      parseBudgetToFloat(budgetInr) ??
      parseBudgetToFloat(priceRange);

    // Make budget optional; default to 0 if not provided
    const safeBudget = budgetFloat ?? 0;

    // Ensure user has unique ID
    const clientUniqueId = await ensureUserUniqueId(session.user.id);
    
    // Create the Project (providerId is optional)
    const project = await prisma.project.create({
      data: {
        title: String(title),
        description: String(description),
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        budget: safeBudget,
        clientId: session.user.id,
        providerId: session.user.id,
        clientUniqueId,
        expertUniqueId: clientUniqueId, // Same user is both client and provider in this case
      },
    });

    // Optionally create deliverables (strings or objects)
    try {
      if (Array.isArray(deliverables) && deliverables.length > 0) {
        let order = 1;
        // Use 90% of budget for deliverables since 10% is already taken as security deposit
        const remainingBudget = safeBudget * 0.9;
        const count = deliverables.filter((d: any) => {
          if (typeof d === "string") return d.trim().length > 0;
          if (d && typeof d === "object") return String(d.title || d.description || "").trim().length > 0;
          return false;
        }).length;
        const eachAmount = count > 0 ? Math.floor((remainingBudget * 100) / count) / 100 : 0;
        
        const records = deliverables
          .map((d: any) => {
            if (typeof d === "string") {
              const title = d.trim();
              if (!title) return null;
              return {
                projectId: project.id,
                title,
                description: null,
                amount: eachAmount,
                order: order++,
              };
            }
            if (d && typeof d === "object") {
              const t = String(d.title || d.description || "").trim();
              if (!t) return null;
              return {
                projectId: project.id,
                title: t,
                description: d.description ? String(d.description) : null,
                amount: eachAmount,
                order: order++,
              };
            }
            return null;
          })
          .filter(Boolean) as Array<{
            projectId: string;
            title: string;
            description: string | null;
            amount: number;
            order: number;
          }>;

        if (records.length > 0) {
          await prisma.projectDeliverable.createMany({ data: records });
        }
      }
    } catch (e) {
      // Non-blocking
      console.error("Deliverable creation failed:", e);
    }

    // Mirror to ClientProject for legacy/dashboard compatibility
    try {
      // Create a user-friendly budget string (prefer provided label, else numeric)
      const budgetLabel: string | undefined =
        (typeof budget === 'string' && budget.trim() !== '' ? budget : undefined) ??
        (typeof budgetInr === 'string' && budgetInr.trim() !== '' ? `INR ${budgetInr}` : undefined) ??
        (typeof priceRange === 'string' && priceRange.trim() !== '' ? priceRange : undefined) ??
        (typeof safeBudget === 'number' && safeBudget > 0 ? `INR ${Math.round(safeBudget)}` : undefined);

      // Normalize deliverables for JSON column (array of strings/objects)
      let clientDeliverables: any = undefined;
      if (Array.isArray(deliverables)) {
        clientDeliverables = deliverables;
      } else if (typeof deliverables === 'string' && deliverables.trim() !== '') {
        clientDeliverables = deliverables
          .split('\n')
          .map((d: string) => d.trim())
          .filter((d: string) => Boolean(d));
      }

      // Avoid duplicate mirror: check for any very recent clientProject with same title
      const duplicateMirror = await prisma.clientProject.findFirst({
        where: {
          clientId: session.user.id,
          title: String(title),
          createdAt: {
            gte: new Date(Date.now() - 60 * 1000), // last 60 seconds
          },
        },
      });
      if (!duplicateMirror) {
        const normalizedDomain =
          typeof domain === "string" && domain.trim().length > 0
            ? domain.trim()
            : undefined;

        const normalizedDomains: string[] =
          Array.isArray(domains) && domains.length > 0
            ? (domains as string[]).filter((d) => typeof d === "string" && d.trim().length > 0)
            : normalizedDomain
            ? [normalizedDomain]
            : [];

        await prisma.clientProject.create({
          data: {
            clientId: session.user.id,
            title: String(title),
            // Prefer description as the short description for dashboard cards
            description: String(description),
            projectDescription: String(description),
            startDate: startDate ? new Date(startDate) : null,
            endDate: endDate ? new Date(endDate) : null,
            budget: budgetLabel || null,
            // deliverables as JSON (optional)
            deliverables: clientDeliverables,
            // Enrich with intake metadata when available
            domain: normalizedDomain || null,
            companyStage: typeof companyStage === "string" && companyStage.trim().length > 0 ? companyStage.trim() : null,
            serviceType: typeof serviceType === "string" && serviceType.trim().length > 0 ? serviceType.trim() : null,
            primaryGoals: typeof primaryGoals === "string" && primaryGoals.trim().length > 0 ? primaryGoals.trim() : null,
            targetAudience: typeof targetAudience === "string" && targetAudience.trim().length > 0 ? targetAudience.trim() : null,
            techStack: typeof techStack === "string" && techStack.trim().length > 0 ? techStack.trim() : null,
            constraints: typeof constraints === "string" && constraints.trim().length > 0 ? constraints.trim() : null,
            links: typeof links === "string" && links.trim().length > 0 ? links.trim() : null,
            // Domains array for filters / future use
            domains: normalizedDomains,
            roles: [],
          },
        });
      }
    } catch (e) {
      // Don't block on legacy mirror create
      console.error("ClientProject mirror create failed:", e);
    }

    try {
      await trackServerIntakeLead({
        email: session.user.email,
        role: session.user.role,
        projectType:
          (typeof domain === "string" && domain) ||
          (Array.isArray(domains) && domains.length > 0 ? domains[0] : undefined),
        budget: budget ?? budgetInr ?? priceRange ?? safeBudget,
        source: "intake_project_create",
      });
    } catch (trackingError) {
      console.error("Meta intake lead tracking failed:", trackingError);
    }

    return NextResponse.json({ id: project.id }, { status: 201 });
  } catch (error) {
    console.error("Error creating Project from intake:", error);
    return NextResponse.json({ error: "Failed to create project" }, { status: 500 });
  }
}

