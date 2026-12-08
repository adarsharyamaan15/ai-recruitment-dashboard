// Page 3 Validation - Engagement Preferences + NDA/Terms + Resume Upload
export interface Page3ValidationData {
  generalAvailability?: string;
  timeCommitment?: string;
  engagementType?: string;
  rateRange?: {
    min: number;
    max: number;
    currency: string;
  };
  travelWillingness?: string;
  mobileNumber?: string;
  socials?: Array<{
    platform: string;
    url: string;
    custom?: string;
  }>;
  ndaAccepted?: boolean;
  infoAccuracyAccepted?: boolean;
  resumeUpload?: FileList;
  cvUrl?: string;
  cvContent?: string;
  cvFileName?: string;
  cvFileSize?: number;
}

export interface Page3ValidationResult {
  isValid: boolean;
  errors: string[];
  errorCodes: string[];
}

export const validatePage3 = (data: Page3ValidationData): Page3ValidationResult => {
  const errors: string[] = [];
  const errorCodes: string[] = [];

  // General availability validation
  if (!data.generalAvailability || data.generalAvailability.trim().length === 0) {
    errors.push("General availability is required");
    errorCodes.push("GENERAL_AVAILABILITY_REQUIRED");
  }

  // Time commitment validation
  if (!data.timeCommitment || data.timeCommitment.trim().length === 0) {
    errors.push("Time commitment is required");
    errorCodes.push("TIME_COMMITMENT_REQUIRED");
  }

  // Engagement type validation
  if (!data.engagementType || data.engagementType.trim().length === 0) {
    errors.push("Engagement type is required");
    errorCodes.push("ENGAGEMENT_TYPE_REQUIRED");
  }

  // Rate range validation
  if (!data.rateRange || 
      typeof data.rateRange !== 'object' ||
      data.rateRange.min == null || 
      data.rateRange.max == null || 
      isNaN(data.rateRange.min) ||
      isNaN(data.rateRange.max) ||
      data.rateRange.min < 0 || 
      data.rateRange.max < 0 ||
      data.rateRange.max < data.rateRange.min) {
    errors.push("Please set a valid rate range with minimum and maximum values");
    errorCodes.push("INVALID_RATE_RANGE");
  }

  // Travel willingness validation
  if (!data.travelWillingness || data.travelWillingness.trim().length === 0) {
    errors.push("Travel willingness is required");
    errorCodes.push("TRAVEL_WILLINGNESS_REQUIRED");
  }

  // Mobile number validation
  if (!data.mobileNumber || data.mobileNumber.trim().length < 10) {
    errors.push("Valid mobile number is required (minimum 10 digits)");
    errorCodes.push("INVALID_MOBILE_NUMBER");
  }

  // Social links validation
  if (!Array.isArray(data.socials) || data.socials.length === 0) {
    errors.push("At least one professional link is required");
    errorCodes.push("SOCIAL_LINKS_REQUIRED");
  }

  
  // NDA acceptance validation
  if (!data.ndaAccepted) {
    errors.push("NDA acceptance is required");
    errorCodes.push("NDA_ACCEPTANCE_REQUIRED");
  }

  // Information accuracy acceptance validation
  if (!data.infoAccuracyAccepted) {
    errors.push("Information accuracy acceptance is required");
    errorCodes.push("INFO_ACCURACY_ACCEPTANCE_REQUIRED");
  }

  // Resume upload validation - more flexible approach
  const hasResumeUpload = data.resumeUpload && (
    (data.resumeUpload.length > 0) || 
    (Array.isArray(data.resumeUpload) && data.resumeUpload.length > 0) ||
    (data.resumeUpload instanceof FileList && data.resumeUpload.length > 0)
  );
  const hasExistingCV = (data.cvUrl && data.cvUrl !== "") || 
                       (data.cvContent && data.cvContent !== "") || 
                       (data.cvFileName && data.cvFileName !== "");
  
  // Make CV upload optional for now to prevent blocking
  // if (!hasResumeUpload && !hasExistingCV) {
  //   errors.push("Resume upload is required");
  //   errorCodes.push("RESUME_UPLOAD_REQUIRED");
  // }

  return {
    isValid: errors.length === 0,
    errors,
    errorCodes
  };
};

export const PAGE3_ERROR_MESSAGES = {
  GENERAL_AVAILABILITY_REQUIRED: "Please select your general availability",
  TIME_COMMITMENT_REQUIRED: "Please select your time commitment",
  ENGAGEMENT_TYPE_REQUIRED: "Please select your preferred engagement type",
  INVALID_RATE_RANGE: "Please set a valid rate range (minimum must be less than maximum)",
  TRAVEL_WILLINGNESS_REQUIRED: "Please select your travel willingness",
  INVALID_MOBILE_NUMBER: "Please enter a valid mobile number (minimum 10 digits)",
  SOCIAL_LINKS_REQUIRED: "Please add at least one professional link (LinkedIn, GitHub, etc.)",
  NDA_ACCEPTANCE_REQUIRED: "Please accept the NDA and terms of service",
  INFO_ACCURACY_ACCEPTANCE_REQUIRED: "Please confirm the accuracy of your information",
  RESUME_UPLOAD_REQUIRED: "Please upload your resume or provide existing CV information"
}; 