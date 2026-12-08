"use client";

import { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  CheckCircle, 
  CheckCircle2,
  Clock, 
  DollarSign, 
  FileText, 
  Play,
  Calendar,
  Target,
  TrendingUp,
  AlertCircle,
  Loader2
} from "lucide-react";
import { toast } from "sonner";

interface ProjectCommencementModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  projectTitle: string;
  projectDescription?: string;
  clientName: string;
  budget?: number;
  startDate?: Date;
  endDate?: Date;
}

export default function ProjectCommencementModal({
  isOpen,
  onClose,
  projectId,
  projectTitle,
  projectDescription,
  clientName,
  budget,
  startDate,
  endDate,
}: ProjectCommencementModalProps) {
  const [isStarting, setIsStarting] = useState(false);
  const [contractData, setContractData] = useState<any>(null);
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);
  const [isContractAccepted, setIsContractAccepted] = useState(false);
  const [isSigningContract, setIsSigningContract] = useState(false);
  const [activeTab, setActiveTab] = useState<"contract" | "info">("contract");
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const [isLoadingContract, setIsLoadingContract] = useState(false);

  // Fetch contract data when modal opens
  useEffect(() => {
    if (isOpen && projectId && projectId !== 'pending') {
      setIsLoadingContract(true);
      fetch(`/api/projects/${projectId}/contract`)
        .then(res => res.json())
        .then(data => {
          if (data.contractData) {
            setContractData(data.contractData);
            // Check if contract is already signed by provider
            if (data.contractData.contractSignedByProvider) {
              setIsContractAccepted(true);
              setActiveTab("info");
            }
          }
        })
        .catch(error => {
          console.error("Error fetching contract data:", error);
        })
        .finally(() => {
          setIsLoadingContract(false);
        });
    }
  }, [isOpen, projectId]);

  // Reset state when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setHasScrolledToBottom(false);
      setIsContractAccepted(false);
      setActiveTab("contract");
    }
  }, [isOpen]);

  // Check if user has scrolled to bottom of contract
  useEffect(() => {
    if (!isOpen || !scrollAreaRef.current || activeTab !== "contract") return;

    const scrollArea = scrollAreaRef.current;

    const checkScroll = () => {
      const scrollTop = scrollArea.scrollTop;
      const scrollHeight = scrollArea.scrollHeight;
      const clientHeight = scrollArea.clientHeight;
      
      if (scrollTop + clientHeight >= scrollHeight - 10) {
        setHasScrolledToBottom(true);
      }
    };

    scrollArea.addEventListener("scroll", checkScroll);
    setTimeout(checkScroll, 100);

    return () => {
      scrollArea.removeEventListener("scroll", checkScroll);
    };
  }, [isOpen, activeTab, contractData]);

  const handleSignContract = async () => {
    if (!isContractAccepted || !hasScrolledToBottom) return;

    setIsSigningContract(true);
    try {
      const response = await fetch(`/api/projects/${projectId}/contract`, {
        method: 'POST',
      });
      if (!response.ok) {
        throw new Error('Failed to sign contract');
      }
      setIsContractAccepted(true);
      toast.success("Contract signed successfully!");
      // Move to info tab after signing
      setActiveTab("info");
    } catch (error) {
      console.error("Error signing contract:", error);
      toast.error("Failed to sign contract. Please try again.");
    } finally {
      setIsSigningContract(false);
    }
  };

  const handleStartWork = async () => {
    // Ensure contract is signed before starting work
    if (!isContractAccepted && contractData) {
      toast.error("Please sign the contract first");
      setActiveTab("contract");
      return;
    }
    try {
      setIsStarting(true);
      
      // Check if project ID is valid (not 'pending')
      if (projectId === 'pending') {
        toast.error('Project is still being created. Please wait a moment and try again.');
        setIsStarting(false);
        return;
      }
      
      // Fetch deliverables for this project
      const delRes = await fetch(`/api/projects/${projectId}/deliverables`);
      if (!delRes.ok) {
        if (delRes.status === 404) {
          toast.error('Project not found. It may still be creating. Please try again in a moment.');
          return;
        }
        throw new Error('Failed to fetch deliverables');
      }
      
      const delData = await delRes.json();
      const deliverables = Array.isArray(delData?.deliverables) ? delData.deliverables : [];
      
      if (deliverables.length === 0) {
        toast.error('No deliverables found for this project');
        return;
      }
      
      // Sort by order and get the first deliverable
      deliverables.sort((a: any, b: any) => (a.order || 0) - (b.order || 0));
      const firstDeliverable = deliverables[0];
      
      // Start work on the first deliverable
      const startRes = await fetch(`/api/deliverables/${firstDeliverable.id}/start-work`, {
        method: 'POST',
      });
      
      if (!startRes.ok) {
        const error = await startRes.json();
        throw new Error(error.error || 'Failed to start work');
      }
      
      toast.success('Work started! You can now submit timesheets for this deliverable.');
      onClose();
    } catch (error: any) {
      console.error('Error starting work:', error);
      toast.error(error.message || 'Failed to start work');
    } finally {
      setIsStarting(false);
    }
  };

  const contractSigned = contractData ? isContractAccepted : true;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] bg-white border-gray-200 shadow-xl p-4 sm:p-6 flex flex-col overflow-hidden">
        <DialogHeader className="pb-3 sm:pb-4 flex-shrink-0">
          <DialogTitle className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-2">
            <CheckCircle2 className="h-6 w-6 text-green-600" />
            Project Commencement
          </DialogTitle>
        </DialogHeader>

        {/* Tabs */}
        <div className="flex border-b border-gray-200 mb-4">
          <button
            onClick={() => setActiveTab("contract")}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "contract"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            <FileText className="inline h-4 w-4 mr-2" />
            E-Contract
            {contractSigned && <CheckCircle2 className="inline h-4 w-4 ml-2 text-green-600" />}
          </button>
          <button
            onClick={() => {
              if (!contractSigned && contractData) {
                toast.error("Please sign the contract first");
                return;
              }
              setActiveTab("info");
            }}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "info"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            } ${!contractSigned && contractData ? "opacity-50 cursor-not-allowed" : ""}`}
            disabled={!contractSigned && contractData}
          >
            Project Info
          </button>
        </div>

        <div className="space-y-6 mt-4 overflow-y-auto flex-1 min-h-0">
          {activeTab === "contract" && contractData ? (
            <>
              {/* Congratulations Section */}
              <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-lg p-4 border border-green-200">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0">
                    <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                      <CheckCircle2 className="h-5 w-5 text-green-600" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-base font-semibold text-gray-900 mb-1">
                      Project Accepted - Contract Signing Required
                    </h3>
                    <p className="text-sm text-gray-700">
                      <strong>{clientName}</strong> has accepted your project proposal. Please review and sign the contract before starting work.
                    </p>
                  </div>
                </div>
              </div>

              {/* Contract Content - Scrollable */}
              <div className="border rounded-lg p-4 bg-gray-50 max-h-[400px] overflow-auto" ref={scrollAreaRef}>
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-gray-600 mb-4">
                    <FileText className="h-5 w-5" />
                    <h4 className="text-base font-semibold">E-Contract Agreement</h4>
                  </div>

                  {/* Contract sections */}
                  <section className="space-y-2">
                    <h5 className="font-semibold text-gray-900 text-sm border-b pb-1">1. Project Details</h5>
                    <div className="space-y-1 text-xs">
                      <div className="flex">
                        <span className="font-medium text-gray-700 w-24">Title:</span>
                        <span className="text-gray-900">{contractData.projectTitle}</span>
                      </div>
                      <div className="flex">
                        <span className="font-medium text-gray-700 w-24">Description:</span>
                        <span className="text-gray-900 flex-1">{contractData.projectDescription}</span>
                      </div>
                      <div className="flex">
                        <span className="font-medium text-gray-700 w-24">Budget:</span>
                        <span className="text-gray-900">
                          {typeof contractData.budget === "number" 
                            ? `INR ${Math.round(contractData.budget).toLocaleString()}` 
                            : contractData.budget || "TBD"}
                        </span>
                      </div>
                      <div className="flex">
                        <span className="font-medium text-gray-700 w-24">Start Date:</span>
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
                        <span className="font-medium text-gray-700 w-24">End Date:</span>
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

                  <section className="space-y-2">
                    <h5 className="font-semibold text-gray-900 text-sm border-b pb-1">2. Client Details</h5>
                    <div className="space-y-1 text-xs">
                      <div className="flex">
                        <span className="font-medium text-gray-700 w-24">Client Name:</span>
                        <span className="text-gray-900">{contractData.clientName}</span>
                      </div>
                    </div>
                  </section>

                  <section className="space-y-2">
                    <h5 className="font-semibold text-gray-900 text-sm border-b pb-1">3. Scope of Work</h5>
                    <div className="text-xs text-gray-700 space-y-1">
                      <p>You will work on the project deliverables as outlined below. Each deliverable must be completed according to the agreed timeline and quality standards.</p>
                      <p>You will submit detailed timesheets after each deliverable completion, which must be reviewed and approved by the client before payment processing.</p>
                    </div>
                  </section>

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
                              <div key={deliverable.id} className="border rounded p-2 bg-white text-xs">
                                <div className="font-semibold text-gray-900">
                                  Deliverable {index + 1}: {deliverable.title}
                                </div>
                                {deliverable.description && (
                                  <div className="text-gray-600 mt-1">{deliverable.description}</div>
                                )}
                                <div className="mt-1 flex justify-between">
                                  <span className="text-gray-600">Due: {dueDateDisplay}</span>
                                  <span className="font-medium">INR {Math.round(deliverable.amount).toLocaleString()}</span>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    ) : (
                      <p className="text-xs text-gray-600 italic">No specific deliverables defined.</p>
                    )}
                  </section>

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
                </div>
              </div>

              {/* Contract Acceptance Checkbox */}
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <div className="flex items-start gap-3">
                  <Checkbox
                    id="accept-contract-expert"
                    checked={isContractAccepted}
                    onCheckedChange={(checked) => setIsContractAccepted(checked === true)}
                    disabled={!hasScrolledToBottom}
                    className="mt-1"
                  />
                  <label
                    htmlFor="accept-contract-expert"
                    className={`text-sm flex-1 cursor-pointer ${!hasScrolledToBottom ? "text-gray-400" : "text-gray-700"}`}
                  >
                    {hasScrolledToBottom ? (
                      "I have read and understood all terms and conditions of this contract and agree to proceed with the project."
                    ) : (
                      <span className="italic">Please scroll to the bottom of the contract to enable acceptance.</span>
                    )}
                  </label>
                </div>
              </div>
            </>
          ) : activeTab === "info" ? (
            <>
          {/* Project Information */}
          <Card className="border-2 bg-gradient-to-br from-blue-50 to-indigo-50/30">
            <CardContent className="p-6">
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2 flex items-center gap-2">
                    <FileText className="h-5 w-5 text-blue-600" />
                    Project Details
                  </h3>
                  <div className="space-y-2">
                    <div>
                      <p className="text-sm font-medium text-gray-700">Project Title</p>
                      <p className="text-base font-bold text-gray-900">{projectTitle}</p>
                    </div>
                    {projectDescription && (
                      <div>
                        <p className="text-sm font-medium text-gray-700">Description</p>
                        <p className="text-sm text-gray-600">{projectDescription}</p>
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-4 mt-4">
                      {startDate && (
                        <div>
                          <p className="text-xs font-medium text-gray-600 mb-1 flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            Start Date
                          </p>
                          <p className="text-sm font-semibold text-gray-900">
                            {new Date(startDate).toLocaleDateString('en-US', { 
                              month: 'short', 
                              day: 'numeric', 
                              year: 'numeric' 
                            })}
                          </p>
                        </div>
                      )}
                      {endDate && (
                        <div>
                          <p className="text-xs font-medium text-gray-600 mb-1 flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            End Date
                          </p>
                          <p className="text-sm font-semibold text-gray-900">
                            {new Date(endDate).toLocaleDateString('en-US', { 
                              month: 'short', 
                              day: 'numeric', 
                              year: 'numeric' 
                            })}
                          </p>
                        </div>
                      )}
                      {budget && (
                        <div>
                          <p className="text-xs font-medium text-gray-600 mb-1 flex items-center gap-1">
                            <DollarSign className="h-3.5 w-3.5" />
                            Budget
                          </p>
                          <p className="text-sm font-semibold text-gray-900">
                            ₹{budget.toLocaleString('en-IN')}
                          </p>
                        </div>
                      )}
                      <div>
                        <p className="text-xs font-medium text-gray-600 mb-1 flex items-center gap-1">
                          <Target className="h-3.5 w-3.5" />
                          Client
                        </p>
                        <p className="text-sm font-semibold text-gray-900">{clientName}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Timesheet System Information */}
          <Card className="border-2 bg-gradient-to-br from-purple-50 to-pink-50/30">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Clock className="h-5 w-5 text-purple-600" />
                Timesheet System
              </h3>
              <div className="space-y-3 text-sm text-gray-700">
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-purple-600 font-bold text-xs">1</span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">Submit Timesheets</p>
                    <p className="text-gray-600">Log your work hours and activities for each deliverable. You can submit timesheets daily or weekly as you complete your work.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-purple-600 font-bold text-xs">2</span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">Client Review</p>
                    <p className="text-gray-600">The client will review and approve your timesheet entries. You'll be notified once they're approved.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-purple-600 font-bold text-xs">3</span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">Track Progress</p>
                    <p className="text-gray-600">Monitor your project progress and deliverable status in your dashboard. Start work on the next deliverable after the previous one is approved.</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Payment System Information */}
          <Card className="border-2 bg-gradient-to-br from-green-50 to-emerald-50/30">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-green-600" />
                Payment System
              </h3>
              <div className="space-y-3 text-sm text-gray-700">
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">Secure Escrow</p>
                    <p className="text-gray-600">Payments are held securely in escrow. The client pays for approved timesheets, and funds are released to you after approval.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">Deliverable-Based Payments</p>
                    <p className="text-gray-600">Each deliverable has an allocated amount. Once a deliverable is approved and paid, you'll receive payment for that milestone.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">Transparent Tracking</p>
                    <p className="text-gray-600">Track all payments, approvals, and pending amounts in your dashboard. You'll receive notifications for all payment updates.</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Important Notes */}
          <Card className="border-2 border-amber-200 bg-amber-50/50">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-amber-900">
                  <p className="font-semibold mb-1">Important Notes:</p>
                  <ul className="list-disc list-inside space-y-1 text-amber-800">
                    <li>Make sure to submit accurate timesheets for all work completed</li>
                    <li>Wait for client approval before starting the next deliverable</li>
                    <li>Keep track of your project progress and deadlines</li>
                    <li>Communicate with the client through the chat if you have any questions</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

            </>
          ) : (
            <div className="flex items-center justify-center py-8">
              {isLoadingContract ? (
                <div className="text-center">
                  <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
                  <p className="text-gray-600">Loading contract...</p>
                </div>
              ) : (
                <p className="text-gray-600">Loading contract data...</p>
              )}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t flex-shrink-0 mt-auto">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isStarting || isSigningContract}
          >
            Close
          </Button>
          {activeTab === "contract" && contractData ? (
            <Button
              onClick={handleSignContract}
              disabled={!isContractAccepted || !hasScrolledToBottom || isSigningContract}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              {isSigningContract ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin inline" />
                  Signing...
                </>
              ) : (
                "Sign & Continue to Project Info"
              )}
            </Button>
          ) : (
            <Button
              onClick={handleStartWork}
              disabled={isStarting || projectId === 'pending' || (!contractSigned && contractData)}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white disabled:opacity-50"
            >
              {isStarting ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2" />
                  Starting...
                </>
              ) : projectId === 'pending' ? (
                <>
                  <Clock className="h-4 w-4 mr-2" />
                  Loading Project...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  Start Work
                </>
              )}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

