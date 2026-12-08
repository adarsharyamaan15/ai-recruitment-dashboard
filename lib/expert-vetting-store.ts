import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

// Define the form data interface
export interface ExpertVettingFormData {
  // Page 1: Domain Expertise
  coreCapability: string;
  subSpecialities: string[];
  industryExpertise: string[];
  positioningStatement: string;
  
  // Page 2: Communication Style
  tonePreference: string;
  advisoryTypes: string[];
  languages: string[];
  
  // Page 3: Engagement Preferences
  generalAvailability: string;
  timeCommitment: string;
  engagementType: string;
  rateRange: {
    min: number;
    max: number;
    currency: string;
  };
  travelWillingness: string;
  mobileNumber: string;
  socials: Array<{
    platform: string;
    url: string;
    custom?: string;
  }>;
  
  ndaAccepted: boolean;
  infoAccuracyAccepted: boolean;
  
  // CV and file handling
  cvUrl: string;
  cvContent: string;
  cvFileName: string;
  cvFileSize: number;
  resumeUpload?: FileList;
  
  // Legacy fields for compatibility
  mainDomain: string;
  bio: string;
  experience: any[];
  industry: string[];
  expertise: string;
  subdomains: Record<string, string[]>;
  subdomainLevels: Record<string, Record<string, string>>;
  location: string;
  videoUrl: string;
}

// Store interface
interface ExpertVettingStore {
  // Form data
  formData: ExpertVettingFormData;
  
  // UI state
  currentStep: number;
  isSubmitting: boolean;
  isSaving: boolean;
  lastSaveTime: Date | null;
  hasUnsavedChanges: boolean;
  dismissedAlerts: string[];
  
  // Actions
  updateFormData: (data: Partial<ExpertVettingFormData>) => void;
  setCurrentStep: (step: number) => void;
  setIsSubmitting: (submitting: boolean) => void;
  setIsSaving: (saving: boolean) => void;
  setLastSaveTime: (time: Date | null) => void;
  setHasUnsavedChanges: (hasChanges: boolean) => void;
  dismissAlert: (alertId: string) => void;
  resetForm: () => void;
  clearStore: () => void;
  
  // CV file handling
  setCVFile: (file: File | null) => void;
  setCVData: (url: string, content: string, fileName: string, fileSize: number) => void;
  clearCV: () => void;
  syncCVState: (cvData: {
    cvUrl?: string;
    cvContent?: string;
    cvFileName?: string;
    cvFileSize?: number;
  }) => void;
  
  // Progress tracking
  getCompletionPercentage: () => number;
  isStepComplete: (step: number) => boolean;
}

// Default form data
const defaultFormData: ExpertVettingFormData = {
  coreCapability: "",
  subSpecialities: [],
  industryExpertise: [],
  positioningStatement: "",
  tonePreference: "",
  advisoryTypes: [],
  languages: [],
  generalAvailability: "",
  timeCommitment: "",
  engagementType: "",
  rateRange: { min: 0, max: 500, currency: "INR" },
  travelWillingness: "remote-only",
  mobileNumber: "",
  socials: [{ platform: "LinkedIn", url: "", custom: "" }],
  ndaAccepted: false,
  infoAccuracyAccepted: false,
  cvUrl: "",
  cvContent: "",
  cvFileName: "",
  cvFileSize: 0,
  resumeUpload: undefined,
  mainDomain: "",
  bio: "",
  experience: [],
  industry: [],
  expertise: "",
  subdomains: {},
  subdomainLevels: {},
  location: "",
  videoUrl: "",
};

