"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import ClientIntakeFormNew from "@/components/forms/ClientIntakeFormNew";
import { toast } from "sonner";
import { trackEvent } from "@/lib/metaClientTracking";

export default function ClientIntakeNewPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFormSubmit = async (formData: any) => {
    setIsSubmitting(true);
    
    try {
      // Store the intake form data for the signup process
      if (typeof window !== 'undefined') {
        localStorage.setItem('intake-form-data', JSON.stringify(formData));
        localStorage.setItem('pending-project-creation', 'true');
      }

      trackEvent("Lead", {
        source: "client_intake_new",
      });

      // Redirect to intake matches screen first
      const intakeDataParam = encodeURIComponent(JSON.stringify(formData));
      router.push(`/client-intake-new/matches?intakeData=${intakeDataParam}`);
    } catch (error) {
      console.error('Error handling intake form submission:', error);
      toast.error('Failed to process your request. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <ClientIntakeFormNew 
        onSubmit={handleFormSubmit}
        submitLabel="Continue to Sign Up"
        isSubmitting={isSubmitting}
        theme="light"
      />
    </div>
  );
}
