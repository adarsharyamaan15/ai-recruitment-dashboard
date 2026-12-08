// Page 1 Validation - Domain Expertise
export interface Page1ValidationData {
  coreCapability?: string;
  subSpecialities?: string[];
  industryExpertise?: string[];
  positioningStatement?: string;
}

export interface Page1ValidationResult {
  isValid: boolean;
  errors: string[];
  errorCodes: string[];
}

export const validatePage1 = (data: Page1ValidationData): Page1ValidationResult => {
  const errors: string[] = [];
  const errorCodes: string[] = [];

  // Core capability validation
  if (!data.coreCapability || data.coreCapability.trim().length === 0) {
    errors.push("Core capability is required");
    errorCodes.push("CORE_CAPABILITY_REQUIRED");
  }

  // Sub-specialities validation
  if (!Array.isArray(data.subSpecialities) || data.subSpecialities.length === 0) {
    errors.push("At least one sub-speciality is required");
    errorCodes.push("SUB_SPECIALITIES_REQUIRED");
  }

  // Industry expertise validation
  if (!Array.isArray(data.industryExpertise) || data.industryExpertise.length === 0) {
    errors.push("At least one industry expertise is required");
    errorCodes.push("INDUSTRY_EXPERTISE_REQUIRED");
  }

  // Positioning statement validation
  if (!data.positioningStatement || data.positioningStatement.trim().length < 10) {
    errors.push("Positioning statement must be at least 10 characters long");
    errorCodes.push("POSITIONING_STATEMENT_TOO_SHORT");
  }
  
  if (data.positioningStatement && data.positioningStatement.trim().length > 200) {
    errors.push("Positioning statement must be 200 characters or less");
    errorCodes.push("POSITIONING_STATEMENT_TOO_LONG");
  }

  return {
    isValid: errors.length === 0,
    errors,
    errorCodes
  };
};

export const PAGE1_ERROR_MESSAGES = {
  CORE_CAPABILITY_REQUIRED: "Please select your core capability",
  SUB_SPECIALITIES_REQUIRED: "Please select at least one sub-speciality",
  INDUSTRY_EXPERTISE_REQUIRED: "Please select at least one industry expertise",
  POSITIONING_STATEMENT_TOO_SHORT: "Please provide a positioning statement (minimum 10 characters)",
  POSITIONING_STATEMENT_TOO_LONG: "Positioning statement must be 200 characters or less"
}; 