// Create the store
export const useExpertVettingStore = create<ExpertVettingStore>()(
  persist(
    (set, get) => ({
      // Initial state
      formData: defaultFormData,
      currentStep: 0,
      isSubmitting: false,
      isSaving: false,
      lastSaveTime: null,
      hasUnsavedChanges: false,
      dismissedAlerts: [],

      // Actions
      updateFormData: (data) => {
        set((state) => ({
          formData: { ...state.formData, ...data },
          hasUnsavedChanges: true
        }));
      },

      setCurrentStep: (step) => {
        set({ currentStep: step });
      },

      setIsSubmitting: (submitting) => {
        set({ isSubmitting: submitting });
      },

      setIsSaving: (saving) => {
        set({ isSaving: saving });
      },

      setLastSaveTime: (time) => {
        set({ lastSaveTime: time, hasUnsavedChanges: false });
      },

      setHasUnsavedChanges: (hasChanges) => {
        set({ hasUnsavedChanges: hasChanges });
      },

      dismissAlert: (alertId) => {
        set((state) => ({
          dismissedAlerts: [...state.dismissedAlerts, alertId]
        }));
      },

      resetForm: () => {
        set({
          formData: defaultFormData,
          currentStep: 0,
          hasUnsavedChanges: false,
          lastSaveTime: null,
          dismissedAlerts: []
        });
      },

      clearStore: () => {
        set({
          formData: defaultFormData,
          currentStep: 0,
          isSubmitting: false,
          isSaving: false,
          lastSaveTime: null,
          hasUnsavedChanges: false,
          dismissedAlerts: []
        });
      },

      // CV file handling - DO NOT persist files to localStorage
      setCVFile: (file) => {
        if (file) {
          set((state) => ({
            formData: {
              ...state.formData,
              cvFileName: file.name,
              cvFileSize: file.size,
              // Store file reference but don't persist it
              resumeUpload: { 0: file, length: 1 } as any,
            },
            hasUnsavedChanges: true
          }));
        } else {
          // Clear file reference
          set((state) => ({
            formData: {
              ...state.formData,
              cvFileName: "",
              cvFileSize: 0,
              resumeUpload: undefined,
            },
            hasUnsavedChanges: true
          }));
        }
      },

      setCVData: (url, content, fileName, fileSize) => {
        set((state) => ({
          formData: {
            ...state.formData,
            cvUrl: url,
            cvContent: content,
            cvFileName: fileName,
            cvFileSize: fileSize,
            // Clear any file upload when setting CV data
            resumeUpload: undefined,
          },
          hasUnsavedChanges: true
        }));
      },

      clearCV: () => {
        set((state) => ({
          formData: {
            ...state.formData,
            cvUrl: "",
            cvContent: "",
            cvFileName: "",
            cvFileSize: 0,
            resumeUpload: undefined,
          },
          hasUnsavedChanges: true
        }));
      },

      // Enhanced CV state management
      syncCVState: (cvData: {
        cvUrl?: string;
        cvContent?: string;
        cvFileName?: string;
        cvFileSize?: number;
      }) => {
        set((state) => ({
          formData: {
            ...state.formData,
            cvUrl: cvData.cvUrl || "",
            cvContent: cvData.cvContent || "",
            cvFileName: cvData.cvFileName || "",
            cvFileSize: cvData.cvFileSize || 0,
            // Clear any file upload when syncing with database data
            resumeUpload: undefined,
          },
          hasUnsavedChanges: true
        }));
      },

      // Progress tracking
      getCompletionPercentage: () => {
        const state = get();
        const { formData } = state;
        let completedFields = 0;
        let totalFields = 0;

        // Page 1 fields
        totalFields += 4;
        if (formData.coreCapability) completedFields++;
        if (formData.subSpecialities.length > 0) completedFields++;
        if (formData.industryExpertise.length > 0) completedFields++;
        if (formData.positioningStatement.length >= 10) completedFields++;

        // Page 2 fields
        totalFields += 3;
        if (formData.tonePreference) completedFields++;
        if (formData.advisoryTypes.length > 0) completedFields++;
        if (formData.languages.length > 0) completedFields++;

        // Page 3 fields (CV upload is optional, so 9 fields instead of 10)
        totalFields += 9;
        if (formData.generalAvailability) completedFields++;
        if (formData.timeCommitment) completedFields++;
        if (formData.engagementType) completedFields++;
        if (formData.rateRange.min >= 0 && formData.rateRange.max > formData.rateRange.min) completedFields++;
        if (formData.travelWillingness) completedFields++;
        if (formData.mobileNumber) completedFields++;
        if (formData.socials.some(s => s.url && s.url.trim() !== "")) completedFields++;
        if (formData.ndaAccepted) completedFields++;
        if (formData.infoAccuracyAccepted) completedFields++;
        // Check for resume upload or existing CV (optional for completion)
        const hasResumeUpload = formData.resumeUpload && (
          (formData.resumeUpload.length > 0) || 
          (Array.isArray(formData.resumeUpload) && formData.resumeUpload.length > 0)
        );
        const hasExistingCV = (formData.cvUrl && formData.cvUrl !== "") || 
                              (formData.cvContent && formData.cvContent !== "") || 
                              (formData.cvFileName && formData.cvFileName !== "");
        // CV upload is optional, so don't count it as required for completion
        // if (hasResumeUpload || hasExistingCV) completedFields++;

        return Math.round((completedFields / totalFields) * 100);
      },

      isStepComplete: (step) => {
        const state = get();
        const { formData } = state;

        switch (step) {
          case 0: // Page 1
            return !!(
              formData.coreCapability &&
              formData.subSpecialities.length > 0 &&
              formData.industryExpertise.length > 0 &&
              formData.positioningStatement.trim().length > 0
            );
          case 1: // Page 2
            return !!(
              formData.tonePreference &&
              formData.advisoryTypes.length > 0 &&
              formData.languages.length > 0
            );
          case 2: // Page 3
            const hasResumeUpload = formData.resumeUpload && (
              (formData.resumeUpload.length > 0) || 
              (Array.isArray(formData.resumeUpload) && formData.resumeUpload.length > 0) ||
              (formData.resumeUpload instanceof FileList && formData.resumeUpload.length > 0)
            );
            const hasExistingCV = (formData.cvUrl && formData.cvUrl !== "") || 
                                  (formData.cvContent && formData.cvContent !== "") || 
                                  (formData.cvFileName && formData.cvFileName !== "");
            
            return !!(
              formData.generalAvailability &&
              formData.timeCommitment &&
              formData.engagementType &&
              formData.rateRange.min >= 0 &&
              formData.rateRange.max > formData.rateRange.min &&
              formData.travelWillingness &&
              formData.mobileNumber &&
              formData.socials.some(s => s.url && s.url.trim() !== "") &&
              formData.ndaAccepted &&
              formData.infoAccuracyAccepted
              // Make CV upload optional to prevent blocking
              // && (hasResumeUpload || hasExistingCV)
            );
          default:
            return false;
        }
      },
    }),
    {
      name: 'expert-vetting-storage',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        formData: {
          ...state.formData,
          // Exclude resumeUpload from persistence to prevent localStorage issues
          resumeUpload: undefined,
        },
        currentStep: state.currentStep,
        lastSaveTime: state.lastSaveTime,
        dismissedAlerts: state.dismissedAlerts,
      }),
      migrate: (persistedState: any, version: number) => {
        // Handle migration from older versions
        if (version === 0) {
          // If migrating from version 0, ensure all required fields exist
          return {
            ...persistedState,
            formData: {
              ...defaultFormData,
              ...persistedState.formData,
              // Ensure new fields have default values
              cvUrl: persistedState.formData?.cvUrl || "",
              cvContent: persistedState.formData?.cvContent || "",
              cvFileName: persistedState.formData?.cvFileName || "",
              cvFileSize: persistedState.formData?.cvFileSize || 0,
            },
            currentStep: persistedState.currentStep || 0,
            lastSaveTime: persistedState.lastSaveTime || null,
            dismissedAlerts: persistedState.dismissedAlerts || [],
          };
        }
        return persistedState;
      },
    }
  )
);

