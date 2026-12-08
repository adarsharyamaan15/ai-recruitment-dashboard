import React from 'react';

interface Option {
  value: string;
  label: string;
  description?: string;
}

interface EnhancedMultiSelectProps {
  options: Option[];
  selectedValues: string[];
  onChange: (values: string[]) => void;
  maxSelections?: number;
  placeholder?: string;
  className?: string;
  error?: boolean;
}

export function EnhancedMultiSelect({
  options,
  selectedValues,
  onChange,
  maxSelections,
  placeholder,
  className = '',
  error = false,
}: EnhancedMultiSelectProps) {
  const isMaxReached = maxSelections ? selectedValues.length >= maxSelections : false;

  const handleOptionToggle = (value: string) => {
    if (selectedValues.includes(value)) {
      // Remove selection
      onChange(selectedValues.filter(v => v !== value));
    } else if (!isMaxReached) {
      // Add selection only if max not reached
      onChange([...selectedValues, value]);
    }
  };

  return (
    <div className={`p-3 sm:p-4 rounded-lg border-2 transition-all ${
      error ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-white'
    } ${className}`}>
      {maxSelections && (
        <div className="mb-3 text-sm text-gray-600">
          Selected: {selectedValues.length}/{maxSelections}
          {isMaxReached && (
            <span className="ml-2 text-orange-600 font-medium">
              Maximum selections reached
            </span>
          )}
        </div>
      )}
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
        {options.map((option) => {
          const isSelected = selectedValues.includes(option.value);
          const isDisabled = !isSelected && isMaxReached;
          
          return (
            <div
              key={option.value}
              className={`relative rounded-lg border-2 p-2 sm:p-3 transition-all cursor-pointer ${
                isSelected
                  ? 'border-blue-500 bg-blue-50'
                  : isDisabled
                  ? 'border-gray-200 bg-gray-100 opacity-50 cursor-not-allowed'
                  : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
              onClick={() => !isDisabled && handleOptionToggle(option.value)}
              role="checkbox"
              aria-checked={isSelected}
              aria-disabled={isDisabled}
              tabIndex={isDisabled ? -1 : 0}
              onKeyPress={(e) => {
                if (!isDisabled && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  handleOptionToggle(option.value);
                }
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <span className={`text-sm font-medium ${
                    isSelected ? 'text-blue-700' : isDisabled ? 'text-gray-400' : 'text-gray-700'
                  }`}>
                    {option.label}
                  </span>
                  {option.description && (
                    <p className={`text-xs mt-1 ${
                      isSelected ? 'text-blue-600' : isDisabled ? 'text-gray-400' : 'text-gray-500'
                    }`}>
                      {option.description}
                    </p>
                  )}
                </div>
                {isSelected && (
                  <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center ml-2">
                    <div className="w-2 h-2 bg-white rounded-full"></div>
                  </div>
                )}
                {isDisabled && (
                  <div className="w-4 h-4 bg-gray-300 rounded-full ml-2 opacity-50"></div>
                )}
              </div>
            </div>
          );
        })}
      </div>
      
      {placeholder && selectedValues.length === 0 && (
        <div className="text-gray-500 text-sm mt-2">
          {placeholder}
        </div>
      )}
    </div>
  );
}

export default EnhancedMultiSelect; 