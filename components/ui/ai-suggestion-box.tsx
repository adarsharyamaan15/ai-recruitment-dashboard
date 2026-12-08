"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Lightbulb, Loader2, Check, X, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface AISuggestionBoxProps {
  suggestion: {
    text: string;
    loading: boolean;
    error: string | null;
  };
  onApply: () => void;
  onDismiss: () => void;
  fieldName: string;
  className?: string;
}

export function AISuggestionBox({ 
  suggestion, 
  onApply, 
  onDismiss, 
  fieldName,
  className = "" 
}: AISuggestionBoxProps) {
  if (!suggestion.text && !suggestion.loading) {
    return null;
  }

  const getFieldIcon = (fieldName: string) => {
    switch (fieldName.toLowerCase()) {
      case 'bio':
        return '👤';
      case 'experience':
        return '💼';
      case 'expertise':
        return '🎯';
      case 'pricing':
        return '💰';
      case 'videourl':
        return '🎥';
      default:
        return '💡';
    }
  };

  const getFieldExplanation = (fieldName: string) => {
    switch (fieldName.toLowerCase()) {
      case 'bio':
        return "AI analyzes your bio to suggest improvements that make you more attractive to potential clients, focusing on clarity, professionalism, and results.";
      case 'experience':
        return "AI reviews your experience to suggest better formatting, highlighting key achievements and quantifying your impact for maximum client appeal.";
      case 'expertise':
        return "AI evaluates your expertise description to suggest ways to better communicate your skills and make you stand out to clients.";
      case 'pricing':
        return "AI considers market trends and your value proposition to suggest optimal pricing strategies that attract quality clients.";
      case 'videourl':
        return "AI evaluates your video URL to suggest ways to create more engaging and professional video introductions that showcase your expertise.";
      default:
        return "AI analyzes your input to provide suggestions that improve clarity, professionalism, and client appeal.";
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 10, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -10, scale: 0.95 }}
        transition={{ duration: 0.2 }}
        className={`mt-3 ${className}`}
      >
        <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              {/* Icon */}
              <div className="flex-shrink-0 mt-1">
                <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 flex items-center justify-center text-white text-sm">
                  {suggestion.loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <span>{getFieldIcon(fieldName)}</span>
                  )}
                </div>
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2">
                  <Badge variant="secondary" className="bg-blue-100 text-blue-700 border-blue-200">
                    AI Enhanced
                  </Badge>
                  {suggestion.error && (
                    <Badge variant="outline" className="text-orange-600 border-orange-200">
                      Fallback
                    </Badge>
                  )}
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <HelpCircle className="w-4 h-4 text-gray-400 cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs bg-white border border-gray-200 shadow-lg">
                        <p className="text-gray-800">{getFieldExplanation(fieldName)}</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>

                {/* Suggestion Text */}
                <div className="text-sm text-gray-700 leading-relaxed">
                  {suggestion.loading ? (
                    <div className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                      <span className="text-gray-500">Generating suggestion...</span>
                    </div>
                  ) : (
                    <p>{suggestion.text}</p>
                  )}
                </div>

                {/* Action Buttons */}
                {!suggestion.loading && suggestion.text && (
                  <div className="flex flex-col sm:flex-row gap-2 mt-3">
                    <Button
                      size="sm"
                      onClick={onApply}
                      className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white text-xs px-3 py-1 h-8"
                    >
                      <Check className="w-3 h-3 mr-1" />
                      Use This Suggestion:
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={onDismiss}
                      className="text-xs px-3 py-1 h-8 border-gray-300 text-gray-600 hover:bg-gray-50"
                    >
                      <X className="w-3 h-3 mr-1" />
                      Dismiss
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </AnimatePresence>
  );
} 