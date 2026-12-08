"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import {
  compareDateInputStrings,
  todayLocalDateInputString,
  validateProjectScheduleDates,
} from "@/lib/date-input-local";

export type SaveAiMatchProjectDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sessionId: string;
  defaultStartDate: string;
  defaultEndDate: string;
  projectTitlePreview: string;
  briefPreview: string;
  onSaved: (projectId: string) => void;
};

export default function SaveAiMatchProjectDialog({
  open,
  onOpenChange,
  sessionId,
  defaultStartDate,
  defaultEndDate,
  projectTitlePreview,
  briefPreview,
  onSaved,
}: SaveAiMatchProjectDialogProps) {
  /** Digits only — user must enter; no auto-fill. */
  const [budgetDigits, setBudgetDigits] = useState("");
  const [startDate, setStartDate] = useState(defaultStartDate);
  const [endDate, setEndDate] = useState(defaultEndDate);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const todayStr = todayLocalDateInputString();
  const endDateMin =
    startDate && compareDateInputStrings(startDate, todayStr) >= 0
      ? startDate
      : todayStr;

  useEffect(() => {
    if (!open) return;
    setBudgetDigits("");
    const t = todayLocalDateInputString();
    let s = defaultStartDate.trim();
    let e = defaultEndDate.trim();
    if (s && compareDateInputStrings(s, t) < 0) s = "";
    if (e && compareDateInputStrings(e, t) < 0) e = "";
    if (s && e && compareDateInputStrings(e, s) < 0) e = s;
    setStartDate(s);
    setEndDate(e);
    setError(null);
  }, [open, defaultStartDate, defaultEndDate]);

  const handleSave = async () => {
    setSubmitting(true);
    setError(null);
    const trimmed = budgetDigits.replace(/\D/g, "");
    const amount = parseInt(trimmed, 10);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter one budget amount using digits only (no letters or text).");
      setSubmitting(false);
      return;
    }
    if (amount > 9_999_999_999) {
      setError("Budget is too large.");
      setSubmitting(false);
      return;
    }

    const dateCheck = validateProjectScheduleDates({
      startDate: startDate.trim() || null,
      endDate: endDate.trim() || null,
    });
    if (!dateCheck.ok) {
      setError(dateCheck.message);
      setSubmitting(false);
      return;
    }

    try {
      const res = await fetch(
        `/api/consumer/ai-match-sessions/${sessionId}/create-project`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            budget: amount,
            startDate: dateCheck.startYmd,
            endDate: dateCheck.endYmd,
          }),
        }
      );
      const data = (await res.json()) as {
        error?: string;
        project?: { id: string };
      };
      if (!res.ok) {
        throw new Error(data.error || "Could not save project");
      }
      if (!data.project?.id) {
        throw new Error("Invalid response");
      }
      onOpenChange(false);
      onSaved(data.project.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-zinc-950 border-white/10 text-white">
        <DialogHeader>
          <DialogTitle className="text-white">Save to My Work</DialogTitle>
          <DialogDescription className="text-zinc-400">
            We&apos;ll create a project with your brief, themes, deliverables, and
            match context. Enter your budget (digits only) and optional dates
            below.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 text-sm">
          <div className="rounded-lg border border-white/10 bg-white/[0.04] p-3 space-y-1">
            <p className="text-[11px] uppercase tracking-wide text-zinc-500">
              Project title
            </p>
            <p className="font-medium text-zinc-100 leading-snug line-clamp-2">
              {projectTitlePreview}
            </p>
            <p className="text-zinc-500 text-xs line-clamp-3 mt-2">{briefPreview}</p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ai-match-proj-budget" className="text-zinc-300">
              Budget (one number) <span className="text-red-400">*</span>
            </Label>
            <Input
              id="ai-match-proj-budget"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={budgetDigits}
              onChange={(e) =>
                setBudgetDigits(e.target.value.replace(/\D/g, "").slice(0, 12))
              }
              className="bg-white/[0.06] border-white/10 text-white placeholder:text-zinc-600"
              placeholder="50000"
              aria-describedby="ai-match-proj-budget-hint"
            />
            <p
              id="ai-match-proj-budget-hint"
              className="text-[11px] text-zinc-500"
            >
              Enter your project budget in INR (digits only, no commas or text).
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <p className="text-[11px] text-zinc-500 sm:col-span-2 -mt-1">
              Dates are optional. If set, they must be today or later, and the
              end cannot be before the start.
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="ai-match-proj-start" className="text-zinc-300">
                Start date
              </Label>
              <Input
                id="ai-match-proj-start"
                type="date"
                min={todayStr}
                value={startDate}
                onChange={(e) => {
                  const v = e.target.value;
                  setStartDate(v);
                  setEndDate((prev) => {
                    if (!prev || !v) return prev;
                    return compareDateInputStrings(prev, v) < 0 ? v : prev;
                  });
                }}
                className="bg-white/[0.06] border-white/10 text-white"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ai-match-proj-end" className="text-zinc-300">
                Target end
              </Label>
              <Input
                id="ai-match-proj-end"
                type="date"
                min={endDateMin}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-white/[0.06] border-white/10 text-white"
              />
            </div>
          </div>

          {error && (
            <p className="text-sm text-red-400" role="alert">
              {error}
            </p>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="ghost"
            className="text-zinc-400"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            className="bg-sky-600 hover:bg-sky-500 text-white"
            onClick={() => void handleSave()}
            disabled={submitting}
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving…
              </>
            ) : (
              "Save project"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
