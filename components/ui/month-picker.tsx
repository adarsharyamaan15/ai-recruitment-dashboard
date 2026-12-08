"use client";

import React, { useState, useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './button';

interface MonthPickerProps {
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  className?: string;
  placeholder?: string;
}

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export function MonthPicker({ value, onChange, min, max, className = "", placeholder }: MonthPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [showYearInput, setShowYearInput] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Parse current value
  useEffect(() => {
    if (value) {
      const [year, month] = value.split('-').map(Number);
      if (year && month) {
        setCurrentYear(year);
        setCurrentMonth(month - 1); // month is 0-indexed
      }
    }
  }, [value]);

  // Parse min and max values
  useEffect(() => {
    if (min) {
      const [minYear, minMonth] = min.split('-').map(Number);
      if (minYear && minMonth) {
        // Set current view to min date if current value is before min
        if (value && value < min) {
          setCurrentYear(minYear);
          setCurrentMonth(minMonth - 1);
        }
      }
    }
    
    if (max) {
      const [maxYear, maxMonth] = max.split('-').map(Number);
      if (maxYear && maxMonth) {
        // Set current view to max date if current value is after max
        if (value && value > max) {
          setCurrentYear(maxYear);
          setCurrentMonth(maxMonth - 1);
        }
      }
    }
  }, [min, max, value]);

  const handleMonthSelect = (monthIndex: number) => {
    const selectedValue = `${currentYear}-${String(monthIndex + 1).padStart(2, '0')}`;
    onChange(selectedValue);
    setIsOpen(false);
  };

  const handleYearChange = (direction: 'prev' | 'next') => {
    const newYear = direction === 'prev' ? currentYear - 1 : currentYear + 1;
    
    // Check min year limit
    if (min) {
      const [minYear] = min.split('-').map(Number);
      if (minYear && newYear < minYear) return;
    }
    
    // Check max year limit
    if (max) {
      const [maxYear] = max.split('-').map(Number);
      if (maxYear && newYear > maxYear) return;
    }
    
    setCurrentYear(newYear);
  };

  const handleYearInputChange = (newYear: number) => {
    // Check min year limit
    if (min) {
      const [minYear] = min.split('-').map(Number);
      if (minYear && newYear < minYear) return;
    }
    
    // Check max year limit
    if (max) {
      const [maxYear] = max.split('-').map(Number);
      if (maxYear && newYear > maxYear) return;
    }
    
    setCurrentYear(newYear);
    setShowYearInput(false);
  };

  const handleYearInputBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const input = e.target as HTMLInputElement;
    const year = parseInt(input.value);
    if (!isNaN(year)) {
      handleYearInputChange(year);
    }
  };

  const handleYearInputKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      const input = e.target as HTMLInputElement;
      const year = parseInt(input.value);
      handleYearInputChange(year);
    }
  };

  const handleMonthChange = (direction: 'prev' | 'next') => {
    if (direction === 'prev') {
      if (currentMonth === 0) {
        setCurrentMonth(11);
        setCurrentYear(prev => prev - 1);
      } else {
        setCurrentMonth(prev => prev - 1);
      }
    } else {
      if (currentMonth === 11) {
        setCurrentMonth(0);
        setCurrentYear(prev => prev + 1);
      } else {
        setCurrentMonth(prev => prev + 1);
      }
    }
  };

  const isMonthDisabled = (monthIndex: number) => {
    const monthValue = `${currentYear}-${String(monthIndex + 1).padStart(2, '0')}`;
    
    // Check min date
    if (min && monthValue < min) return true;
    
    // Check max date
    if (max && monthValue > max) return true;
    
    return false;
  };

  const formatDisplayValue = (value: string) => {
    if (!value) return placeholder || 'Select month';
    const [year, month] = value.split('-').map(Number);
    if (year && month) {
      return `${months[month - 1]} ${year}`;
    }
    return placeholder || 'Select month';
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      <Button
        type="button"
        variant="outline"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full justify-between text-left font-normal"
      >
        <span className={value ? 'text-gray-900' : 'text-gray-500'}>
          {formatDisplayValue(value)}
        </span>
        <ChevronRight className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-90' : ''}`} />
      </Button>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg p-4">
          {/* Year Navigation */}
          <div className="mb-4">
            <div className="text-sm font-medium text-gray-700 mb-2 text-center">Year</div>
            <div className="flex items-center justify-between">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleYearChange('prev')}
                className="h-8 w-8 p-0"
                disabled={min ? currentYear <= parseInt(min.split('-')[0]) : false}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              
              {showYearInput ? (
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={min ? min.split('-')[0] : "1900"}
                    max={max ? max.split('-')[0] : "2100"}
                    defaultValue={currentYear}
                    className="w-16 h-8 text-center text-sm border border-gray-300 rounded px-2"
                    onKeyPress={handleYearInputKeyPress}
                    onBlur={handleYearInputBlur}
                    autoFocus
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowYearInput(false)}
                    className="h-8 w-8 p-0"
                  >
                    ✕
                  </Button>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowYearInput(true)}
                  className="h-8 px-3 font-medium"
                  title="Click to enter year manually"
                >
                  {currentYear}
                </Button>
              )}
              
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleYearChange('next')}
                className="h-8 w-8 p-0"
                disabled={max ? currentYear >= parseInt(max.split('-')[0]) : false}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Month Grid */}
          <div className="mb-4">
            <div className="text-sm font-medium text-gray-700 mb-2 text-center">Month</div>
            <div className="grid grid-cols-3 gap-2">
            {months.map((month, index) => {
              const isSelected = value === `${currentYear}-${String(index + 1).padStart(2, '0')}`;
              const isDisabled = isMonthDisabled(index);
              
              return (
                <Button
                  key={index}
                  type="button"
                  variant={isSelected ? "default" : "ghost"}
                  size="sm"
                  onClick={() => !isDisabled && handleMonthSelect(index)}
                  disabled={isDisabled}
                  className={`h-10 text-sm ${
                    isSelected 
                      ? 'bg-blue-600 text-white hover:bg-blue-700' 
                      : isDisabled 
                        ? 'text-gray-400 cursor-not-allowed' 
                        : 'hover:bg-gray-100'
                  }`}
                >
                  {month.slice(0, 3)}
                </Button>
              );
            })}
            </div>
          </div>

          {/* Month Navigation */}
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-200">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => handleMonthChange('prev')}
              className="text-sm"
            >
              <ChevronLeft className="h-4 w-4 mr-1" />
              Previous Month
            </Button>
            <span className="text-sm font-medium text-gray-700">
              {months[currentMonth]} {currentYear}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => handleMonthChange('next')}
              className="text-sm"
            >
              Next Month
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
} 