"use client";
import { cn } from "@/lib/utils";
import React from "react";

export interface MCQOption {
  label: string;
  value: string;
  icon: React.ReactElement;
  description?: string;
  group?: string;
  color?: string;
}

interface MCQCardSelectorProps {
  options: MCQOption[];
  value: string | string[];
  onChange: (val: string | string[]) => void;
  multi?: boolean;
  className?: string;
}

export const MCQCardSelector: React.FC<MCQCardSelectorProps> = ({ 
  options, 
  value, 
  onChange, 
  multi = false, 
  className 
}) => {
  const isSelected = (val: string) =>
    multi ? Array.isArray(value) && value.includes(val) : value === val;

  const handleSelect = (val: string) => {
    if (multi) {
      if (Array.isArray(value) && value.includes(val)) {
        onChange(value.filter((v) => v !== val));
      } else {
        onChange([...(Array.isArray(value) ? value : []), val]);
      }
    } else {
      onChange(val);
    }
  };

  return (
    <section
      aria-label="Select options"
      className={cn("grid w-full grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3", className)}
    >
      {options.map((opt) => {
        const isActive = isSelected(opt.value);
        const domainColor = opt.color || "from-sky-500 to-cyan-500";
        
        // Define color mappings for each domain
        const colorMap: { [key: string]: { from: string; to: string; light: string } } = {
          "from-blue-600 to-indigo-600": { from: "#2563eb", to: "#4f46e5", light: "#eff6ff" },
          "from-yellow-600 to-orange-600": { from: "#ca8a04", to: "#ea580c", light: "#fffbeb" },
          "from-green-600 to-emerald-600": { from: "#16a34a", to: "#059669", light: "#f0fdf4" },
          "from-pink-600 to-rose-600": { from: "#db2777", to: "#e11d48", light: "#fdf2f8" },
          "from-orange-600 to-red-600": { from: "#ea580c", to: "#dc2626", light: "#fff7ed" },
          "from-purple-600 to-pink-600": { from: "#9333ea", to: "#db2777", light: "#faf5ff" },
        };
        
        const colors = colorMap[domainColor] || { from: "#0ea5e9", to: "#06b6d4", light: "#f0f9ff" };
        
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => handleSelect(opt.value)}
            className={cn(
              "group relative overflow-hidden rounded-2xl p-5 text-left transition-all",
              "bg-white/60 hover:bg-white/80 border border-slate-200/70 backdrop-blur-xl",
              "shadow-[0_0_0_1px_rgba(15,23,42,0.04),0_8px_24px_rgba(2,8,23,0.06)]",
              "hover:-translate-y-1 hover:shadow-[0_0_0_1px_rgba(15,23,42,0.08),0_16px_40px_rgba(2,8,23,0.12)]",
            )}
            style={{
              ...(isActive && {
                borderColor: `${colors.from}99`,
                boxShadow: `0 0 0 1px ${colors.from}99, 0 0 24px ${colors.from}40, 0 8px 24px rgba(2,8,23,0.08)`,
                background: `linear-gradient(135deg, ${colors.light}, ${colors.light}dd)`,
              })
            }}
            aria-pressed={isActive}
          >
            {/* Animated icon badge */}
            <div className="mb-6 flex size-12 items-center justify-center rounded-xl border border-slate-200/70 bg-white/70 shadow-inner transition-all group-hover:translate-y-[-3px] group-hover:scale-[1.05] group-hover:shadow-[0_4px_12px_rgba(0,0,0,0.1)]">
              <div
                className="size-6 text-slate-700 transition-transform group-hover:scale-110"
                style={{
                  ...(isActive && {
                    color: colors.from,
                    filter: `drop-shadow(0 0 6px ${colors.from}99)`,
                  })
                }}
                aria-hidden="true"
              >
                {opt.icon}
              </div>
            </div>

            <div className="text-base font-semibold text-slate-900">{opt.label}</div>
            {opt.description && (
              <div className="mt-1 text-sm text-slate-600">{opt.description}</div>
            )}

            {/* Domain-specific corner shimmer on hover */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-12 size-32 rounded-full blur-2xl transition-all opacity-0 group-hover:opacity-30"
              style={{
                background: `linear-gradient(135deg, ${colors.from}, ${colors.to})`,
              }}
            />
          </button>
        );
      })}
    </section>
  );
};

export default MCQCardSelector; 