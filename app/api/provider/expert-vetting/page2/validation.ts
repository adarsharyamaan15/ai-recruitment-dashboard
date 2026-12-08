// Page 2 Validation - Communication Style
export interface Page2ValidationData {
  tonePreference?: string;
  advisoryTypes?: string[];
  languages?: string[];
}

export interface Page2ValidationResult {
  isValid: boolean;
  errors: string[];
  errorCodes: string[];
}

export const validatePage2 = (data: Page2ValidationData): Page2ValidationResult => {
  const errors: string[] = [];
  const errorCodes: string[] = [];

  // Tone preference validation
  if (!data.tonePreference || data.tonePreference.trim().length === 0) {
    errors.push("Tone preference is required");
    errorCodes.push("TONE_PREFERENCE_REQUIRED");
  }

  // Advisory types validation - now optional
  const advisoryTypes = Array.isArray(data.advisoryTypes)
    ? data.advisoryTypes.filter((v) => typeof v === 'string' && v.trim().length > 0)
    : [];
  // Advisory types are now optional, so no validation error if empty

  // Languages validation
  const languages = Array.isArray(data.languages)
    ? data.languages.filter((v) => typeof v === 'string' && v.trim().length > 0)
    : [];
  if (languages.length === 0) {
    errors.push("At least one language is required");
    errorCodes.push("LANGUAGES_REQUIRED");
  }

  return {
    isValid: errors.length === 0,
    errors,
    errorCodes
  };
};

export const PAGE2_ERROR_MESSAGES = {
  TONE_PREFERENCE_REQUIRED: "Please select your preferred communication tone",
  ADVISORY_TYPES_REQUIRED: "Please select at least one advisory type",
  LANGUAGES_REQUIRED: "Please select at least one language"
}; 