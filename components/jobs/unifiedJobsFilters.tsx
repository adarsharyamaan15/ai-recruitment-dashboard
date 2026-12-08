"use client";

import { Search, Filter } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import {
  darkSelectContentClass,
  darkSelectItemClass,
  darkSelectTriggerClass,
} from "@/lib/jobs/darkSelectStyles";

export type UnifiedJobsFiltersState = {
  q: string;
  type: string;
  location: string;
  category: string;
};

type UnifiedJobsFiltersProps = {
  filters: UnifiedJobsFiltersState;
  categories: string[];
  locations: string[];
  onChange: (next: Partial<UnifiedJobsFiltersState>) => void;
};

export function UnifiedJobsFilters({
  filters,
  categories,
  locations,
  onChange,
}: UnifiedJobsFiltersProps) {
  return (
    <Card className="rounded-2xl border border-white/10 bg-zinc-900/50 backdrop-blur-md">
      <CardContent className="flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <Input
            className="border-white/10 bg-zinc-800/50 pl-9 text-white placeholder:text-zinc-500"
            placeholder="Search title, company..."
            value={filters.q}
            onChange={(e) => onChange({ q: e.target.value })}
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-zinc-400" />
          <Select value={filters.type} onValueChange={(v) => onChange({ type: v })}>
            <SelectTrigger className={`w-36 ${darkSelectTriggerClass}`}>
              <SelectValue placeholder="Job type" />
            </SelectTrigger>
            <SelectContent className={darkSelectContentClass}>
              <SelectItem value="all" className={darkSelectItemClass}>
                All jobs
              </SelectItem>
              <SelectItem value="client" className={darkSelectItemClass}>
                Client jobs
              </SelectItem>
              <SelectItem value="remote" className={darkSelectItemClass}>
                Remote jobs
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Select value={filters.location || "all"} onValueChange={(v) => onChange({ location: v })}>
          <SelectTrigger className={`w-44 ${darkSelectTriggerClass}`}>
            <SelectValue placeholder="Location" />
          </SelectTrigger>
          <SelectContent className={darkSelectContentClass}>
            <SelectItem value="all" className={darkSelectItemClass}>
              All locations
            </SelectItem>
            {locations.map((loc) => (
              <SelectItem key={loc} value={loc} className={darkSelectItemClass}>
                {loc}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filters.category} onValueChange={(v) => onChange({ category: v })}>
          <SelectTrigger className={`w-40 ${darkSelectTriggerClass}`}>
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent className={darkSelectContentClass}>
            <SelectItem value="all" className={darkSelectItemClass}>
              All categories
            </SelectItem>
            {categories.map((c) => (
              <SelectItem key={c} value={c} className={darkSelectItemClass}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </CardContent>
    </Card>
  );
}
