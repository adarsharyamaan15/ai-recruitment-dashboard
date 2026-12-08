"use client";

import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, CalendarIcon } from 'lucide-react';
import { Button } from './button';
import { Popover, PopoverContent, PopoverTrigger } from './popover';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths, startOfWeek, endOfWeek } from 'date-fns';
import { cn } from '@/lib/utils';

interface DatePickerProps {
  value: Date | undefined;
  onChange: (date: Date | undefined) => void;
  min?: Date;
  max?: Date;
  className?: string;
  placeholder?: string;
  defaultMonth?: Date;
}

const daysOfWeek = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export function DatePicker({ value, onChange, min, max, className = "", placeholder, defaultMonth }: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  
  // Initialize current month
  const getInitialMonth = () => {
    if (defaultMonth) return defaultMonth;
    if (value) return value;
    return new Date();
  };
  
  const [currentMonth, setCurrentMonth] = useState(getInitialMonth());

  // Update current month when value or defaultMonth changes
  useEffect(() => {
    if (value) {
      setCurrentMonth(value);
    } else if (defaultMonth) {
      setCurrentMonth(defaultMonth);
    }
  }, [value, defaultMonth]);

  const handleDateSelect = (date: Date) => {
    if (isDateDisabled(date)) {
      return;
    }
    onChange(date);
    setIsOpen(false);
  };

  const handleMonthChange = (direction: 'prev' | 'next') => {
    setCurrentMonth(prev => {
      const newMonth = direction === 'prev' ? subMonths(prev, 1) : addMonths(prev, 1);
      
      if (min && newMonth < startOfMonth(min)) return prev;
      if (max && newMonth > endOfMonth(max)) return prev;
      
      return newMonth;
    });
  };

  const isDateDisabled = (date: Date) => {
    const normalizeDate = (d: Date) => {
      const normalized = new Date(d);
      normalized.setHours(0, 0, 0, 0);
      return normalized;
  };

    const normalizedDate = normalizeDate(date);
    
    if (min) {
      const normalizedMin = normalizeDate(min);
      if (normalizedDate < normalizedMin) return true;
    }
    
    if (max) {
      const normalizedMax = normalizeDate(max);
      if (normalizedDate > normalizedMax) return true;
    }
    
    return false;
  };

  const formatDisplayValue = (date: Date | undefined) => {
    if (!date) return placeholder || 'Pick a date';
    return format(date, "PPP");
  };

  const getCalendarDays = () => {
    const start = startOfWeek(startOfMonth(currentMonth));
    const end = endOfWeek(endOfMonth(currentMonth));
    return eachDayOfInterval({ start, end });
  };

  // When opening, set to defaultMonth if provided
  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (open && defaultMonth && !value) {
      setCurrentMonth(defaultMonth);
    }
  };

  return (
    <div className={cn("relative", className)}>
      <Popover open={isOpen} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild>
      <Button
        type="button"
        variant="outline"
            className={cn(
              "w-full justify-between text-left font-normal",
              !value && "text-muted-foreground"
            )}
      >
        <div className="flex items-center">
          <CalendarIcon className="mr-2 h-4 w-4" />
              <span>{formatDisplayValue(value)}</span>
        </div>
            <ChevronRight className={cn("h-4 w-4 transition-transform", isOpen && "rotate-90")} />
      </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0 !bg-white bg-opacity-100" align="start">
          <div className="p-4">
          {/* Header with Month/Year Navigation */}
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleMonthChange('prev')}
                className="h-8 w-8 p-0"
                disabled={min ? currentMonth <= startOfMonth(min) : false}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-700">
                    {format(currentMonth, 'MMMM yyyy')}
                </span>
                </div>
              
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleMonthChange('next')}
                className="h-8 w-8 p-0"
                disabled={max ? currentMonth >= endOfMonth(max) : false}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Calendar Grid */}
          <div className="mb-4">
            {/* Days of Week Header */}
            <div className="grid grid-cols-7 gap-1 mb-2">
              {daysOfWeek.map((day) => (
                  <div 
                    key={day} 
                    className="text-xs font-medium text-gray-500 text-center h-6 flex items-center justify-center"
                  >
                  {day}
                </div>
              ))}
            </div>
            
            {/* Calendar Days */}
            <div className="grid grid-cols-7 gap-1">
              {getCalendarDays().map((date, index) => {
                const isCurrentMonth = isSameMonth(date, currentMonth);
                const isSelected = value && isSameDay(date, value);
                const isDisabled = isDateDisabled(date);
                
                return (
                  <Button
                    key={index}
                    type="button"
                    variant={isSelected ? "default" : "ghost"}
                    size="sm"
                      onClick={() => handleDateSelect(date)}
                    disabled={isDisabled}
                      className={cn(
                        "h-8 w-8 p-0 text-sm",
                        isSelected && "bg-blue-600 text-white hover:bg-blue-700",
                        !isCurrentMonth && "text-gray-400",
                        isDisabled && "text-gray-400 cursor-not-allowed opacity-50",
                        !isSelected && !isDisabled && isCurrentMonth && "hover:bg-gray-100"
                      )}
                  >
                    {format(date, 'd')}
                  </Button>
                );
              })}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-gray-200">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                const today = new Date();
                if (!isDateDisabled(today)) {
                  handleDateSelect(today);
                }
              }}
              disabled={isDateDisabled(new Date())}
              className="text-xs"
            >
              Today
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setIsOpen(false)}
              className="text-xs"
            >
              Cancel
            </Button>
          </div>
        </div>
        </PopoverContent>
      </Popover>
    </div>
  );
} 
