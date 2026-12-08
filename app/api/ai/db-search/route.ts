import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type CompactProvider = {
  id: string;
  name: string | null;
  coreCapability: string | null;
  mainDomain: string | null;
  subSpecialities: string[] | null;
  industryExpertise: string[] | null;
  expertise: string | null;
  positioningStatement: string | null;
  bio: string | null;
};

type QueryIntent = {
  skills: string[];
  domains: string[];
  industries: string[];
  experienceLevel: "junior" | "mid" | "senior" | "lead" | "expert" | null;
  minYears: number | null;
};

type RankedId = {
  id: string;
  score: number;
};

type SearchMeta = {
  mode: "ai" | "keyword";
  threshold: number;
  averageScore: number | null;
  maxScore: number | null;
  hadHighConfidenceMatches: boolean;
  intent: QueryIntent;
};

const CONFIDENCE_THRESHOLD = 60;

function compactText(text: string | null, maxLen = 220): string {
  if (!text) return "";
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > maxLen ? `${t.slice(0, maxLen)}…` : t;
}

function normalizeQuery(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(query: string): string[] {
  const stopwords = new Set([
    "a",
    "an",
    "the",
    "for",
    "and",
    "or",
    "of",
    "to",
    "in",
    "with",
    "on",
    "at",
    "from",
    "by",
    "about",
    "into",
    "over",
    "after",
  ]);
  return query
    .split(" ")
    .map((t) => t.trim())
    .filter((t) => t.length >= 3 && !stopwords.has(t));
}

function analyzeIntent(query: string): QueryIntent {
  const normalized = normalizeQuery(applyVocabularyLayer(query));
  const tokens = tokenize(normalized);
  const text = ` ${normalized} `;

  const domainKeywords: Record<string, string[]> = {
    tech: ["tech", "technology", "software", "engineering", "developer", "cto", "product"],
    strategy: ["strategy", "strategic", "okrs", "roadmap"],
    finances: ["finance", "financial", "cfo", "fp&a", "fpna", "fundraising", "modeling"],
    marketing: ["marketing", "brand", "branding", "demand gen", "gtm", "growth"],
    entrepreneurship: ["founder", "startup", "entrepreneur", "cofounder"],
    creative: ["design", "creative", "ux", "ui", "copywriting", "content"],
  };

  const industryKeywords: string[] = [
    "saas",
    "fintech",
    "healthcare",
    "ecommerce",
    "retail",
    "manufacturing",
    "education",
    "real estate",
    "energy",
    "ai",
    "ml",
  ];

  const experienceSignals: { level: QueryIntent["experienceLevel"]; patterns: RegExp[] }[] = [
    {
      level: "junior",
      patterns: [/junior/, /\bentry\b/, /\b0-3\s+years?/, /\b0-2\s+years?/],
    },
    {
      level: "mid",
      patterns: [/\bmid\b/, /\bmid-level\b/, /\b3-5\s+years?/, /\b4-6\s+years?/],
    },
    {
      level: "senior",
      patterns: [/senior/, /\b6-10\s+years?/, /\b7-10\s+years?/],
    },
    {
      level: "lead",
      patterns: [/lead/, /head of/, /\bvp\b/, /\bvice president\b/],
    },
    {
      level: "expert",
      patterns: [/expert/, /\bprincipal\b/, /\bc-level\b/, /\bexecutive\b/],
    },
  ];

  const domains: string[] = [];
  Object.entries(domainKeywords).forEach(([domain, kws]) => {
    if (kws.some((kw) => text.includes(` ${kw} `))) {
      domains.push(domain);
    }
  });

  const industries: string[] = [];
  industryKeywords.forEach((kw) => {
    if (text.includes(` ${kw} `)) {
      industries.push(kw);
    }
  });

  let experienceLevel: QueryIntent["experienceLevel"] = null;
  for (const signal of experienceSignals) {
    if (signal.patterns.some((re) => re.test(text))) {
      experienceLevel = signal.level;
      break;
    }
  }

  let minYears: number | null = null;
  const yearMatch = text.match(/(\d{1,2})\+?\s+years?/);
  if (yearMatch) {
    const years = Number.parseInt(yearMatch[1] ?? "", 10);
    if (!Number.isNaN(years)) {
      minYears = years;
      if (!experienceLevel && years >= 8) {
        experienceLevel = "senior";
      }
    }
  }

  const skills = tokens.filter(
    (t) =>
      !domains.includes(t) &&
      !industries.includes(t) &&
      !["junior", "senior", "lead", "expert"].includes(t),
  );

  return {
    skills,
    domains,
    industries,
    experienceLevel,
    minYears,
  };
}

/**
 * Lightweight vocabulary intelligence layer:
 * - Expands common abbreviations (e.g. \"cto\" -> \"chief technology officer tech\")
 * - Normalizes frequent misspellings (e.g. \"markting\" -> \"marketing\")
 * - Adds key synonyms so keyword + AI matching see richer context.
 */
function applyVocabularyLayer(raw: string): string {
  if (!raw) return raw;

  const lower = raw.toLowerCase();

  const abbreviationMap: Record<string, string> = {
    cto: "chief technology officer tech technology engineering",
    cfo: "chief financial officer finance",
    ceo: "chief executive officer leadership",
    pm: "product manager product management",
    "prod mgmt": "product management",
    ux: "user experience design",
    ui: "user interface design",
    "ux/ui": "user experience user interface design",
    fpna: "fp&a fpna financial planning analysis",
    "fp&a": "fpna financial planning analysis",
    mktg: "marketing growth",
    hr: "human resources people ops",
    ops: "operations",
  };

  const spellingMap: Record<string, string> = {
    // Marketing variations
    markting: "marketing",
    marketting: "marketing",
    markteing: "marketing",
    // Strategy variations
    strategey: "strategy",
    stratagy: "strategy",
    strategry: "strategy",
    // Finance variations
    financal: "financial",
    finanace: "finance",
    finacial: "financial",
    finnance: "finance",
    // Entrepreneur variations
    entreprenur: "entrepreneur",
    entreprenuer: "entrepreneur",
    entrepeneur: "entrepreneur",
    // Technology variations
    techology: "technology",
    technolgy: "technology",
    technoloy: "technology",
    // Developer variations
    develper: "developer",
    devloper: "developer",
    // Consultant variations
    consultent: "consultant",
    consulant: "consultant",
    consultnat: "consultant",
    // Common name misspellings (common patterns)
    // Note: We'll handle name-specific matching separately
  };

  const synonymMap: Record<string, string> = {
    "go to market": "gtm go-to-market growth marketing",
    "go-to-market": "gtm go to market growth marketing",
    gtm: "go to market go-to-market growth marketing",
    "growth marketing": "marketing demand gen performance marketing",
    "demand gen": "demand generation marketing",
    "demand generation": "demand gen marketing",
    "performance marketing": "marketing paid ads",
  };

  const tokens = lower.split(/\s+/);
  const expanded: string[] = [];

  for (const token of tokens) {
    if (!token) continue;

    // Fix common misspellings
    const corrected = spellingMap[token] ?? token;
    expanded.push(corrected);

    // Add abbreviation expansions
    if (abbreviationMap[corrected]) {
      expanded.push(abbreviationMap[corrected]);
    }
  }

  let enriched = expanded.join(" ");

  // Phrase-level synonym expansions
  Object.entries(synonymMap).forEach(([phrase, expansion]) => {
    if (lower.includes(phrase)) {
      enriched += ` ${expansion}`;
    }
  });

  return enriched;
}

/**
 * Calculate Levenshtein distance between two strings
 * Used for fuzzy name matching
 */
function levenshteinDistance(str1: string, str2: string): number {
  const m = str1.length;
  const n = str2.length;
  const dp: number[][] = Array(m + 1).fill(null).map(() => Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (str1[i - 1] === str2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,     // deletion
          dp[i][j - 1] + 1,     // insertion
          dp[i - 1][j - 1] + 1  // substitution
        );
      }
    }
  }

  return dp[m][n];
}

