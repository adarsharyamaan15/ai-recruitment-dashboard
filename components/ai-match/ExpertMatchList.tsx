"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, UsersRound } from "lucide-react";
import type { MatchmakingMatchApi } from "@/types/ai-matchmaking";
import { matchPercentForDisplay } from "@/lib/match-display-percent";
import {
  convertUsdHourlyToInrDisplay,
  hourlyRatesLikelyUsd,
} from "@/lib/rate-inr-normalize";

function displayMatchPercent(m: MatchmakingMatchApi): number {
  const raw =
    typeof m.breakdown?.total === "number" && Number.isFinite(m.breakdown.total)
      ? m.breakdown.total
      : typeof m.score === "number" && Number.isFinite(m.score)
        ? m.score
        : 0;
  return matchPercentForDisplay(raw);
}

export type ExpertMatchListProps = {
  matches: MatchmakingMatchApi[];
};

export default function ExpertMatchList({ matches }: ExpertMatchListProps) {
  const router = useRouter();

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <UsersRound className="h-5 w-5 text-fuchsia-400" />
        <h2 className="text-xl font-semibold text-white tracking-tight">Top matches</h2>
        <Badge
          variant="secondary"
          className="ml-auto bg-violet-500/15 text-violet-100 border-violet-400/25"
        >
          {matches.length} experts
        </Badge>
      </div>

      <ul className="space-y-4">
        {matches.map((m) => {
          const p = m.provider;
          const profile = p?.profile;
          const name = p?.name ?? "Expert";
          const title = profile?.coreCapability ?? "Consultant";
          const img =
            profile?.profileImageUrl || p?.image || "/images/person1.png";
          const reasons = Array.isArray(m.reasons) ? m.reasons : [];
          const rr = profile?.rateRange;
          let rateLabel: string | null = null;
          if (
            rr &&
            typeof rr.min === "number" &&
            typeof rr.max === "number" &&
            (rr.min > 0 || rr.max > 0)
          ) {
            const band = hourlyRatesLikelyUsd(rr.min, rr.max)
              ? convertUsdHourlyToInrDisplay(rr.min, rr.max)
              : { min: rr.min, max: rr.max };
            rateLabel = `₹${band.min.toLocaleString("en-IN")}–₹${band.max.toLocaleString("en-IN")} / hr (profile, est.)`;
          }

          return (
            <li key={m.providerId}>
              <Card className="bg-gradient-to-br from-violet-950/25 to-zinc-950/85 border border-violet-500/20 overflow-hidden hover:border-fuchsia-500/35 hover:shadow-[0_0_28px_-12px_rgba(167,139,250,0.35)] transition-all">
                <CardContent className="p-4 sm:p-5">
                  <div className="flex gap-4">
                    <div className="relative h-16 w-16 sm:h-20 sm:w-20 rounded-xl overflow-hidden shrink-0 border border-violet-500/25 bg-zinc-900">
                      <Image
                        src={img}
                        alt={name}
                        width={80}
                        height={80}
                        className="object-cover h-full w-full"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="font-semibold text-white truncate pr-2">
                            {name}
                          </h3>
                          <p className="text-sm text-violet-300/90">{title}</p>
                        </div>
                        <Badge className="bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 border-0 shrink-0 shadow-md shadow-violet-900/30">
                          {displayMatchPercent(m)}% match
                        </Badge>
                      </div>
                      {rateLabel && (
                        <p className="text-xs text-zinc-500 mt-1">{rateLabel}</p>
                      )}
                      {profile?.generalAvailability && (
                        <p className="text-xs text-zinc-500 mt-0.5">
                          Availability: {profile.generalAvailability}
                        </p>
                      )}
                    </div>
                  </div>

                  {reasons.length > 0 && (
                    <ul className="mt-4 space-y-1.5 text-sm text-zinc-300 border-t border-violet-500/15 pt-3">
                      {reasons.slice(0, 8).map((r, i) => (
                        <li key={i} className="flex gap-2">
                          <span className="text-fuchsia-400 shrink-0">·</span>
                          <span>{r}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <Button
                    type="button"
                    className="w-full mt-4 bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white hover:from-violet-500 hover:to-fuchsia-500 border-0 gap-2 shadow-lg shadow-violet-900/25"
                    onClick={() =>
                      router.push(
                        `/consumer-dashboard/browse/${p?.id ?? m.providerId}`
                      )
                    }
                  >
                    View profile
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