// Helper function to validate LinkedIn URLs (including Android intents)
export const validateLinkedInURL = (url: string): boolean => {
  const patterns = [
    // Standard LinkedIn URLs
    /^https?:\/\/(www\.)?linkedin\.com\/in\/[a-zA-Z0-9\-_]+\/?$/,
    // LinkedIn mobile URLs
    /^https?:\/\/(www\.)?linkedin\.com\/mwlite\/in\/[a-zA-Z0-9\-_]+\/?$/,
    // Android intent URLs (various formats)
    /^intent:\/\/.*linkedin\.com.*$/,
    /^intent:\/\/.*linkedin.*$/,
    /^intent:\/\/.*profile.*linkedin.*$/,
    // LinkedIn app scheme
    /^linkedin:\/\/.*$/,
    // Android app deep links
    /^linkedin:\/\/profile\/.*$/,
    /^linkedin:\/\/in\/.*$/,
    // Additional mobile-friendly patterns
    /^https?:\/\/(www\.)?linkedin\.com\/profile\/.*$/,
    /^https?:\/\/(www\.)?linkedin\.com\/pub\/.*$/,
    // Handle URLs with query parameters (common in mobile apps)
    /^https?:\/\/(www\.)?linkedin\.com\/in\/[a-zA-Z0-9\-_]+\/.*$/,
    // Handle URLs with fragments
    /^https?:\/\/(www\.)?linkedin\.com\/in\/[a-zA-Z0-9\-_]+#.*$/,
  ];
  
  return patterns.some(pattern => pattern.test(url));
};

// Helper function to validate GitHub URLs
export const validateGitHubURL = (url: string): boolean => {
  const patterns = [
    // User profile URLs
    /^https?:\/\/(www\.)?github\.com\/[a-zA-Z0-9\-_]+\/?$/,
    // Repository URLs
    /^https?:\/\/(www\.)?github\.com\/[a-zA-Z0-9\-_]+\/[a-zA-Z0-9\-_\.]+\/?$/,
    // Any GitHub URL (more flexible)
    /^https?:\/\/(www\.)?github\.com\/.*$/,
  ];
  
  return patterns.some(pattern => pattern.test(url));
};

// Helper function to validate file types for CV upload
export const validateCVFileType = (fileName: string): boolean => {
  const validExtensions = ['.pdf', '.doc', '.docx'];
  const fileExtension = '.' + fileName.split('.').pop()?.toLowerCase();
  return validExtensions.includes(fileExtension);
};

// File size validation - 5MB limit
export const validateCVFileSize = (fileSize: number): boolean => {
  return fileSize <= 5 * 1024 * 1024; // 5MB limit
}; 