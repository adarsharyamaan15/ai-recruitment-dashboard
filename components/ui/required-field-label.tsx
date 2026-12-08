import React from 'react';
import { FormLabel } from '@/components/ui/form';

interface RequiredFieldLabelProps {
  htmlFor?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function RequiredFieldLabel({
  htmlFor,
  required = false,
  children,
  className = '',
}: RequiredFieldLabelProps) {
  return (
    <FormLabel
      htmlFor={htmlFor}
      className={`text-lg sm:text-xl font-semibold ${className}`}
    >
      {children}
      {required && (
        <span
          className="text-red-500 ml-1"
          aria-label="Required field"
          title="This field is required"
        >
          *
        </span>
      )}
    </FormLabel>
  );
}

export default RequiredFieldLabel; 