"use client";

import React, { useState, useEffect } from 'react';
import { useAISuggestions } from '@/lib/ai-suggestions';
import { AISuggestionBox } from '@/components/ui/ai-suggestion-box';
import { Button } from '@/components/ui/button';
import { Lightbulb } from 'lucide-react';

interface AIFieldWrapperProps {
  children: React.ReactNode;
  fieldName: string;
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
  showSuggestionButton?: boolean;
  minLengthForSuggestion?: number;
}

export function AIFieldWrapper({
  children,
  fieldName,
  value,
  onValueChange,
  className = "",
  showSuggestionButton = true,
  minLengthForSuggestion = 10
}: AIFieldWrapperProps) {
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);

  const {
    suggestion,
    triggerSuggestion,
    clearSuggestion,
    setShouldFetch
  } = useAISuggestions(fieldName, value, 1500); // 1.5 second debounce

  // No auto-trigger - only manual activation

  // Apply AI suggestion
  const handleApplySuggestion = () => {
    if (suggestion.text) {
      onValueChange(suggestion.text);
      clearSuggestion();
    }
  };

  // Dismiss suggestion
  const handleDismissSuggestion = () => {
    clearSuggestion();
  };

  // Manually trigger suggestion
  const handleManualTrigger = () => {
    if (value.length >= minLengthForSuggestion) {
      setShowSuggestions(true);
      triggerSuggestion();
    }
  };

  return (
    <div className={`space-y-2 ${className}`}>
      {/* Field without auto-trigger */}
      <div>
        {children}
      </div>

      {/* Manual suggestion trigger button */}
      {showSuggestionButton && value.length >= minLengthForSuggestion && !suggestion.text && !suggestion.loading && (
        <div className="flex justify-end">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleManualTrigger}
            className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 text-xs px-2 py-1 h-7"
          >
            <Lightbulb className="w-3 h-3 mr-1" />
            Enhance with AI
          </Button>
        </div>
      )}

      {/* AI Suggestion Box */}
      <AISuggestionBox
        suggestion={suggestion}
        onApply={handleApplySuggestion}
        onDismiss={handleDismissSuggestion}
        fieldName={fieldName}
      />
    </div>
  );
} 