/**
 * Check if two strings are similar (fuzzy match)
 * Returns true if similarity ratio is above threshold
 */
function isSimilar(str1: string, str2: string, threshold: number = 0.7): boolean {
  const longer = str1.length > str2.length ? str1 : str2;
  const shorter = str1.length > str2.length ? str2 : str1;
  
  if (longer.length === 0) return true;
  
  const distance = levenshteinDistance(longer.toLowerCase(), shorter.toLowerCase());
  const similarity = 1 - (distance / longer.length);
  
  return similarity >= threshold;
}

/**
 * Check if a token matches a name with fuzzy matching
 */
function fuzzyMatchName(token: string, name: string): number {
  if (!name || !token) return 0;
  
  const nameLower = name.toLowerCase();
  const tokenLower = token.toLowerCase();
  
  // Exact match
  if (nameLower === tokenLower) return 10;
  
  // Contains match
  if (nameLower.includes(tokenLower) || tokenLower.includes(nameLower)) return 7;
  
  // Split name into parts and check each
  const nameParts = nameLower.split(/\s+/);
  for (const part of nameParts) {
    if (part === tokenLower) return 8;
    if (isSimilar(part, tokenLower, 0.8)) return 6;
    if (isSimilar(part, tokenLower, 0.7)) return 4;
  }
  
  // Full name fuzzy match
  if (isSimilar(nameLower, tokenLower, 0.75)) return 5;
  
  return 0;
}

