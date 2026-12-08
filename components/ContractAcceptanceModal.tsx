"use client";

import { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, CheckCircle2, FileText } from "lucide-react";
import { toast } from "sonner";

interface ProjectDeliverable {
  id: string;
  title: string;
  description: string | null;
  amount: number;
  order: number;
  status: string;
}

interface ContractData {
  projectId: string;
  proposalId: string;
  projectTitle: string;
  projectDescription: string;
  expertName: string;
  expertEmail: string;
  clientName: string;
  budget: number | string;
  startDate: string;
  endDate: string;
  deliverables: ProjectDeliverable[];
}

interface ContractAcceptanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  contractData: ContractData | null;
  onAccept: (projectId: string) => Promise<void>;
}

export default function ContractAcceptanceModal({
  isOpen,
  onClose,
  contractData,
  onAccept,
}: ContractAcceptanceModalProps) {
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);
  const [isAccepted, setIsAccepted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  // Reset state when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setHasScrolledToBottom(false);
      setIsAccepted(false);
    }
  }, [isOpen]);

  // Check if user has scrolled to bottom
  useEffect(() => {
    if (!isOpen || !scrollAreaRef.current) return;

    const scrollArea = scrollAreaRef.current;

    const checkScroll = () => {
      const scrollTop = scrollArea.scrollTop;
      const scrollHeight = scrollArea.scrollHeight;
      const clientHeight = scrollArea.clientHeight;
      
      // Check if scrolled to bottom (with 10px tolerance)
      if (scrollTop + clientHeight >= scrollHeight - 10) {
        setHasScrolledToBottom(true);
      }
    };

    scrollArea.addEventListener("scroll", checkScroll);
    // Also check on mount in case content is small enough to fit
    setTimeout(checkScroll, 100);

    return () => {
      scrollArea.removeEventListener("scroll", checkScroll);
    };
  }, [isOpen, contractData]);

  const handleAccept = async () => {
    if (!contractData || !isAccepted) return;

    setIsSubmitting(true);
    try {
      await onAccept(contractData.projectId);
      toast.success("Contract signed successfully!");
      onClose();
    } catch (error) {
      console.error("Error accepting contract:", error);
      toast.error("Failed to sign contract. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!contractData) return null;

  // Format budget
  const budgetDisplay = typeof contractData.budget === "number" 
    ? `INR ${Math.round(contractData.budget).toLocaleString()}` 
    : contractData.budget || "TBD";

  // Format dates
  const startDate = contractData.startDate 
    ? new Date(contractData.startDate).toLocaleDateString("en-US", { 
        year: "numeric", 
        month: "long", 
        day: "numeric" 
      })
    : "TBD";
  
  const endDate = contractData.endDate 
    ? new Date(contractData.endDate).toLocaleDateString("en-US", { 
        year: "numeric", 
        month: "long", 
        day: "numeric" 
      })
    : "TBD";

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-0">
        <DialogHeader className="px-6 pt-6 pb-4 border-b">
          <DialogTitle className="text-2xl font-bold flex items-center gap-2">
            <CheckCircle2 className="h-6 w-6 text-green-600" />
            Project Accepted - Contract Signing
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-hidden flex flex-col">
          {/* Congratulations Section */}
          <div className="px-6 pt-4 pb-2 bg-gradient-to-r from-green-50 to-blue-50 border-b">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                  <CheckCircle2 className="h-6 w-6 text-green-600" />
                </div>
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900 mb-1">
                  Congratulations! Your project has been accepted
                </h3>
                <p className="text-sm text-gray-700">
                  <strong>{contractData.expertName}</strong> has accepted your project proposal and will start working immediately on the deliverables outlined below.
                </p>
              </div>
            </div>
          </div>

          {/* Contract Content - Scrollable */}
          <div className="flex-1 px-6 py-4 overflow-auto" ref={scrollAreaRef}>
            <div ref={contentRef} className="space-y-6">
              <div className="flex items-center gap-2 text-gray-600 mb-4">
                <FileText className="h-5 w-5" />
                <h4 className="text-lg font-semibold">E-Contract Agreement</h4>
              </div>

              {/* Project Details */}
              <section className="space-y-3">
                <h5 className="font-semibold text-gray-900 text-base border-b pb-2">
                  1. Project Details
                </h5>
                <div className="space-y-2 text-sm">
                  <div className="flex">
                    <span className="font-medium text-gray-700 w-32">Project Title:</span>
                    <span className="text-gray-900">{contractData.projectTitle}</span>
                  </div>
                  <div className="flex">
                    <span className="font-medium text-gray-700 w-32">Description:</span>
                    <span className="text-gray-900 flex-1">{contractData.projectDescription}</span>
                  </div>
                  <div className="flex">
                    <span className="font-medium text-gray-700 w-32">Budget:</span>
                    <span className="text-gray-900">{budgetDisplay}</span>
                  </div>
                  <div className="flex">
                    <span className="font-medium text-gray-700 w-32">Start Date:</span>
                    <span className="text-gray-900">{startDate}</span>
                  </div>
                  <div className="flex">
                    <span className="font-medium text-gray-700 w-32">End Date:</span>
                    <span className="text-gray-900">{endDate}</span>
                  </div>
                </div>
              </section>

              {/* Expert Details */}
              <section className="space-y-3">
                <h5 className="font-semibold text-gray-900 text-base border-b pb-2">
                  2. Expert Details
                </h5>
                <div className="space-y-2 text-sm">
                  <div className="flex">
                    <span className="font-medium text-gray-700 w-32">Expert Name:</span>
                    <span className="text-gray-900">{contractData.expertName}</span>
                  </div>
                  <div className="flex">
                    <span className="font-medium text-gray-700 w-32">Email:</span>
                    <span className="text-gray-900">{contractData.expertEmail}</span>
                  </div>
                </div>
              </section>

              {/* Client Details */}
              <section className="space-y-3">
                <h5 className="font-semibold text-gray-900 text-base border-b pb-2">
                  3. Client Details
                </h5>
                <div className="space-y-2 text-sm">
                  <div className="flex">
                    <span className="font-medium text-gray-700 w-32">Client Name:</span>
                    <span className="text-gray-900">{contractData.clientName}</span>
                  </div>
                </div>
              </section>

              {/* Scope of Work */}
              <section className="space-y-3">
                <h5 className="font-semibold text-gray-900 text-base border-b pb-2">
                  4. Scope of Work
                </h5>
                <div className="text-sm text-gray-700 space-y-2">
                  <p>
                    The expert will work on the project deliverables as outlined below. Each deliverable will be completed according to the agreed timeline and quality standards.
                  </p>
                  <p>
                    The expert will submit detailed timesheets after each deliverable completion, which must be reviewed and approved by the client before payment processing.
                  </p>
                  <p>
                    All work will be performed in accordance with the project description and requirements specified in this contract.
                  </p>
                </div>
              </section>

              {/* How Work Will Be Done */}
              <section className="space-y-3">
                <h5 className="font-semibold text-gray-900 text-base border-b pb-2">
                  5. How Work Will Be Done
                </h5>
                <div className="text-sm text-gray-700 space-y-2">
                  <ul className="list-disc list-inside space-y-1 ml-2">
                    <li>The expert will work independently on the project deliverables</li>
                    <li>Regular communication and updates will be provided through the platform's chat system</li>
                    <li>Timesheets will be submitted after each deliverable completion</li>
                    <li>All deliverables must meet the quality standards agreed upon</li>
                    <li>Payment will be processed only after deliverable approval and timesheet review</li>
                    <li>Any changes to scope or timeline must be agreed upon by both parties</li>
                  </ul>
                </div>
              </section>

              {/* Deliverables */}
              <section className="space-y-3">
                <h5 className="font-semibold text-gray-900 text-base border-b pb-2">
                  6. Deliverables and Due Dates
                </h5>
                {contractData.deliverables && contractData.deliverables.length > 0 ? (
                  <div className="space-y-3">
                    {contractData.deliverables
                      .sort((a, b) => a.order - b.order)
                      .map((deliverable, index) => {
                        // Calculate due date based on project timeline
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
                          <div key={deliverable.id} className="border rounded-lg p-4 bg-gray-50">
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex-1">
                                <h6 className="font-semibold text-gray-900">
                                  Deliverable {index + 1}: {deliverable.title}
                                </h6>
                                {deliverable.description && (
                                  <p className="text-sm text-gray-600 mt-1">{deliverable.description}</p>
                                )}
                              </div>
                              <div className="text-right ml-4">
                                <div className="text-sm font-medium text-gray-700">
                                  Amount: INR {Math.round(deliverable.amount).toLocaleString()}
                                </div>
                              </div>
                            </div>
                            <div className="mt-2 pt-2 border-t">
                              <span className="text-sm text-gray-600">
                                <strong>Due Date:</strong> {dueDateDisplay}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                ) : (
                  <p className="text-sm text-gray-600 italic">No specific deliverables defined. Work will be completed according to the project description.</p>
                )}
              </section>

              {/* Terms and Conditions */}
              <section className="space-y-3 pb-6">
                <h5 className="font-semibold text-gray-900 text-base border-b pb-2">
                  7. Terms and Conditions
                </h5>
                <div className="text-sm text-gray-700 space-y-2">
                  <ul className="list-disc list-inside space-y-1 ml-2">
                    <li>This contract is binding upon acceptance by both parties</li>
                    <li>All payments will be processed through the platform's secure payment gateway</li>
                    <li>Timesheets must be reviewed and approved within 7 days of submission</li>
                    <li>Any disputes will be resolved through the platform's dispute resolution process</li>
                    <li>Both parties agree to maintain professional communication throughout the project</li>
                    <li>Intellectual property rights will be transferred upon full payment completion</li>
                  </ul>
                </div>
              </section>
            </div>
          </div>

          {/* Footer with Checkbox and Button */}
          <div className="px-6 py-4 border-t bg-gray-50">
            <div className="flex items-start gap-3 mb-4">
              <Checkbox
                id="accept-contract"
                checked={isAccepted}
                onCheckedChange={(checked) => setIsAccepted(checked === true)}
                className="mt-1"
              />
              <label
                htmlFor="accept-contract"
                className={`text-sm flex-1 cursor-pointer ${!hasScrolledToBottom ? "text-gray-400" : "text-gray-700"}`}
              >
                {hasScrolledToBottom ? (
                  "I have read and understood all terms and conditions of this contract and agree to proceed with the project."
                ) : (
                  <span className="italic">Please scroll to the bottom of the contract to enable acceptance.</span>
                )}
              </label>
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={onClose}
                disabled={isSubmitting}
                className="flex-1"
              >
                Close
              </Button>
              <Button
                onClick={handleAccept}
                disabled={!isAccepted || isSubmitting}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Signing...
                  </>
                ) : (
                  "Sign & Accept Contract"
                )}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

