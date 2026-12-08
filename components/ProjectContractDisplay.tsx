"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, CheckCircle2, Calendar, DollarSign, Target, Loader2, ChevronDown, ChevronUp } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

interface ProjectContractDisplayProps {
  projectId: string;
  isClient?: boolean;
}

// Helper to avoid showing raw "null"/"undefined" or empty strings in the UI
function sanitizeText(value: unknown, fallback = ""): string {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "string") {
    const trimmed = value.trim();
    const lower = trimmed.toLowerCase();
    if (!trimmed || lower === "null" || lower === "undefined") {
      return fallback;
    }
    return trimmed;
  }
  return String(value);
}

export default function ProjectContractDisplay({ projectId, isClient = false }: ProjectContractDisplayProps) {
  const [contractData, setContractData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    if (!projectId || projectId === 'pending') {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    fetch(`/api/projects/${projectId}/contract`)
      .then(res => {
        if (res.ok) {
          return res.json();
        }
        return null;
      })
      .then(data => {
        if (data?.contractData) {
          setContractData(data.contractData);
        }
      })
      .catch(error => {
        console.error("Error fetching contract data:", error);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [projectId]);

  if (isLoading) {
    return (
      <Card className="border bg-gradient-to-br from-gray-50 to-blue-50/30">
        <CardContent className="p-6">
          <div className="flex items-center justify-center py-4">
            <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!contractData) {
    return null;
  }

  // Check if contract is signed
  const isSigned = isClient 
    ? contractData.contractSignedByClient 
    : contractData.contractSignedByProvider;

  if (!isSigned) {
    return null; // Don't show contract if not signed
  }

  return (
    <Card className="border bg-gradient-to-br from-gray-50 to-green-50/30">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <FileText className="h-5 w-5 text-green-600" />
          Signed E-Contract
          {isSigned && (
            <CheckCircle2 className="h-5 w-5 text-green-600" />
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Accordion type="single" collapsible className="w-full">
          <AccordionItem value="contract" className="border-none">
            <AccordionTrigger className="hover:no-underline py-2">
              <span className="text-sm font-medium text-gray-700">
                View Contract Details
              </span>
            </AccordionTrigger>
            <AccordionContent className="pt-4">
              <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
                {/* Contract Header */}
                <div className="border-b pb-3">
                  <h4 className="text-base font-semibold text-gray-900 mb-2">E-Contract Agreement</h4>
                  <p className="text-xs text-gray-600">
                    This contract was signed and is legally binding for both parties.
                  </p>
                </div>

                {/* Project Details */}
                <section className="space-y-2">
                  <h5 className="font-semibold text-gray-900 text-sm border-b pb-1">1. Project Details</h5>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex">
                      <span className="font-medium text-gray-700 w-28">Title:</span>
                      <span className="text-gray-900 flex-1">
                        {sanitizeText(contractData.projectTitle, "Untitled project")}
                      </span>
                    </div>
                    <div className="flex">
                      <span className="font-medium text-gray-700 w-28">Description:</span>
                      <span className="text-gray-900 flex-1">
                        {sanitizeText(contractData.projectDescription, "No description provided.")}
                      </span>
                    </div>
                    <div className="flex">
                      <span className="font-medium text-gray-700 w-28">Budget:</span>
                      <span className="text-gray-900">
                        {typeof contractData.budget === "number" 
                          ? `INR ${Math.round(contractData.budget).toLocaleString()}` 
                          : (() => {
                              const sanitized = sanitizeText(contractData.budget, "");
                              return sanitized || "TBD";
                            })()}
                      </span>
                    </div>
                    <div className="flex">
                      <span className="font-medium text-gray-700 w-28">Start Date:</span>
                      <span className="text-gray-900">
                        {contractData.startDate 
                          ? new Date(contractData.startDate).toLocaleDateString("en-US", { 
                              year: "numeric", 
                              month: "long", 
                              day: "numeric" 
                            })
                          : "TBD"}
                      </span>
                    </div>
                    <div className="flex">
                      <span className="font-medium text-gray-700 w-28">End Date:</span>
                      <span className="text-gray-900">
                        {contractData.endDate 
                          ? new Date(contractData.endDate).toLocaleDateString("en-US", { 
                              year: "numeric", 
                              month: "long", 
                              day: "numeric" 
                            })
                          : "TBD"}
                      </span>
                    </div>
                  </div>
                </section>

                {/* Client/Expert Details */}
                <section className="space-y-2">
                  <h5 className="font-semibold text-gray-900 text-sm border-b pb-1">
                    2. {isClient ? "Expert" : "Client"} Details
                  </h5>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex">
                      <span className="font-medium text-gray-700 w-28">
                        {isClient ? "Expert Name:" : "Client Name:"}
                      </span>
                      <span className="text-gray-900">
                        {isClient
                          ? sanitizeText(contractData.expertName, "Expert")
                          : sanitizeText(contractData.clientName, "Client")}
                      </span>
                    </div>
                    {isClient && contractData.expertEmail && (
                      <div className="flex">
                        <span className="font-medium text-gray-700 w-28">Email:</span>
                        <span className="text-gray-900">
                          {sanitizeText(contractData.expertEmail, "")}
                        </span>
                      </div>
                    )}
                  </div>
                </section>

                {/* Scope of Work */}
                <section className="space-y-2">
                  <h5 className="font-semibold text-gray-900 text-sm border-b pb-1">3. Scope of Work</h5>
                  <div className="text-xs text-gray-700 space-y-1">
                    <p>The project deliverables are outlined below. Each deliverable must be completed according to the agreed timeline and quality standards.</p>
                    <p>Timesheets must be submitted accurately and will be reviewed by the client before payment processing.</p>
                  </div>
                </section>

                {/* Deliverables */}
                <section className="space-y-2">
                  <h5 className="font-semibold text-gray-900 text-sm border-b pb-1">4. Deliverables and Due Dates</h5>
                  {contractData.deliverables && contractData.deliverables.length > 0 ? (
                    <div className="space-y-2">
                      {contractData.deliverables
                        .sort((a: any, b: any) => a.order - b.order)
                        .map((deliverable: any, index: number) => {
                          const calculateDueDate = () => {
                            if (!contractData.startDate || !contractData.endDate) return null;
                            const start = new Date(contractData.startDate);
                            const end = new Date(contractData.endDate);
                            const totalDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
                            const daysPerDeliverable = totalDays / contractData.deliverables.length;
                            const dueDate = new Date(start);
                            dueDate.setDate(dueDate.getDate() + (daysPerDeliverable * (index + 1)));
                            return dueDate;
                          };
                          const dueDate = calculateDueDate();
                          const dueDateDisplay = dueDate 
                            ? dueDate.toLocaleDateString("en-US", { 
                                year: "numeric", 
                                month: "long", 
                                day: "numeric" 
                              })
                            : "TBD";

                          return (
                            <div key={deliverable.id} className="border rounded p-3 bg-white text-xs">
                              <div className="font-semibold text-gray-900 mb-1">
                                Deliverable {index + 1}: {sanitizeText(deliverable.title, "Untitled deliverable")}
                              </div>
                              {sanitizeText(deliverable.description, "") && (
                                <div className="text-gray-600 mb-2">
                                  {sanitizeText(deliverable.description, "")}
                                </div>
                              )}
                              <div className="mt-2 flex justify-between items-center">
                                <span className="text-gray-600">Due: {dueDateDisplay}</span>
                                <span className="font-medium text-gray-900">
                                  INR {Math.round(deliverable.amount || 0).toLocaleString()}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-600 italic">No specific deliverables defined.</p>
                  )}
                </section>

                {/* Terms and Conditions */}
                <section className="space-y-2 pb-4">
                  <h5 className="font-semibold text-gray-900 text-sm border-b pb-1">5. Terms and Conditions</h5>
                  <div className="text-xs text-gray-700 space-y-1">
                    <ul className="list-disc list-inside space-y-0.5 ml-2">
                      <li>This contract is binding upon acceptance by both parties</li>
                      <li>All payments will be processed through the platform's secure payment gateway</li>
                      <li>Timesheets must be submitted accurately and will be reviewed by the client</li>
                      <li>Payments are released after client approval of timesheets</li>
                      <li>Any disputes will be resolved through the platform's dispute resolution process</li>
                      <li>Both parties agree to maintain professional communication throughout the project</li>
                      <li>Work must be completed according to the agreed timeline and quality standards</li>
                    </ul>
                  </div>
                </section>

                {/* Signing Status */}
                <div className="border-t pt-3 mt-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-600">Contract Status:</span>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                      <span className="font-medium text-green-700">Signed by Both Parties</span>
                    </div>
                  </div>
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </CardContent>
    </Card>
  );
}

