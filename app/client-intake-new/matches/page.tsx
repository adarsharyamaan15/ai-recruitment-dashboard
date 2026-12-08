"use client";
import { useEffect, useMemo, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import ExpertsGrid, { type ExpertCard } from "@/components/experts/ExpertsGrid";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

function IntakeMatchesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const intakeDataParam = searchParams?.get('intakeData');
  const [experts, setExperts] = useState<ExpertCard[]>([]);
  const [loading, setLoading] = useState(true);

  const intakeData = useMemo(() => {
    try {
      if (intakeDataParam) {
        // Decode URL-encoded data before parsing
        const decodedIntakeData = decodeURIComponent(intakeDataParam);
        return JSON.parse(decodedIntakeData);
      }
      return null;
    } catch {
      return null;
    }
  }, [intakeDataParam]);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/ai-matchmaking/anonymous', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ requirements: intakeData, limit: 4 }),
        });
        const json = await res.json();
        if (res.ok) {
          setExperts(json.experts || []);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [intakeData]);

  const handleMatch = (expertId: string) => {
    const params = new URLSearchParams();
    params.set('expertId', expertId);
    if (intakeDataParam) params.set('intakeData', intakeDataParam);
    router.push(`/signup/consumer/intake-quick?${params.toString()}`);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-5xl mx-auto">
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Great matches for your needs</CardTitle>
            <CardDescription>
              Based on your brief, here are experts likely to be a strong fit.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-sm text-gray-600">Finding experts…</div>
            ) : experts.length > 0 ? (
              <ExpertsGrid experts={experts} onMatchOverride={handleMatch} />
            ) : (
              <div className="text-sm text-gray-600">
                We couldn't find matches right now. Continue to signup and we'll curate options for you.
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button onClick={() => {
            const params = new URLSearchParams();
            if (intakeDataParam) params.set('intakeData', intakeDataParam);
            router.push(`/signup/consumer/intake-quick?${params.toString()}`);
          }}>
            Continue without selecting
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function IntakeMatchesPage() {
  return (
    <Suspense fallback={<div className="p-6">Loading…</div>}>
      <IntakeMatchesContent />
    </Suspense>
  );
}


