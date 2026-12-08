import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    // Check if user is authenticated and is admin
    const session = await getServerSession(authOptions);
    if (!session?.user?.email || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const scope = searchParams.get('scope') || 'all';
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const expertise = searchParams.get('expertise') || 'all';

    // Build where clause based on scope, date, and expertise filters
    let whereClause: any = {};

    if (scope !== 'all') {
      whereClause.status = scope.toUpperCase();
    }

    if (startDate || endDate) {
      whereClause.createdAt = {};
      if (startDate) {
        whereClause.createdAt.gte = new Date(startDate);
      }
      if (endDate) {
        whereClause.createdAt.lte = new Date(endDate + 'T23:59:59.999Z');
      }
    }

    // Filter by core capability / expertise (must match admin dashboard filter logic)
    if (expertise !== 'all') {
      const capabilityValues: string[] = (() => {
        const e = expertise.toLowerCase();
        switch (e) {
          case 'tech':
          case 'technology':
            return ['technology', 'tech'];
          case 'strategy':
            return ['strategy'];
          case 'marketing':
            return ['marketing'];
          case 'finance':
          case 'finances':
            return ['finance', 'finances'];
          case 'creative':
            return ['creative'];
          case 'entrepreneurship':
            return ['entrepreneurship'];
          default:
            return [];
        }
      })();
      if (capabilityValues.length > 0) {
        whereClause.OR = capabilityValues.map((cap) => ({
          coreCapability: { equals: cap, mode: 'insensitive' as const },
        }));
      }
    }

    // Fetch providers with related data (no availability, CV, or binary fields for CSV)
    const providers = await prisma.providerProfile.findMany({
      where: whereClause,
      include: {
        user: {
          select: {
            email: true,
            name: true,
            phone: true,
            createdAt: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // Helper to safely serialize values for CSV (handles quotes, commas, newlines)
    const toCsvValue = (value: string | number | boolean | null | undefined) => {
      if (value === null || value === undefined) return '""';
      const str = String(value);
      const escaped = str.replace(/"/g, '""');
      return `"${escaped}"`;
    };

    // Only output plain text; strip binary, raw JSON, and non-printable characters
    const toSimpleString = (value: unknown): string => {
      if (value === null || value === undefined) return '';
      if (typeof value === 'boolean') return value ? 'Yes' : 'No';
      if (typeof value === 'number') return String(value);
      if (typeof value === 'string') {
        return value.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '').trim();
      }
      return '';
    };

    const formatList = (value: unknown): string => {
      if (Array.isArray(value)) {
        return value
          .map(item => toSimpleString(item).trim())
          .filter(Boolean)
          .join('; ');
      }
      return toSimpleString(value);
    };

    const formatKeyValuePairs = (value: unknown): string => {
      if (!value || typeof value !== 'object' || Array.isArray(value)) return '';
      const entries = Object.entries(value as Record<string, unknown>);
      return entries
        .map(([key, val]) => {
          if (Array.isArray(val)) {
            const list = formatList(val);
            return list ? `${key}: ${list}` : '';
          }
          if (val && typeof val === 'object') {
            const inner = Object.entries(val as Record<string, unknown>)
              .map(([innerKey, innerVal]) => {
                const innerStr = toSimpleString(innerVal);
                return innerStr ? `${innerKey}=${innerStr}` : '';
              })
              .filter(Boolean)
              .join(', ');
            return inner ? `${key}: ${inner}` : '';
          }
          const str = toSimpleString(val);
          return str ? `${key}: ${str}` : '';
        })
        .filter(Boolean)
        .join('; ');
    };

    // Format array of objects as readable text only (no raw JSON)
    const formatArrayOfObjects = (value: unknown): string => {
      if (!Array.isArray(value)) return '';
      return value
        .map(item => {
          if (!item || typeof item !== 'object' || Array.isArray(item)) return '';
          const parts = Object.entries(item as Record<string, unknown>)
            .map(([key, val]) => {
              if (val === null || val === undefined) return '';
              if (typeof val === 'object' && !Array.isArray(val)) return ''; // skip nested objects
              const str = Array.isArray(val) ? formatList(val) : toSimpleString(val);
              return str ? `${key}: ${str}` : '';
            })
            .filter(Boolean);
          return parts.join(', ');
        })
        .filter(Boolean)
        .join(' | ');
    };

    const formatCollection = (value: unknown): string => {
      const asObjects = formatArrayOfObjects(value);
      if (asObjects) return asObjects;
      const asPairs = formatKeyValuePairs(value);
      if (asPairs) return asPairs;
      return formatList(value);
    };

    const formatSocials = (value: unknown) => {
      const socials = Array.isArray(value) ? value : [];
      const normalized = socials
        .map(item => (item && typeof item === 'object' ? (item as Record<string, unknown>) : null))
        .filter(Boolean) as Record<string, unknown>[];

      const entries = normalized
        .map(item => {
          const platform = toSimpleString(item.platform).toLowerCase();
          const url = toSimpleString(item.url) || toSimpleString(item.custom);
          return { platform, url };
        })
        .filter(item => item.platform || item.url);

      const getUrlsFor = (names: string[]) =>
        entries
          .filter(entry => names.includes(entry.platform))
          .map(entry => entry.url)
          .filter(Boolean)
          .join('; ');

      const linkedin = getUrlsFor(['linkedin']);
      const twitter = getUrlsFor(['twitter', 'x', 'x (twitter)']);
      const website = getUrlsFor(['website', 'portfolio', 'site', 'personal']);

      const other = entries
        .filter(entry => !['linkedin', 'twitter', 'x', 'x (twitter)', 'website', 'portfolio', 'site', 'personal'].includes(entry.platform))
        .map(entry => (entry.platform ? `${entry.platform}: ${entry.url}` : entry.url))
        .filter(Boolean)
        .join('; ');

      return { linkedin, twitter, website, other };
    };

    // Education: first entry fields + full summary (plain text only)
    const getEducationFirst = (value: unknown): Record<string, string> => {
      const empty = { degree: '', institution: '', fieldOfStudy: '', graduationYear: '' };
      if (!Array.isArray(value) || value.length === 0) return empty;
      const first = value[0];
      if (!first || typeof first !== 'object' || Array.isArray(first)) return empty;
      const o = first as Record<string, unknown>;
      return {
        degree: toSimpleString(o.degree ?? o.degreeName ?? ''),
        institution: toSimpleString(o.institution ?? o.school ?? o.college ?? ''),
        fieldOfStudy: toSimpleString(o.field ?? o.fieldOfStudy ?? o.major ?? ''),
        graduationYear: toSimpleString(o.graduationYear ?? o.endYear ?? o.year ?? o.end ?? ''),
      };
    };

    const formatEducationalBackground = (value: unknown): string => {
      if (!Array.isArray(value) || value.length === 0) return '';
      return value
        .map((item: unknown) => {
          if (!item || typeof item !== 'object' || Array.isArray(item)) return '';
          const o = item as Record<string, unknown>;
          const degree = toSimpleString(o.degree ?? o.degreeName ?? '');
          const institution = toSimpleString(o.institution ?? o.school ?? o.college ?? '');
          const field = toSimpleString(o.field ?? o.fieldOfStudy ?? o.major ?? '');
          const year = toSimpleString(o.graduationYear ?? o.endYear ?? o.year ?? o.end ?? '');
          const parts = [degree, institution, field, year].filter(Boolean);
          return parts.join(', ');
        })
        .filter(Boolean)
        .join(' | ');
    };

    // Work Experience: all entries as array of { company, position, startDate, endDate, description }
    const getExperienceEntries = (value: unknown): Array<Record<string, string>> => {
      if (!Array.isArray(value) || value.length === 0) {
        return [];
      }
      const entries: Array<Record<string, string>> = [];
      for (const item of value) {
        if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
        const o = item as Record<string, unknown>;
        entries.push({
          company: toSimpleString(o.company ?? o.org ?? o.employer ?? ''),
          position: toSimpleString(o.position ?? o.role ?? o.title ?? ''),
          startDate: toSimpleString(o.startDate ?? o.start ?? ''),
          endDate: toSimpleString(o.endDate ?? o.end ?? ''),
          description: toSimpleString(o.description ?? o.details ?? ''),
        });
      }
      return entries;
    };

    // Find maximum number of experience entries across all providers (limit to 10 for CSV readability)
    const maxExperienceEntries = Math.min(
      10,
      Math.max(
        1,
        ...providers.map((p) => {
          const entries = getExperienceEntries(p.experience);
          return entries.length;
        })
      )
    );

    // CSV headers aligned with current expert vetting form (no CV, profile image, or availability)
    const headers = [
      // Identifiers
      'Name',
      'Email',
      'Phone',
      'User Created Date',
      'Provider ID',
      'User ID',
      'Status',
      'Is Approved',

      // Basic profile
      'Bio',
      'Expertise',
      'Location',

      // Education & experience
      'Years of Experience',
      'Educational Background',
      'Degree',
      'Institution',
      'Field of Study',
      'Graduation Year',

      // Step 1 – Domain expertise
      'Core Capability',
      'Sub-Specialities',
      'Industry Expertise',
      'Positioning Statement',

      // Step 2 – Consulting style
      'Tone Preference',
      'Advisory Types',
      'Languages',

      // Step 3 – Engagement (no CV, no availability)
      'General Availability',
      'Time Commitment',
      'Engagement Type',
      'Rate Min',
      'Rate Max',
      'Rate Currency',
      'Travel Willingness',
      'Mobile Number',
      'LinkedIn URL',
      'Twitter/X URL',
      'Website URL',
      'Other Social Links',

      // Step 4 – Career journey (multiple companies as columns)
      ...Array.from({ length: maxExperienceEntries }, (_, i) => [
        `Company ${i + 1}`,
        `Position ${i + 1}`,
        `Start Date ${i + 1}`,
        `End Date ${i + 1}`,
        `Description ${i + 1}`,
      ]).flat(),
      'Project Details',
      'NDA Accepted',
      'Info Accuracy Accepted',

      // Media
      'Video URL',

      // Timestamps
      'Profile Created At',
      'Profile Updated At',
      'Vetting Step'
    ];

    // Convert data to CSV format (plain text only; no binary or raw JSON)
    const csvRows = [headers.join(',')];

    providers.forEach(provider => {
      const socials = formatSocials(provider.socials);
      const rateRange = provider.rateRange && typeof provider.rateRange === 'object' && !Array.isArray(provider.rateRange)
        ? (provider.rateRange as Record<string, unknown>)
        : null;
      const rateMin = rateRange && typeof rateRange.min === 'number' ? rateRange.min : '';
      const rateMax = rateRange && typeof rateRange.max === 'number' ? rateRange.max : '';
      const rateCurrency = rateRange ? toSimpleString(rateRange.currency) : '';

      const projectDetailsText = formatArrayOfObjects(provider.projectDetails) || formatList(provider.projectDetails);
      const educationFirst = getEducationFirst(provider.education);
      const educationalBackgroundText = formatEducationalBackground(provider.education);

      // Get all experience entries for this provider
      const experienceEntries = getExperienceEntries(provider.experience);

      // Build experience columns (Company 1, Position 1, Start Date 1, End Date 1, Description 1, Company 2, ...)
      const experienceColumns: string[] = [];
      for (let i = 0; i < maxExperienceEntries; i++) {
        const exp = experienceEntries[i] || { company: '', position: '', startDate: '', endDate: '', description: '' };
        experienceColumns.push(
          toCsvValue(exp.company),
          toCsvValue(exp.position),
          toCsvValue(exp.startDate),
          toCsvValue(exp.endDate),
          toCsvValue(exp.description)
        );
      }

      const row = [
        // Identifiers
        toCsvValue(provider.user?.name ?? ''),
        toCsvValue(provider.user?.email ?? ''),
        toCsvValue(provider.user?.phone ?? ''),
        toCsvValue(provider.user?.createdAt ? new Date(provider.user.createdAt).toISOString() : ''),

        toCsvValue(provider.id),
        toCsvValue(provider.userId),
        toCsvValue(provider.status),
        toCsvValue(provider.isApproved),

        // Basic profile
        toCsvValue(provider.bio),
        toCsvValue(provider.expertise),
        toCsvValue(provider.location),

        // Education & experience
        toCsvValue(provider.yearsOfExperience ?? ''),
        toCsvValue(educationalBackgroundText),
        toCsvValue(educationFirst.degree),
        toCsvValue(educationFirst.institution),
        toCsvValue(educationFirst.fieldOfStudy),
        toCsvValue(educationFirst.graduationYear),

        // Step 1 – Domain expertise
        toCsvValue(provider.coreCapability ?? ''),
        toCsvValue(formatList(provider.subSpecialities)),
        toCsvValue(formatList(provider.industryExpertise)),
        toCsvValue(provider.positioningStatement ?? ''),

        // Step 2 – Consulting style
        toCsvValue(provider.tonePreference ?? ''),
        toCsvValue(formatList(provider.advisoryTypes)),
        toCsvValue(formatList(provider.languages)),

        // Step 3 – Engagement
        toCsvValue(provider.generalAvailability ?? ''),
        toCsvValue(provider.timeCommitment ?? ''),
        toCsvValue(provider.engagementType ?? ''),
        toCsvValue(rateMin),
        toCsvValue(rateMax),
        toCsvValue(rateCurrency),
        toCsvValue(provider.travelWillingness ?? ''),
        toCsvValue(provider.mobileNumber ?? ''),
        toCsvValue(socials.linkedin),
        toCsvValue(socials.twitter),
        toCsvValue(socials.website),
        toCsvValue(socials.other),

        // Step 4 – Career journey (multiple companies as columns)
        ...experienceColumns,
        toCsvValue(projectDetailsText),
        toCsvValue(provider.ndaAccepted === true ? 'Yes' : 'No'),
        toCsvValue(provider.infoAccuracyAccepted === true ? 'Yes' : 'No'),

        // Media
        toCsvValue(provider.videoUrl ?? ''),

        // Timestamps
        toCsvValue(provider.createdAt.toISOString()),
        toCsvValue(provider.updatedAt.toISOString()),
        toCsvValue(provider.vettingStep ?? 0)
      ];
      csvRows.push(row.join(','));
    });

    const csvContent = csvRows.join('\n');

    // Return CSV file
    return new NextResponse(csvContent, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="providers_${scope}_${new Date().toISOString().slice(0,10)}.csv"`
      }
    });

  } catch (error) {
    console.error('Export error:', error);
    return NextResponse.json(
      { error: 'Failed to export providers data' },
      { status: 500 }
    );
  }
}