function keywordScoreProvider(
  provider: CompactProvider,
  tokens: string[],
  intent: QueryIntent,
): number {
  if (tokens.length === 0) return 0;

  const name = (provider.name ?? "").toLowerCase();
  const coreCapability = (provider.coreCapability ?? "").toLowerCase();
  const mainDomain = (provider.mainDomain ?? "").toLowerCase();
  const subSpecialities = (provider.subSpecialities ?? []).join(" ").toLowerCase();
  const industryExpertise = (provider.industryExpertise ?? []).join(" ").toLowerCase();
  const expertise = (provider.expertise ?? "").toLowerCase();
  const positioning = (provider.positioningStatement ?? "").toLowerCase();
  const bio = (provider.bio ?? "").toLowerCase();

  const full = `${name} ${coreCapability} ${mainDomain} ${subSpecialities} ${industryExpertise} ${expertise} ${positioning} ${bio}`;

  let score = 0;

  for (const token of tokens) {
    // First check for name matches with fuzzy matching (high priority)
    if (provider.name) {
      const nameScore = fuzzyMatchName(token, provider.name);
      if (nameScore > 0) {
        score += nameScore;
        // Don't continue - still check other fields for additional matches
      }
    }
    
    // Then check other fields
    const re = new RegExp(`\\b${token}\\b`, "g");
    const exactMatches = full.match(re);
    const exactCount = exactMatches ? exactMatches.length : 0;
    score += exactCount * 2;

    if (coreCapability.includes(token)) score += 5;
    if (mainDomain.includes(token)) score += 4;
    if (subSpecialities.includes(token)) score += 3;
    if (industryExpertise.includes(token)) score += 3;
    if (expertise.includes(token)) score += 2;
    if (positioning.includes(token)) score += 2;
    if (bio.includes(token)) score += 1;
    
    // Also check for fuzzy matches in key fields (for misspellings)
    if (coreCapability && isSimilar(coreCapability, token, 0.75)) score += 3;
    if (mainDomain && isSimilar(mainDomain, token, 0.75)) score += 2;
  }

  if (intent.domains.length > 0) {
    const core = `${coreCapability} ${mainDomain}`;
    intent.domains.forEach((d) => {
      if (core.includes(d)) {
        score += 8;
      }
    });
  }

  if (intent.industries.length > 0) {
    const combinedIndustry = `${industryExpertise} ${bio}`;
    intent.industries.forEach((ind) => {
      if (combinedIndustry.includes(ind)) {
        score += 4;
      }
    });
  }

  if (intent.experienceLevel) {
    const seniorSignals = /(senior|lead|head|director|vp|principal|c-level|executive)/;
    const juniorSignals = /(junior|associate|assistant|coordinator)/;
    if (intent.experienceLevel === "senior" || intent.experienceLevel === "lead" || intent.experienceLevel === "expert") {
      if (seniorSignals.test(full)) {
        score += 5;
      }
      if (juniorSignals.test(full)) {
        score -= 3;
      }
    }
    if (intent.experienceLevel === "junior") {
      if (juniorSignals.test(full)) {
        score += 3;
      }
    }
  }

  return score;
}

