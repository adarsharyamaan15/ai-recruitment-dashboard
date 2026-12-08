/**
 * Normalizes an email address for consistent storage and lookup
 * - Trims whitespace
 * - Converts to lowercase
 * - Removes extra spaces
 */
export function normalizeEmail(email: string): string {
  if (!email || typeof email !== 'string') {
    return '';
  }
  
  return email.trim().toLowerCase();
}

/**
 * Validates email format and returns detailed validation results
 */
export function validateEmail(email: string) {
  const errors: string[] = [];
  const suggestions: string[] = [];
  
  if (!email || typeof email !== 'string') {
    errors.push('Email is required');
    return { isValid: false, error: 'Email is required', errors, suggestions };
  }
  
  const trimmedEmail = email.trim();
  if (trimmedEmail.length === 0) {
    errors.push('Email cannot be empty');
    return { isValid: false, error: 'Email cannot be empty', errors, suggestions };
  }
  
  // Basic email format validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmedEmail)) {
    errors.push('Invalid email format');
    suggestions.push('Please enter a valid email address (e.g., user@example.com)');
    return { isValid: false, error: 'Invalid email format', errors, suggestions };
  }
  
  // Check for common typos in domain
  const domain = trimmedEmail.split('@')[1]?.toLowerCase();
  if (domain) {
    const commonDomains = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com'];
    const commonTypos: { [key: string]: string } = {
      'gmial.com': 'gmail.com',
      'gmai.com': 'gmail.com',
      'gmail.co': 'gmail.com',
      'yahooo.com': 'yahoo.com',
      'yaho.com': 'yahoo.com',
      'hotmial.com': 'hotmail.com',
      'hotmai.com': 'hotmail.com',
      'outlok.com': 'outlook.com',
      'outloo.com': 'outlook.com'
    };
    
    if (commonTypos[domain]) {
      suggestions.push(`Did you mean ${trimmedEmail.replace(domain, commonTypos[domain])}?`);
    }
  }
  
  return { isValid: true, error: null, errors, suggestions };
}

export function validateEmailRealTime(email: string) {
  return validateEmail(email);
} 