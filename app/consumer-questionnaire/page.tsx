"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

interface QuestionnaireData {
  serviceType: string;
  budgetRange: string;
  timeline: string;
  providerBackground: string[];
  additionalInfo: string;
}

export default function ConsumerQuestionnaire() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [data, setData] = useState<QuestionnaireData>({
    serviceType: "",
    budgetRange: "",
    timeline: "",
    providerBackground: [],
    additionalInfo: "",
  });

  const totalSteps = 5;

  const handleNext = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    } else {
      // Save to localStorage and redirect
      localStorage.setItem("consumerQuestionnaire", JSON.stringify(data));
      router.push("/consumer-dashboard");
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleCheckboxChange = (value: string) => {
    setData(prev => ({
      ...prev,
      providerBackground: prev.providerBackground.includes(value)
        ? prev.providerBackground.filter(item => item !== value)
        : [...prev.providerBackground, value]
    }));
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold">What type of service are you looking for?</h2>
            <Select
              value={data.serviceType}
              onValueChange={(value) => setData(prev => ({ ...prev, serviceType: value }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a service type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="finance">Finance</SelectItem>
                <SelectItem value="tech">Tech</SelectItem>
                <SelectItem value="legal">Legal</SelectItem>
                <SelectItem value="strategy">Strategy</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
        );

      case 2:
        return (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold">What's your ideal budget range?</h2>
            <Select
              value={data.budgetRange}
              onValueChange={(value) => setData(prev => ({ ...prev, budgetRange: value }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a budget range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="<100">Less than $100</SelectItem>
                <SelectItem value="100-500">$100 - $500</SelectItem>
                <SelectItem value="500-1000">$500 - $1000</SelectItem>
                <SelectItem value="1000+">More than $1000</SelectItem>
              </SelectContent>
            </Select>
          </div>
        );

      case 3:
        return (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold">What's your timeline/urgency?</h2>
            <RadioGroup
              value={data.timeline}
              onValueChange={(value) => setData(prev => ({ ...prev, timeline: value }))}
              className="space-y-3"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="immediate" id="immediate" />
                <Label htmlFor="immediate">Immediate</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="1week" id="1week" />
                <Label htmlFor="1week">Within 1 week</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="1month" id="1month" />
                <Label htmlFor="1month">Within 1 month</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="flexible" id="flexible" />
                <Label htmlFor="flexible">Flexible</Label>
              </div>
            </RadioGroup>
          </div>
        );

      case 4:
        return (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold">Preferred background of provider?</h2>
            <div className="space-y-3">
              {["Big 4", "MBB", "Startup", "Academia"].map((background) => (
                <div key={background} className="flex items-center space-x-2">
                  <Checkbox
                    id={background}
                    checked={data.providerBackground.includes(background)}
                    onCheckedChange={() => handleCheckboxChange(background)}
                  />
                  <Label htmlFor={background}>{background}</Label>
                </div>
              ))}
            </div>
          </div>
        );

      case 5:
        return (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold">Anything else you'd like us to know?</h2>
            <Textarea
              placeholder="Share any additional information that might help us find the right provider for you..."
              value={data.additionalInfo}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setData(prev => ({ ...prev, additionalInfo: e.target.value }))}
              className="min-h-[150px]"
            />
          </div>
        );

      default:
        return null;
    }
  };

  const renderSummary = () => {
    return (
      <div className="space-y-6">
        <h2 className="text-2xl font-semibold mb-6">Summary of Your Preferences</h2>
        <div className="space-y-4">
          <div>
            <h3 className="font-medium">Service Type</h3>
            <p className="text-gray-600">{data.serviceType}</p>
          </div>
          <div>
            <h3 className="font-medium">Budget Range</h3>
            <p className="text-gray-600">{data.budgetRange}</p>
          </div>
          <div>
            <h3 className="font-medium">Timeline</h3>
            <p className="text-gray-600">{data.timeline}</p>
          </div>
          <div>
            <h3 className="font-medium">Preferred Provider Background</h3>
            <p className="text-gray-600">{data.providerBackground.join(", ") || "None selected"}</p>
          </div>
          {data.additionalInfo && (
            <div>
              <h3 className="font-medium">Additional Information</h3>
              <p className="text-gray-600">{data.additionalInfo}</p>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold">Help Us Find Your Perfect Match</h1>
          <p className="mt-2 text-gray-600">Please answer a few questions to help us understand your needs better.</p>
        </div>

        <Card className="p-6">
          <div className="mb-6">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium">Step {currentStep} of {totalSteps}</span>
              <span className="text-sm text-gray-500">
                {Math.round((currentStep / totalSteps) * 100)}% Complete
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-primary h-2 rounded-full transition-all duration-300"
                style={{ width: `${(currentStep / totalSteps) * 100}%` }}
              />
            </div>
          </div>

          {currentStep <= totalSteps ? renderStep() : renderSummary()}

          <div className="flex justify-between mt-8">
            <Button
              variant="outline"
              onClick={handleBack}
              disabled={currentStep === 1}
            >
              Back
            </Button>
            <Button onClick={handleNext}>
              {currentStep === totalSteps ? "Continue to Dashboard" : "Next"}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
} 