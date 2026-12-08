import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, Briefcase, RefreshCw } from "lucide-react";

export function NoJobsFoundState() {
  return (
    <Card className="rounded-3xl border border-white/10 bg-white/5">
      <CardHeader className="text-center">
        <Briefcase className="mx-auto h-10 w-10 text-zinc-400" />
        <CardTitle className="text-white">No jobs found</CardTitle>
      </CardHeader>
      <CardContent className="text-center text-sm text-zinc-400">
        <p>Try adjusting your search or filters. New listings sync automatically throughout the day.</p>
      </CardContent>
    </Card>
  );
}

export function SyncFailedState({ onRetry }: { onRetry?: () => void }) {
  return (
    <Card className="rounded-3xl border border-amber-500/30 bg-amber-500/10">
      <CardHeader className="text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-amber-300" />
        <CardTitle className="text-white">Sync failed</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-center text-sm text-zinc-300">
        <p>We could not refresh remote job listings. Existing jobs may still be available.</p>
        {onRetry && (
          <Button onClick={onRetry} className="bg-white text-black hover:bg-zinc-200">
            Try again
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

export function MissingApplyUrlState() {
  return (
    <Card className="rounded-3xl border border-white/10 bg-white/5">
      <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
        <AlertCircle className="h-8 w-8 text-zinc-400" />
        <p className="text-sm text-zinc-300">
          This listing does not include an external apply link. Check the source site directly.
        </p>
        <Button asChild variant="outline" className="border-white/20 text-white">
          <Link href="/jobs">Back to jobs</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
