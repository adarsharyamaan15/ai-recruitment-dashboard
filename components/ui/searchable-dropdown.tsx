import React, { useState, useRef, useEffect } from 'react';
import { Search, X, Plus } from 'lucide-react';
import { Button } from './button';
import { Input } from './input';

interface SearchableDropdownProps {
  options: string[];
  selectedValues: string[];
  onChange: (values: string[]) => void;
  maxSelections?: number;
  placeholder?: string;
  searchPlaceholder?: string;
  className?: string;
  error?: boolean;
}

export function SearchableDropdown({
  options,
  selectedValues,
  onChange,
  maxSelections,
  placeholder = "Select options",
  searchPlaceholder = "Search and press Enter to add...",
  className = '',
  error = false,
}: SearchableDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredOptions, setFilteredOptions] = useState<string[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const isMaxReached = maxSelections ? selectedValues.length >= maxSelections : false;

  // Filter options based on search term and exclude already selected ones
  useEffect(() => {
    const filtered = options.filter(option => 
      option.toLowerCase().includes(searchTerm.toLowerCase()) &&
      !selectedValues.includes(option)
    );
    setFilteredOptions(filtered);
  }, [searchTerm, options, selectedValues]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleAddOption = (option: string) => {
    if (!selectedValues.includes(option) && !isMaxReached) {
      onChange([...selectedValues, option]);
      setSearchTerm('');
      if (inputRef.current) {
        inputRef.current.focus();
      }
    }
  };

  const handleRemoveOption = (option: string) => {
    onChange(selectedValues.filter(v => v !== option));
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredOptions.length > 0) {
        handleAddOption(filteredOptions[0]);
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    if (!isOpen) {
      setIsOpen(true);
    }
  };

  const handleToggleDropdown = () => {
    setIsOpen(!isOpen);
    if (!isOpen) {
      setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.focus();
        }
      }, 100);
    } else {
      setSearchTerm('');
    }
  };

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {/* Selected Values Display */}
      <div className={`p-3 rounded-lg border-2 transition-all ${
        error ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-white'
      }`}>
        {maxSelections && (
          <div className="mb-2 text-sm text-gray-600">
            Selected: {selectedValues.length}/{maxSelections}
            {isMaxReached && (
              <span className="ml-2 text-orange-600 font-medium">
                Maximum selections reached
              </span>
            )}
          </div>
        )}

        {/* Selected Tags */}
        {selectedValues.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3">
            {selectedValues.map((value) => (
              <div
                key={value}
                className="flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium"
              >
                <span>{value}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveOption(value)}
                  className="ml-1 hover:bg-blue-200 rounded-full p-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Search Input */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            ref={inputRef}
            type="text"
            placeholder={isMaxReached ? "Maximum selections reached" : searchPlaceholder}
            value={searchTerm}
            onChange={handleInputChange}
            onKeyPress={handleKeyPress}
            onFocus={() => setIsOpen(true)}
            className="pl-10 pr-4"
            disabled={isMaxReached}
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleToggleDropdown}
            className="absolute right-1 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0"
          >
            <Plus className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-45' : ''}`} />
          </Button>
        </div>
      </div>

      {/* Dropdown Options */}
      {isOpen && !isMaxReached && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
          {filteredOptions.length > 0 ? (
            <div className="py-1">
              {filteredOptions.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => handleAddOption(option)}
                  className="w-full px-4 py-2 text-left hover:bg-gray-100 focus:bg-gray-100 focus:outline-none text-sm"
                >
                  {option}
                </button>
              ))}
            </div>
          ) : searchTerm ? (
            <div className="px-4 py-2 text-sm text-gray-500">
              No matching options found
            </div>
          ) : (
            <div className="px-4 py-2 text-sm text-gray-500">
              Start typing to search options
            </div>
          )}
        </div>
      )}

      {/* Placeholder when no selections */}
      {selectedValues.length === 0 && !isOpen && (
        <div className="text-gray-500 text-sm mt-2">
          {placeholder}
        </div>
      )}
    </div>
  );
}

export default SearchableDropdown;