async function chooseWithOpenAI(
  query: string,
  intent: QueryIntent,
  items: CompactProvider[],
): Promise<RankedId[] | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  try {
    const system =
      "You are an expert talent matcher for a marketplace of fractional experts. " +
      "Given a user's search query and a list of experts, you will rank the experts by how relevant they are.\n\n" +
      "You MUST respond with ONLY a JSON array, no extra text. Each element must be an object: " +
      '{\"id\": string, \"score\": number}.\n\n' +
      "- `score` must be an integer from 0 to 100 where 100 is a perfect match.\n" +
      "- Consider skills, domain, industry, experience level, and positioning.\n" +
      "- Be strict: do NOT give high scores to loosely related experts.\n" +
      "- It is OK to return an empty array if nothing is a good fit.\n" +
      "- Prefer experts whose positioning and bio clearly match the query intent.";

    const content = JSON.stringify({
      query,
      intent,
      experts: items.map((p) => ({
        id: p.id,
        name: p.name,
        coreCapability: p.coreCapability,
        mainDomain: p.mainDomain,
        subSpecialities: p.subSpecialities,
        industryExpertise: p.industryExpertise,
        expertise: p.expertise,
        summary: compactText(`${p.positioningStatement ?? ""} ${p.bio ?? ""}`, 260),
      })),
    });

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: system },
          { role: "user", content },
        ],
        temperature: 0.15,
        max_tokens: 350,
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text: string = data?.choices?.[0]?.message?.content ?? "";

    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      const m = text.match(/\[[\s\S]*\]/);
      if (m) {
        parsed = JSON.parse(m[0]);
      }
    }

    if (!Array.isArray(parsed)) return null;

    const ranked: RankedId[] = parsed
      .map((item) => {
        if (!item || typeof item !== "object") return null;
        const id = (item as { id?: unknown }).id;
        const scoreRaw = (item as { score?: unknown }).score;
        if (typeof id !== "string") return null;
        const scoreNum = typeof scoreRaw === "number" ? scoreRaw : Number(scoreRaw);
        if (Number.isNaN(scoreNum)) return null;
        const clamped = Math.max(0, Math.min(100, Math.round(scoreNum)));
        return { id, score: clamped };
      })
      .filter((x): x is RankedId => Boolean(x));

    if (ranked.length === 0) return null;

    return ranked.slice(0, 24);
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawQuery = (searchParams.get("query") || "").trim();
    const query = rawQuery.slice(0, 300);

    if (!query) {
      return NextResponse.json(
        {
          ids: [],
          meta: {
            mode: "keyword",
            threshold: CONFIDENCE_THRESHOLD,
            averageScore: null,
            maxScore: null,
            hadHighConfidenceMatches: false,
            intent: analyzeIntent(""),
          } satisfies SearchMeta,
        },
        { status: 200 },
      );
    }

    const intent = analyzeIntent(query);
    const normalizedQuery = normalizeQuery(query);
    const tokens = tokenize(normalizedQuery);

    const providers = await prisma.providerProfile.findMany({
      where: { isApproved: true },
      select: {
        id: true,
        user: { select: { name: true } },
        coreCapability: true,
        mainDomain: true,
        subSpecialities: true,
        industryExpertise: true,
        expertise: true,
        positioningStatement: true,
        bio: true,
      },
      orderBy: { updatedAt: "desc" },
      take: 500,
    });

    const compact: CompactProvider[] = providers.map((p) => ({
      id: p.id,
      name: p.user?.name ?? null,
      coreCapability: p.coreCapability ?? null,
      mainDomain: p.mainDomain ?? null,
      subSpecialities: (p.subSpecialities as string[]) ?? null,
      industryExpertise: (p.industryExpertise as string[]) ?? null,
      expertise: p.expertise ?? null,
      positioningStatement: p.positioningStatement ?? null,
      bio: p.bio ?? null,
    }));

    let aiPool = compact;
    if (tokens.length > 0) {
      const prelimScored: RankedId[] = compact.map((c) => ({
        id: c.id,
        score: keywordScoreProvider(c, tokens, intent),
      }));
      prelimScored.sort((a, b) => b.score - a.score);
      const positive = prelimScored.filter((s) => s.score > 0);
      const top = (positive.length > 0 ? positive : prelimScored).slice(0, 300);
      const allowedIds = new Set(top.map((t) => t.id));
      aiPool = compact.filter((c) => allowedIds.has(c.id));
    }

    const aiRanked = await chooseWithOpenAI(query, intent, aiPool);

    let mode: SearchMeta["mode"] = "keyword";
    let ranked: RankedId[] = [];

    if (aiRanked && aiRanked.length > 0) {
      const filtered = aiRanked.filter((r) => r.score >= CONFIDENCE_THRESHOLD);
      if (filtered.length > 0) {
        ranked = filtered.sort((a, b) => b.score - a.score);
        mode = "ai";
      }
    }

    if (ranked.length === 0) {
      const keywordRanked: RankedId[] = compact.map((c) => ({
        id: c.id,
        score: keywordScoreProvider(c, tokens, intent),
      }));
      keywordRanked.sort((a, b) => b.score - a.score);
      ranked = keywordRanked.filter((r) => r.score > 0).slice(0, 24);
      mode = "keyword";
    }

    const validIds = new Set(compact.map((c) => c.id));
    const filteredRanked = ranked.filter((r) => validIds.has(r.id));
    const ids = filteredRanked.map((r) => r.id);

    const scores = filteredRanked.map((r) => r.score);
    const averageScore =
      scores.length > 0 ? Math.round(scores.reduce((sum, s) => sum + s, 0) / scores.length) : null;
    const maxScore = scores.length > 0 ? Math.max(...scores) : null;

    const meta: SearchMeta = {
      mode,
      threshold: CONFIDENCE_THRESHOLD,
      averageScore,
      maxScore,
      hadHighConfidenceMatches: mode === "ai" && filteredRanked.length > 0,
      intent,
    };

    return NextResponse.json({ ids, meta });
  } catch (error) {
    return NextResponse.json({ error: "Failed to search experts" }, { status: 500 });
  }
}


