"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, ChevronUp, Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DomainOption {
  label: string;
  value: string;
  icon: React.ReactElement;
  description: string;
  color: string;
  helpText?: string;
  badge?: string;
  benefits: string[];
  services: string[];
  timeline?: string;
  price?: string;
  priceSub?: string;
}

interface DomainDropdownSelectorProps {
  options: DomainOption[];
  selectedValue?: string;
  onSelect: (value: string) => void;
  className?: string;
  /**
   * When true, all cards render their detail sections as expanded
   * and the local toggle state is ignored.
   */
  forceExpanded?: boolean;
  /**
   * When false, hides the chevron toggle button completely.
   */
  showToggle?: boolean;
  /**
   * Visual theme for the cards. Defaults to "light".
   */
  variant?: "light" | "dark";
}

export default function DomainDropdownSelector({
  options,
  selectedValue,
  onSelect,
  className,
  forceExpanded,
  showToggle = true,
  variant = "light",
}: DomainDropdownSelectorProps) {
  // Single expanded state – when true, all cards show their details
  const [expanded, setExpanded] = useState<boolean>(false);

  const handleCardClick = (value: string) => {
    onSelect(value);
  };

  return (
    <div className={cn("grid grid-cols-1 md:grid-cols-2 gap-4", className)}>
      {options.map((option) => {
        const isSelected = selectedValue === option.value;
        const isExpanded = forceExpanded ?? expanded;

        return (
          <motion.div
            key={option.value}
            className={cn(
              "rounded-2xl transition-all duration-200 overflow-hidden flex flex-col h-full shadow-sm hover:shadow-md",
              variant === "dark"
                ? isSelected
                  ? "border border-[#E76F51] bg-white/[0.08]"
                  : "border border-white/10 bg-white/5 hover:bg-white/[0.08]"
                : isSelected
                  ? "border-2 border-blue-500 bg-blue-50/50"
                  : "border-2 border-gray-200 bg-white hover:border-gray-300"
            )}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
          >
            <div
              onClick={() => handleCardClick(option.value)}
              className="w-full px-5 py-4 text-left cursor-pointer hover:bg-gray-50/60 transition-colors flex flex-col flex-1"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div
                    className={cn(
                      "w-11 h-11 rounded-xl flex items-center justify-center text-white flex-shrink-0",
                      `bg-gradient-to-br ${option.color}`
                    )}
                  >
                    {option.icon}
                  </div>
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3
                        className={cn(
                          "text-[17px] md:text-xl font-semibold",
                          variant === "dark" ? "text-neutral-50" : "text-gray-900"
                        )}
                      >
                        {option.label}
                      </h3>
                      {option.badge && (
                        <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800 border border-amber-200">
                          {option.badge}
                        </span>
                      )}
                    </div>
                    <p
                      className={cn(
                        "text-[13px] md:text-[14px] leading-snug md:leading-relaxed",
                        variant === "dark" ? "text-neutral-300" : "text-gray-600"
                      )}
                    >
                      {option.description}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2 pt-1 min-w-[120px]">
                  {option.price && (
                    <div className="text-right">
                      <div
                        className={cn(
                          "text-[15px] md:text-base font-semibold",
                          variant === "dark" ? "text-neutral-50" : "text-gray-900"
                        )}
                      >
                        {option.price}
                      </div>
                      {option.priceSub && (
                        <div
                          className={cn(
                            "text-[11px] md:text-xs mt-0.5",
                            variant === "dark" ? "text-neutral-400" : "text-gray-600"
                          )}
                        >
                          {option.priceSub}
                        </div>
                      )}
                    </div>
                  )}

                  {isSelected && (
                    <div
                      className={cn(
                        "w-5 h-5 rounded-full flex items-center justify-center shadow-sm",
                        variant === "dark" ? "bg-[#E76F51]" : "bg-blue-500"
                      )}
                    >
                      <Check className="w-3 h-3 text-white" />
                    </div>
                  )}
                  {showToggle && !forceExpanded && (
                    <button
                      type="button"
                      className={cn(
                        "p-1 rounded-full border",
                        variant === "dark"
                          ? "border-white/10 bg-white/10 text-neutral-300 hover:text-neutral-100 hover:bg-white/20"
                          : "border-gray-200 bg-white/70 text-gray-400 hover:text-gray-600"
                      )}
                      onClick={(e) => {
                        e.stopPropagation();
                        setExpanded((prev) => !prev);
                      }}
                      aria-label={isExpanded ? "Hide details" : "Show details"}
                    >
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {isExpanded && (
              <div
                className={cn(
                  "border-t",
                  variant === "dark"
                    ? "border-white/10 bg-white/[0.03]"
                    : "border-gray-200 bg-gray-50/80"
                )}
              >
                <div className="px-5 py-4 space-y-4 flex flex-col h-full">
                  <div
                    className={cn(
                      "space-y-1.5",
                      forceExpanded && "min-h-[120px]"
                    )}
                  >
                    <p
                      className={cn(
                        "text-xs font-semibold uppercase tracking-wide",
                        variant === "dark" ? "text-neutral-400" : "text-gray-500"
                      )}
                    >
                      How this option helps you
                    </p>
                    <ul className="space-y-1.5">
                      {option.benefits.slice(0, 3).map((benefit, idx) => (
                        <li
                          key={idx}
                          className={cn(
                            "flex items-start gap-2 text-[13px]",
                            variant === "dark" ? "text-neutral-300" : "text-gray-700"
                          )}
                        >
                          <Check
                            className={cn(
                              "w-3.5 h-3.5 mt-0.5 flex-shrink-0",
                              variant === "dark" ? "text-emerald-400" : "text-emerald-500"
                            )}
                          />
                          <span>{benefit}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {option.services.length > 0 && (
                    <div
                      className={cn(
                        "pt-1 border-t mt-2",
                        variant === "dark" ? "border-white/10" : "border-gray-200",
                        forceExpanded && "min-h-[135px]"
                      )}
                    >
                      <p
                        className={cn(
                          "text-xs font-semibold uppercase tracking-wide mb-1.5",
                          variant === "dark" ? "text-neutral-400" : "text-gray-500"
                        )}
                      >
                        What’s typically included
                      </p>
                      <ul className="space-y-1">
                        {option.services.slice(0, 3).map((service, idx) => (
                          <li
                            key={idx}
                            className={cn(
                              "flex items-start gap-2 text-[12px]",
                              variant === "dark" ? "text-neutral-300" : "text-gray-700"
                            )}
                          >
                            <span
                              className={cn(
                                "w-1.5 h-1.5 rounded-full mt-1 flex-shrink-0",
                                variant === "dark" ? "bg-neutral-400" : "bg-gray-400"
                              )}
                            />
                            <span>{service}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {option.timeline && (
                    <p
                      className={cn(
                        "text-[12px] pt-1",
                        variant === "dark" ? "text-neutral-300" : "text-gray-600"
                      )}
                    >
                      <span className="font-semibold">Typical timeline:</span>{" "}
                      {option.timeline}
                    </p>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}

