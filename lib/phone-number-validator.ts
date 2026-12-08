/**
 * Utility functions to detect and validate phone numbers in messages
 */

/**
 * Detects phone numbers in a text string
 * Supports various formats:
 * - 10+ digit numbers (with or without spaces, dashes, parentheses)
 * - International formats (+country code)
 * - Common separators: spaces, dashes, dots, parentheses
 */
export function containsPhoneNumber(text: string): boolean {
  if (!text || typeof text !== 'string') return false;

  // Remove common words that might contain numbers but aren't phone numbers
  const normalizedText = text.toLowerCase();
  
  // Common false positives to exclude
  const falsePositives = [
    'version', 'v1', 'v2', 'v3', 'v4', 'v5',
    'chapter', 'page', 'section',
    'ip address', 'ip:', 'ip-',
    'date', 'time', 'year', 'month',
    'zip code', 'postal code', 'pin code',
    'id:', 'id#', 'reference', 'ref:',
  ];

  // Check for false positives first
  for (const fp of falsePositives) {
    if (normalizedText.includes(fp)) {
      // If it's a false positive context, skip this check
      const fpIndex = normalizedText.indexOf(fp);
      const beforeContext = normalizedText.substring(Math.max(0, fpIndex - 10), fpIndex);
      const afterContext = normalizedText.substring(fpIndex + fp.length, Math.min(normalizedText.length, fpIndex + fp.length + 10));
      
      // If there's a number near the false positive, it's likely not a phone number
      if (/\d{4,}/.test(beforeContext + afterContext)) {
        continue; // Skip this false positive check
      }
    }
  }

  // Pattern 1: 10+ consecutive digits (most common)
  const consecutiveDigits = /\d{10,}/;
  if (consecutiveDigits.test(text)) {
    // Check if it's part of a larger number that might be a reference code
    const matches = text.match(/\d{10,}/g);
    if (matches) {
      for (const match of matches) {
        // If it's 10-15 digits and not part of a longer alphanumeric code, it's likely a phone
        if (match.length >= 10 && match.length <= 15) {
          // Check if surrounded by letters (likely a code, not a phone)
          const matchIndex = text.indexOf(match);
          const before = text.substring(Math.max(0, matchIndex - 1), matchIndex);
          const after = text.substring(matchIndex + match.length, matchIndex + match.length + 1);
          
          // If not surrounded by letters, it's likely a phone number
          if (!/[a-zA-Z]/.test(before) && !/[a-zA-Z]/.test(after)) {
            return true;
          }
        }
      }
    }
  }

  // Pattern 2: Phone numbers with separators (spaces, dashes, dots, parentheses)
  // Examples: (123) 456-7890, 123-456-7890, 123.456.7890, +1 123 456 7890
  const phonePatterns = [
    /\+?\d{1,4}[\s\-\.]?\(?\d{1,4}\)?[\s\-\.]?\d{1,4}[\s\-\.]?\d{1,4}[\s\-\.]?\d{1,9}/, // International format
    /\(?\d{3}\)?[\s\-\.]?\d{3}[\s\-\.]?\d{4}/, // US/Canada format
    /\d{3}[\s\-\.]\d{3}[\s\-\.]\d{4}/, // Standard format with separators
    /\d{4}[\s\-\.]\d{3}[\s\-\.]\d{3}/, // Alternative format
    /\+?\d{10,15}/, // 10-15 digits with optional country code
  ];

  for (const pattern of phonePatterns) {
    if (pattern.test(text)) {
      // Additional validation: check if it's not part of a date, version number, etc.
      const match = text.match(pattern);
      if (match) {
        const matchedText = match[0];
        // Exclude if it looks like a date (contains common date separators in date context)
        if (!/^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}$/.test(matchedText)) {
          // Exclude if it's clearly a version number or reference
          if (!/^v\d+$/i.test(matchedText) && !/^#\d+$/.test(matchedText)) {
            return true;
          }
        }
      }
    }
  }

  // Pattern 3: Indian phone number formats
  // Examples: +91 98765 43210, 98765-43210, 9876543210
  const indianPhonePattern = /(\+91[\s\-]?)?[6-9]\d{9}/;
  if (indianPhonePattern.test(text)) {
    return true;
  }

  // Pattern 4: Common phone number keywords followed by numbers
  const phoneKeywords = [
    /\b(phone|mobile|cell|tel|call|whatsapp|contact)\s*[:\-]?\s*\d{10,}/i,
    /\b\d{10,}\s*(phone|mobile|cell|tel|number)/i,
  ];

  for (const pattern of phoneKeywords) {
    if (pattern.test(text)) {
      return true;
    }
  }

  return false;
}

/**
 * Sanitizes phone numbers from text by replacing them with [Phone number removed]
 */
export function sanitizePhoneNumbers(text: string): string {
  if (!text || typeof text !== 'string') return text;

  // Replace phone number patterns with placeholder
  let sanitized = text;

  // Replace consecutive 10+ digit numbers
  sanitized = sanitized.replace(/\d{10,}/g, (match) => {
    if (match.length >= 10 && match.length <= 15) {
      return '[Phone number removed]';
    }
    return match;
  });

  // Replace phone patterns with separators
  sanitized = sanitized.replace(
    /\+?\d{1,4}[\s\-\.]?\(?\d{1,4}\)?[\s\-\.]?\d{1,4}[\s\-\.]?\d{1,4}[\s\-\.]?\d{1,9}/g,
    '[Phone number removed]'
  );
  sanitized = sanitized.replace(/\(?\d{3}\)?[\s\-\.]?\d{3}[\s\-\.]?\d{4}/g, '[Phone number removed]');
  sanitized = sanitized.replace(/\d{3}[\s\-\.]\d{3}[\s\-\.]\d{4}/g, '[Phone number removed]');
  sanitized = sanitized.replace(/(\+91[\s\-]?)?[6-9]\d{9}/g, '[Phone number removed]');

  // Replace phone keywords with numbers
  sanitized = sanitized.replace(
    /\b(phone|mobile|cell|tel|call|whatsapp|contact)\s*[:\-]?\s*\d{10,}/gi,
    '[Phone number removed]'
  );
  sanitized = sanitized.replace(
    /\b\d{10,}\s*(phone|mobile|cell|tel|number)/gi,
    '[Phone number removed]'
  );

  return sanitized;
}

