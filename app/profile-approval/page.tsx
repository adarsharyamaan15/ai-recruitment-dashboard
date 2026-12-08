"use client";
import BrandMark from "@/components/BrandMark";

import { BRAND } from "@/lib/brand";
import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { CheckCircle, Clock, ArrowRight } from "lucide-react";
import Image from "next/image";

export default function ProfileApprovalPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login/provider");
    } else if (status === "authenticated" && (session?.user as any)?.role !== "PROVIDER") {
      router.push("/select-role");
    }
  }, [status, session, router]);

  // Clear the profile submission flag when successfully reaching this page
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const userEmail = (session?.user?.email || '').toLowerCase();
      const submittedKey = userEmail ? `profile-submitted:${userEmail}` : 'profile-submitted:guest';
      try {
        localStorage.removeItem(submittedKey);
      } catch {}
    }
  }, [session?.user?.email]);

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header with Sign Out */}
      <div className="fixed top-0 left-0 right-0 bg-white border-b border-gray-200 shadow-sm z-[9999]">
        <div className="container mx-auto px-4 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 -ml-6">
              <BrandMark className="h-6 w-6 shrink-0" />
              <h1 className="text-2xl font-bold whitespace-nowrap font-inter bg-gradient-to-r from-black to-gray-600 bg-clip-text text-transparent">
                {BRAND.name}
              </h1>
            </div>
            <button
              onClick={async () => {
                try {
                  await signOut({ callbackUrl: "/login" });
                } catch (error) {
                  console.error("Sign out error:", error);
                  // Fallback: redirect manually if signOut fails
                  window.location.href = "/login";
                }
              }}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 hover:border-gray-400 transition-colors duration-200"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8 pt-24">
        <div className="max-w-2xl mx-auto text-center">
          {/* Success Icon */}
          <div className="mb-8">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-12 h-12 text-green-600" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Application Submitted Successfully!
            </h1>
            <p className="text-lg text-gray-600">
              Thank you for completing the expert vetting process. Your profile is now being reviewed by our expert team.
            </p>
          </div>

          {/* Status Card */}
          <div className="bg-white rounded-xl shadow-lg p-8 mb-8 border border-gray-100">
            <div className="flex items-center justify-center mb-6">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mr-4">
                <Clock className="w-8 h-8 text-blue-600" />
              </div>
              <div className="text-left">
                <h2 className="text-xl font-semibold text-gray-900">
                  Profile Under Expert Review
                </h2>
                <p className="text-gray-600">
                  Our expert team is vetting your application (2-3 business days)
                </p>
              </div>
            </div>

            <div className="space-y-4 text-left">
              <div className="flex items-start">
                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 mr-3 flex-shrink-0"></div>
                <div>
                  <h3 className="font-medium text-gray-900">Expert Vetting</h3>
                  <p className="text-sm text-gray-600">
                    Our expert team is evaluating your expertise, experience, and fit for our network
                  </p>
                </div>
              </div>

              <div className="flex items-start">
                <div className="w-2 h-2 bg-gray-300 rounded-full mt-2 mr-3 flex-shrink-0"></div>
                <div>
                  <h3 className="font-medium text-gray-700">Background Verification</h3>
                  <p className="text-sm text-gray-600">
                    Verifying your professional credentials and references
                  </p>
                </div>
              </div>

              <div className="flex items-start">
                <div className="w-2 h-2 bg-gray-300 rounded-full mt-2 mr-3 flex-shrink-0"></div>
                <div>
                  <h3 className="font-medium text-gray-700">Final Approval</h3>
                  <p className="text-sm text-gray-600">
                    Final decision and onboarding process
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div className="bg-white rounded-xl shadow-lg p-8 mb-8 border border-gray-100">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">
              What Happens Next?
            </h2>
            
            <div className="space-y-6">
              <div className="flex items-start">
                <div className="w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-medium mr-4 flex-shrink-0">
                  1
                </div>
                <div>
                  <h3 className="font-medium text-gray-900 mb-1">
                    Review Process (2-3 business days)
                  </h3>
                  <p className="text-gray-600 text-sm">
                    Our expert team will review your application, verify your credentials, 
                    and assess your fit for our network.
                  </p>
                </div>
              </div>

              <div className="flex items-start">
                <div className="w-8 h-8 bg-gray-300 text-gray-600 rounded-full flex items-center justify-center text-sm font-medium mr-4 flex-shrink-0">
                  2
                </div>
                <div>
                  <h3 className="font-medium text-gray-700 mb-1">
                    Email Notification
                  </h3>
                  <p className="text-gray-600 text-sm">
                    You'll receive an email with the decision and next steps, 
                    regardless of the outcome.
                  </p>
                </div>
              </div>

              <div className="flex items-start">
                <div className="w-8 h-8 bg-gray-300 text-gray-600 rounded-full flex items-center justify-center text-sm font-medium mr-4 flex-shrink-0">
                  3
                </div>
                <div>
                  <h3 className="font-medium text-gray-700 mb-1">
                    Onboarding (If Approved)
                  </h3>
                  <p className="text-gray-600 text-sm">
                    If approved, you'll get access to our platform, 
                    complete onboarding, and start receiving project matches.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Information */}
          <div className="bg-blue-50 rounded-xl p-6 border border-blue-100">
            <h3 className="font-semibold text-gray-900 mb-2">
              Questions About Your Application?
            </h3>
            <p className="text-gray-600 text-sm mb-4">
              If you have any questions about the review process or need to update your application, 
              visit the help centre.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <a
                href="/help-center"
                className="inline-flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
              >
                Contact Support
                <ArrowRight className="w-4 h-4 ml-2" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 