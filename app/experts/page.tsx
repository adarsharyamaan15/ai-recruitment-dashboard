import { prisma } from "@/lib/prisma";
import { ProviderStatus } from "@prisma/client";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Shield, Zap, Clock, CheckCircle, Users, Target, Handshake, Award } from "lucide-react";
import Link from "next/link";
import ExpertsResults from "@/components/experts/ExpertsResults";
import Image from "next/image";

type PageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

type ExpertCard = {
  id: string;
  name: string;
  title: string;
  headline: string;
  avatarUrl?: string | null;
  rating?: number | null;
};

export default async function ExpertsPage({ searchParams }: PageProps) {
  const resolvedSearchParams = (await searchParams) ?? {};
  const queryRaw = resolvedSearchParams.query;
  const query = (Array.isArray(queryRaw) ? queryRaw[0] : queryRaw ?? "").trim();

  // Log searches that happen on the experts page header search bar as landing search leads as well
  if (query) {
    try {
      await prisma.landingSearchLead.create({
        data: {
          query,
          placement: "experts_header",
          landingPath: "/experts",
        },
      });
    } catch (error) {
      console.error("Failed to log experts header search lead:", error);
    }
  }

  // Deterministic helpers for seeded randomness per domain+query
  function hashStringToNumber(input: string): number {
    let hash = 2166136261;
    for (let i = 0; i < input.length; i++) {
      hash ^= input.charCodeAt(i);
      hash = (hash * 16777619) >>> 0;
    }
    return hash >>> 0;
  }
  function createSeededRandom(seedString: string) {
    let seed = hashStringToNumber(seedString) || 1;
    return function nextRand(): number {
      // xorshift32
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      // Convert to [0,1)
      return ((seed >>> 0) % 1000000) / 1000000;
    };
  }
  function seededShuffle<T>(arr: T[], seedString: string): T[] {
    const next = createSeededRandom(seedString);
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function computeGoodRating(seedString: string): number {
    const next = createSeededRandom(seedString);
    const rating = 4.6 + next() * 0.4; // 4.6 .. 5.0
    return Math.round(rating * 10) / 10;
  }
  const FIRST_NAMES = [
    "Rahul",
    "Arjun",
    "Kabir",
    "Rohan",
    "Dev",
    "Vikram",
    "Karan",
    "Rehan",
    "Aarav",
    "Aditya",
    "Vivek",
    "Rajesh",
    "Priya", // Only 1 female name
    "Sara",  // Only 1 female name
    "Amit",
    "Suresh",
  ];
  const LAST_NAMES = [
    "Verma",
    "Menon",
    "Kapoor",
    "Rao",
    "Shah",
    "Iyer",
    "Gupta",
    "Kulkarni",
    "Reddy",
    "Patel",
    "Singh",
    "Mehta",
    "Bose",
    "Das",
    "Nair",
    "Chopra",
  ];
  function generateRandomName(seedString: string): string {
    const next = createSeededRandom(seedString);
    const first = FIRST_NAMES[Math.floor(next() * FIRST_NAMES.length)];
    const last = LAST_NAMES[Math.floor(next() * LAST_NAMES.length)];
    return `${first} ${last}`;
  }

  // Fetch approved provider profiles (status APPROVED or isApproved true)
  const profiles = await prisma.providerProfile.findMany({
    where: {
      AND: [
        { OR: [{ status: ProviderStatus.APPROVED }, { isApproved: true }] },
        query
          ? {
              OR: [
                // Use available textual fields for search in current schema.
                { expertise: { contains: query, mode: "insensitive" } },
                { bio: { contains: query, mode: "insensitive" } },
                { mainDomain: { contains: query, mode: "insensitive" } },
                { coreCapability: { contains: query, mode: "insensitive" } },
                { positioningStatement: { contains: query, mode: "insensitive" } },
                { user: { is: { name: { contains: query, mode: "insensitive" } } } },
              ],
            }
          : {},
      ],
    },
    include: {
      user: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  // Create a deterministic seed per domain+query to keep 4 random experts stable
  function inferCoreCapability(q: string): string {
    const text = q.toLowerCase();
    if (/cfo|finance|financial|fp&a|valuation|model/i.test(text)) return "Finance";
    if (/ai|ml|data|analytics|llm|rag|machine learning/i.test(text)) return "AI & Data";
    if (/marketing|growth|brand|seo|performance/i.test(text)) return "Marketing";
    if (/ops|operations|process|supply|logistics/i.test(text)) return "Operations";
    if (/legal|compliance|contract/i.test(text)) return "Legal";
    if (/product|pm|manager|roadmap|mvp/i.test(text)) return "Product";
    if (/tech|developer|engineer|architect|devops|cloud|software/i.test(text)) return "Technology";
    return "Multiple domains";
  }

  const domain = inferCoreCapability(query);
  const seedBase = `${domain}|${query}`;
  const shuffled = seededShuffle(profiles, seedBase);
  const selected = shuffled.slice(0, 4);

  // Gender mapping for names
  const FEMALE_NAMES = ["Priya", "Sara"];
  
  function isFemaleName(name: string): boolean {
    return FEMALE_NAMES.includes(name.split(' ')[0]);
  }


  
  const experts: ExpertCard[] = selected.map((p, idx) => {
    const title = p.coreCapability || p.expertise || p.mainDomain || "Consultant";
    const headline = p.positioningStatement || p.bio?.slice(0, 160) || "Experienced professional";
    const nameSeed = `${seedBase}|${p.userId}|${idx}`;
    const ratingSeed = `${seedBase}|rating|${p.userId}|${idx}`;
    
    const generatedName = generateRandomName(nameSeed);
    
    return {
      id: p.id,
      name: generatedName,
      title,
      headline,
      avatarUrl: null, // No avatar images, will use outline icons instead
      rating: computeGoodRating(ratingSeed),
    };
  });

  // Synthetic experts as fallback to always show 4 with random names/ratings

  function generateSyntheticExpert(i: number): ExpertCard {
    const seed = `${seedBase}|synthetic|${i}`;
    const titleOptions = [
      "Senior Consultant",
      "Fractional Leader",
      "Strategy Advisor",
      "Practice Lead",
    ];
    const title = titleOptions[Math.floor(createSeededRandom(seed)() * titleOptions.length)];
    const headline = `${domain} · ${Math.floor(6 + createSeededRandom(seed + "y")() * 10)}+ yrs · High-impact delivery`;
    
    return {
      id: `synthetic-${hashStringToNumber(seed)}`,
      name: generateRandomName(seed),
      title,
      headline,
      avatarUrl: null, // No avatar images, will use outline icons instead
      rating: computeGoodRating(seed + "rating"),
    };
  }

  const needed = Math.max(0, 4 - experts.length);
  const synthetic: ExpertCard[] = Array.from({ length: needed }, (_, i) => generateSyntheticExpert(i));
  const finalExperts: ExpertCard[] = [...experts, ...synthetic].slice(0, 4);

  // inferCoreCapability used above for heading and seeding

  return (
    <div className="min-h-screen bg-black relative overflow-hidden">
      {/* Background pattern */}
      <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg%20width%3D%2260%22%20height%3D%2260%22%20viewBox%3D%220%200%2060%2060%22%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%3E%3Cg%20fill%3D%22none%22%20fill-rule%3D%22evenodd%22%3E%3Cg%20fill%3D%22%23ffffff%22%20fill-opacity%3D%220.03%22%3E%3Ccircle%20cx%3D%2230%22%20cy%3D%2230%22%20r%3D%221%22/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')] opacity-30"></div>
      
      {/* Subtle gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-black via-gray-900/20 to-black"></div>
      
      <section className="relative z-10 border-b border-white/10 bg-[#05070f] overflow-hidden">
        <div className="absolute inset-0">
          <Image
            src="/images/orb3.png"
            alt="Orb light background"
            fill
            priority
            className="object-cover object-[50%_80%]"
          />
        </div>
        <div className="absolute inset-0 bg-black/50" />
        <div className="container mx-auto px-4 py-14 sm:py-16 relative">
          <div className="text-center mb-8">
            <span className="inline-block text-xs font-semibold tracking-[0.2em] text-neutral-400 uppercase mb-6">
              Expert search
            </span>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif font-light tracking-tight mb-4 text-white">
              Top experts we found for you
            </h1>
            <p className="text-gray-400 mb-8 max-w-2xl mx-auto">We handpicked the most relevant experts based on your search and ratings.</p>
          </div>

          {/* Enhanced search form */}
          <form action="/experts" method="get" className="max-w-4xl mx-auto">
            <div className="rounded-2xl border border-white/15 bg-white/[0.06] backdrop-blur-xl shadow-[0_20px_60px_rgba(0,0,0,0.45)] flex items-center gap-3 p-2 sm:p-3">
              <div className="pl-3 sm:pl-4 text-white/60">
                <Search className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
              </div>
              <Input
                name="query"
                defaultValue={query}
                placeholder='Search experts: "AI consultant", "Fractional CFO", "Marketing"'
                className="h-12 sm:h-14 bg-transparent border-none text-white placeholder:text-white/40 focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:outline-none focus-visible:border-transparent flex-1 text-sm sm:text-base"
              />
              <Button type="submit" className="h-11 sm:h-12 rounded-xl px-6 sm:px-8 bg-white text-black hover:bg-gray-100 shadow-lg">
                Find experts
              </Button>
            </div>
          </form>
        </div>
      </section>

      <section className="relative z-10 container mx-auto px-4 py-12 sm:py-16">
        {/* Client-side AI results based on query */}
        <ExpertsResults query={query} />
      </section>

      {query && (
        <section className="relative z-10 border-t border-white/10 bg-gradient-to-b from-gray-900/20 to-black">
          <div className="container mx-auto px-4 py-12 sm:py-16">
            <div className="rounded-3xl border border-white/20 bg-white/5 backdrop-blur-xl p-8 sm:p-10 text-white shadow-2xl">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                <div>
                  <div className="text-xl sm:text-2xl font-bold mb-2 bg-gradient-to-r from-white to-gray-100 bg-clip-text text-transparent">Try AI Matchmaking</div>
                  <div className="text-gray-300 text-base sm:text-lg">Save time: our AI will match you with the right expert based on your needs.</div>
                </div>
                <Link href="/signup/consumer">
                  <Button className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700 px-8 py-3 rounded-2xl font-semibold shadow-lg">
                    Continue to client sign up
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

    </div>
  );
}


