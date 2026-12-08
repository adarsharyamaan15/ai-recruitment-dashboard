"use client";
import BrandMark from "@/components/BrandMark";

import { BRAND } from "@/lib/brand";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { ArrowLeft, Clock, Mail } from "lucide-react";
import Image from "next/image";

export default function ClientComingSoonPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <div className="fixed top-0 left-0 right-0 bg-white border-b border-gray-200 shadow-sm z-[9999]">
        <div className="container mx-auto px-4 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 -ml-6">
              <BrandMark className="h-6 w-6 shrink-0" />
              <h1 className="text-2xl font-bold whitespace-nowrap font-inter bg-gradient-to-r from-black to-gray-600 bg-clip-text text-transparent">
                {BRAND.name}
              </h1>
            </div>
            <Button
              variant="outline"
              onClick={() => router.push("/")}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Home
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8 pt-24">
        <div className="max-w-2xl mx-auto text-center">
          {/* Coming Soon Icon */}
          <div className="mb-8">
            <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Clock className="w-12 h-12 text-blue-600" />
            </div>
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              Coming Soon
            </h1>
            <p className="text-xl text-gray-600">
              Client signup is currently in development
            </p>
          </div>

          {/* Status Card */}
          <div className="bg-white rounded-xl shadow-lg p-8 mb-8 border border-gray-100">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              We're Working Hard to Bring You Something Amazing!
            </h2>
            <p className="text-gray-600 mb-6">
              Our client onboarding experience is being carefully crafted to provide you with the best possible service. 
              We're putting the finishing touches on features that will help you find and work with top-tier experts seamlessly.
            </p>
            
            <div className="space-y-4 text-left">
              <div className="flex items-start">
                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 mr-3 flex-shrink-0"></div>
                <div>
                  <h3 className="font-medium text-gray-900">Smart Matching System</h3>
                  <p className="text-sm text-gray-600">
                    AI-powered expert matching based on your specific needs and requirements
                  </p>
                </div>
              </div>

              <div className="flex items-start">
                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 mr-3 flex-shrink-0"></div>
                <div>
                  <h3 className="font-medium text-gray-900">Streamlined Onboarding</h3>
                  <p className="text-sm text-gray-600">
                    Simple, intuitive process to get you connected with experts quickly
                  </p>
                </div>
              </div>

              <div className="flex items-start">
                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 mr-3 flex-shrink-0"></div>
                <div>
                  <h3 className="font-medium text-gray-900">Quality Assurance</h3>
                  <p className="text-sm text-gray-600">
                    All experts are thoroughly vetted to ensure you get the best talent
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Alternative Actions */}
          <div className="bg-blue-50 rounded-xl p-6 border border-blue-100">
            <h3 className="font-semibold text-gray-900 mb-3">
              Interested in Joining as an Expert?
            </h3>
            <p className="text-gray-600 text-sm mb-4">
              Our expert signup is live! Join our network of top-tier professionals.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button
                onClick={() => router.push("/signup/provider")}
                className="bg-blue-600 hover:bg-blue-700"
              >
                Sign Up as Expert
              </Button>
              <Button
                variant="outline"
                onClick={() => router.push("/help-center")}
                className="flex items-center gap-2"
              >
                <Mail className="w-4 h-4" />
                Get help
              </Button>
            </div>
          </div>

          {/* Footer Note */}
          <div className="mt-8 text-sm text-gray-500">
            <p>
              This page is temporary. Client signup will be available soon.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
} 