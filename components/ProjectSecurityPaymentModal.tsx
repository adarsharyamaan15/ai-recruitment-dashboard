"use client";

import { BRAND } from "@/lib/brand";
import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { CheckCircle2, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  projectTitle: string;
  expertName: string;
  budget?: number | null;
  onPaid?: (projectId: string) => void;
  // Optional explicit flag from caller to indicate a contract is required.
  // This is more reliable than inferring solely from contractData presence.
  requiresContractFlag?: boolean;
  contractData?: {
    projectId: string;
    projectTitle: string;
    projectDescription: string;
    expertName: string;
    expertEmail: string;
    clientName: string;
    budget: number | string;
    startDate: string;
    endDate: string;
    deliverables: Array<{
      id: string;
      title: string;
      description: string | null;
      amount: number;
      order: number;
      status: string;
    }>;
  } | null;
};

export default function ProjectSecurityPaymentModal({
  isOpen,
  onClose,
  projectId,
  projectTitle,
  expertName,
  budget,
  onPaid,
  requiresContractFlag,
  contractData,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);
  const [isContractAccepted, setIsContractAccepted] = useState(false);
  const [isSigningContract, setIsSigningContract] = useState(false);
  const [activeTab, setActiveTab] = useState<"contract" | "payment">("contract");
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // Maintain an internal copy of contract data so the modal can fetch it
  // itself if the parent hasn't provided it yet (e.g. when opened from outside chat).
  const [internalContractData, setInternalContractData] = useState<typeof contractData | null>(
    contractData ?? null
  );
  const [contractLoadError, setContractLoadError] = useState<string | null>(null);

  // Keep internal contract data in sync when parent updates it.
  useEffect(() => {
    setInternalContractData(contractData ?? null);
  }, [contractData]);

  const depositAmount = useMemo(() => {
    const b = typeof budget === "number" ? budget : 0;
    const baseAmount = Math.max(1, Math.round(b * 0.1));
    // Add 18% GST
    const gstAmount = Math.round(baseAmount * 0.18);
    return {
      base: baseAmount,
      gst: gstAmount,
      total: baseAmount + gstAmount
    };
  }, [budget]);

  const formattedBudget = useMemo(() => {
    const b = typeof budget === "number" ? budget : 0;
    return b > 0 ? `INR ${b.toLocaleString()}` : "Not specified";
  }, [budget]);

  useEffect(() => {
    if (!isOpen) {
      setError(null);
      setHasScrolledToBottom(false);
      setIsContractAccepted(false);
      setActiveTab("contract");
      setContractLoadError(null);
    }
    
    // Add custom overlay style when modal is open
    if (isOpen) {
      const style = document.createElement('style');
      style.id = 'security-payment-modal-overlay';
      style.textContent = `
        [data-radix-dialog-overlay] {
          background-color: rgba(255, 255, 255, 0.95) !important;
          backdrop-filter: blur(4px);
        }
      `;
      document.head.appendChild(style);
      
      return () => {
        const existingStyle = document.getElementById('security-payment-modal-overlay');
        if (existingStyle) {
          existingStyle.remove();
        }
      };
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

  const ensureRazorpayScript = useCallback(async () => {
    const src = "https://checkout.razorpay.com/v1/checkout.js";
    if (document.querySelector(`script[src="${src}"]`)) return;
    await new Promise<void>((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = () => resolve();
      s.onerror = () => reject();
      document.body.appendChild(s);
    });
  }, []);

  const handleSignContract = useCallback(async () => {
    // Only require explicit acceptance; don't hard-block on scroll position
    if (!isContractAccepted) return;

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
      // Move to payment tab after signing
      setActiveTab("payment");
    } catch (error) {
      console.error("Error signing contract:", error);
      toast.error("Failed to sign contract. Please try again.");
    } finally {
      setIsSigningContract(false);
    }
  }, [projectId, isContractAccepted]);

  const handlePay = useCallback(async () => {
    // Ensure contract is signed before payment
    if (!isContractAccepted && internalContractData) {
      toast.error("Please sign the contract first");
      setActiveTab("contract");
      return;
    }
    try {
      setLoading(true);
      setError(null);

      // Step 1: create intent
      const intentRes = await fetch(`/api/projects/${projectId}/security-payment/intent`, { method: "POST" });
      if (!intentRes.ok) {
        const err = await intentRes.json().catch(() => ({}));
        throw new Error(err?.error || "Failed to create payment order");
      }
      const intent = await intentRes.json();

      // Step 2: load Razorpay
      await ensureRazorpayScript();
      const Razorpay = (window as any).Razorpay;
      if (!Razorpay) throw new Error("Razorpay SDK failed to load");

      // Step 3: close modal before opening Razorpay checkout
      onClose();
      
      // Step 4: open checkout
      const rzp = new Razorpay({
        key: intent.keyId,
        amount: Math.round((intent.amount || 0) * 100),
        currency: intent.currency || "INR",
        order_id: intent.orderId,
        name: BRAND.name,
        description: `Advance payment for ${projectTitle}`,
        notes: { projectId },
        handler: async (resp: any) => {
          try {
            const vr = await fetch("/api/projects/security-payment/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: resp.razorpay_order_id,
                razorpay_payment_id: resp.razorpay_payment_id,
                razorpay_signature: resp.razorpay_signature,
              }),
            });
            if (!vr.ok) {
              const e = await vr.json().catch(() => ({}));
              throw new Error(e?.error || "Verification failed");
            }
            if (onPaid) onPaid(projectId);
          } catch (e: any) {
            // Payment failed - could show error toast here if needed
            console.error("Payment verification failed:", e);
          }
        },
        modal: {
          ondismiss: () => {
            // User closed Razorpay modal - modal is already closed, no action needed
          }
        },
        theme: { color: "#2563eb" },
      });
      rzp.open();
    } catch (e: any) {
      setError(e?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [projectId, projectTitle, ensureRazorpayScript, onClose, onPaid, isContractAccepted, internalContractData]);

  // Distinguish between "no contract required" and "contract required but still loading".
  // Prefer the explicit flag from the caller when provided; otherwise, infer from data.
  const requiresContract =
    typeof requiresContractFlag === "boolean"
      ? requiresContractFlag
      : typeof internalContractData !== "undefined" && internalContractData !== null;
  const hasContractData = !!internalContractData;
  // If a contract is required, only treat it as signed when the user has accepted it.
  // If no contract is required, treat as already signed.
  const contractSigned = requiresContract ? isContractAccepted : true;

  // Fallback: if a contract is required but we don't yet have data from the parent,
  // fetch it directly here so the E-Contract tab doesn't stay empty.
  useEffect(() => {
    const shouldFetch =
      isOpen && requiresContract && !hasContractData && !!projectId;
    if (!shouldFetch) return;

    let cancelled = false;

    const fetchContract = async () => {
      try {
        setContractLoadError(null);
        const res = await fetch(`/api/projects/${projectId}/contract`);
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body?.error || `Failed to load contract (status ${res.status})`);
        }
        const json = await res.json();
        if (!cancelled) {
          if (json?.contractData) {
            setInternalContractData(json.contractData);
          } else {
            setContractLoadError("No contract details were found for this project.");
          }
        }
      } catch (e: any) {
        if (!cancelled) {
          console.error("SecurityPaymentModal - error fetching contract data:", e);
          setContractLoadError(e?.message || "Failed to load contract details.");
        }
      }
    };

    fetchContract();

    return () => {
      cancelled = true;
    };
  }, [isOpen, requiresContract, hasContractData, projectId]);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => (!open ? onClose() : null)}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] bg-white border-gray-200 shadow-xl p-4 sm:p-6 flex flex-col overflow-hidden">
        <DialogHeader className="pb-3 sm:pb-4 flex-shrink-0">
          <DialogTitle className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-2">
            <CheckCircle2 className="h-6 w-6 text-green-600" />
            Expert accepted your project
          </DialogTitle>
          <DialogDescription className="text-sm sm:text-base text-gray-600 mt-2">
            {expertName} has accepted your project proposal and will start working immediately. Please review and sign the contract, then complete the advance payment to unlock communication.
          </DialogDescription>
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
              setActiveTab("payment");
            }}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "payment"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            } ${!contractSigned && contractData ? "opacity-50 cursor-not-allowed" : ""}`}
            disabled={!contractSigned && !!contractData}
          >
            Payment
          </button>
        </div>
        
        <div className="space-y-4 sm:space-y-6 py-2 sm:py-4 overflow-y-auto flex-1 min-h-0">
          {activeTab === "contract" ? (
            internalContractData ? (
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
                      Congratulations! Your project has been accepted
                    </h3>
                    <p className="text-sm text-gray-700">
                      <strong>{internalContractData.expertName}</strong> has accepted your project proposal and will start working immediately on the deliverables outlined below.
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

                  {/* Contract sections - similar to ContractAcceptanceModal */}
                  <section className="space-y-2">
                    <h5 className="font-semibold text-gray-900 text-sm border-b pb-1">1. Project Details</h5>
                    <div className="space-y-1 text-xs">
                      <div className="flex">
                        <span className="font-medium text-gray-700 w-24">Title:</span>
                        <span className="text-gray-900">{internalContractData.projectTitle}</span>
                      </div>
                      <div className="flex">
                        <span className="font-medium text-gray-700 w-24">Description:</span>
                        <span className="text-gray-900 flex-1">{internalContractData.projectDescription}</span>
                      </div>
                      <div className="flex">
                        <span className="font-medium text-gray-700 w-24">Budget:</span>
                        <span className="text-gray-900">
                          {typeof internalContractData.budget === "number" 
                            ? `INR ${Math.round(internalContractData.budget).toLocaleString()}` 
                            : internalContractData.budget || "TBD"}
                        </span>
                      </div>
                      <div className="flex">
                        <span className="font-medium text-gray-700 w-24">Start Date:</span>
                        <span className="text-gray-900">
                          {internalContractData.startDate 
                            ? new Date(internalContractData.startDate).toLocaleDateString("en-US", { 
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
                          {internalContractData.endDate 
                            ? new Date(internalContractData.endDate).toLocaleDateString("en-US", { 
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
                    <h5 className="font-semibold text-gray-900 text-sm border-b pb-1">2. Expert Details</h5>
                    <div className="space-y-1 text-xs">
                      <div className="flex">
                        <span className="font-medium text-gray-700 w-24">Name:</span>
                        <span className="text-gray-900">{internalContractData.expertName}</span>
                      </div>
                      <div className="flex">
                        <span className="font-medium text-gray-700 w-24">Email:</span>
                        <span className="text-gray-900">{internalContractData.expertEmail}</span>
                      </div>
                    </div>
                  </section>

                  <section className="space-y-2">
                    <h5 className="font-semibold text-gray-900 text-sm border-b pb-1">3. Scope of Work</h5>
                    <div className="text-xs text-gray-700 space-y-1">
                      <p>The expert will work on the project deliverables as outlined below. Each deliverable will be completed according to the agreed timeline and quality standards.</p>
                      <p>The expert will submit detailed timesheets after each deliverable completion, which must be reviewed and approved by the client before payment processing.</p>
                    </div>
                  </section>

                  <section className="space-y-2">
                    <h5 className="font-semibold text-gray-900 text-sm border-b pb-1">4. Deliverables and Due Dates</h5>
                    {internalContractData.deliverables && internalContractData.deliverables.length > 0 ? (
                      <div className="space-y-2">
                        {internalContractData.deliverables
                          .sort((a, b) => a.order - b.order)
                          .map((deliverable, index) => {
                            const calculateDueDate = () => {
                              if (!internalContractData.startDate || !internalContractData.endDate) return null;
                              const start = new Date(internalContractData.startDate);
                              const end = new Date(internalContractData.endDate);
                              const totalDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
                              const daysPerDeliverable = totalDays / internalContractData.deliverables.length;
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
                                  <span className="font-medium">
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

                  <section className="space-y-2 pb-4">
                    <h5 className="font-semibold text-gray-900 text-sm border-b pb-1">5. Terms and Conditions</h5>
                    <div className="text-xs text-gray-700 space-y-1">
                      <ul className="list-disc list-inside space-y-0.5 ml-2">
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

              {/* Contract Acceptance Checkbox */}
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <div className="flex items-start gap-3">
                  <Checkbox
                    id="accept-contract"
                    checked={isContractAccepted}
                    onCheckedChange={(checked) => setIsContractAccepted(checked === true)}
                    className="mt-1"
                  />
                  <label
                    htmlFor="accept-contract"
                    className="text-sm flex-1 cursor-pointer text-gray-700"
                  >
                    I have read and understood all terms and conditions of this contract and agree to proceed with the project.
                  </label>
                </div>
              </div>
            </>
            ) : requiresContract ? (
              <div className="flex items-center justify-center py-12">
                <div className="flex flex-col items-center gap-3 text-gray-600">
                  {contractLoadError ? (
                    <>
                      <p className="text-sm text-red-600 text-center max-w-md">
                        {contractLoadError}
                      </p>
                    </>
                  ) : (
                    <>
                      <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
                      <p className="text-sm">Loading contract details...</p>
                    </>
                  )}
                </div>
              </div>
            ) : null
          ) : (
            <>
          {/* Payment Information Card */}
          <div className="bg-blue-50 rounded-lg p-3 sm:p-5 border border-blue-200">
            <h3 className="text-xs sm:text-sm font-semibold text-blue-700 uppercase tracking-wide mb-3 sm:mb-4">Payment Information</h3>
            <div className="space-y-2 sm:space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm text-gray-700">Advance Payment (10%):</span>
                <span className="text-xs sm:text-sm font-semibold text-gray-900 whitespace-nowrap">INR {depositAmount.base.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm text-gray-700">GST (18%):</span>
                <span className="text-xs sm:text-sm font-semibold text-gray-900 whitespace-nowrap">INR {depositAmount.gst.toLocaleString()}</span>
              </div>
              <div className="pt-2 border-t border-blue-200 flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-semibold text-gray-900">Total Amount:</span>
                <span className="text-base sm:text-lg font-bold text-blue-700 whitespace-nowrap">INR {depositAmount.total.toLocaleString()}</span>
              </div>
              <div className="pt-2 border-t border-blue-200">
                <p className="text-xs text-gray-600 leading-relaxed">
                  This advance payment secures your project and unlocks full communication with the expert. The remaining 90% will be processed upon project completion or as per agreed milestones.
                </p>
              </div>
            </div>
          </div>

          {/* What happens next */}
          <div className="bg-green-50 rounded-lg p-3 sm:p-5 border border-green-200">
            <h3 className="text-xs sm:text-sm font-semibold text-green-700 uppercase tracking-wide mb-2 sm:mb-3">What happens next?</h3>
            <ul className="space-y-1.5 sm:space-y-2 text-xs sm:text-sm text-gray-700">
              <li className="flex items-start gap-2">
                <span className="text-green-600 mt-0.5 sm:mt-1 flex-shrink-0">✓</span>
                <span>Chat and communication will be unlocked immediately after payment</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-green-600 mt-0.5 sm:mt-1 flex-shrink-0">✓</span>
                <span>You can start collaborating with {expertName} right away</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-green-600 mt-0.5 sm:mt-1 flex-shrink-0">✓</span>
                <span>Project tracking and deliverables will be available in your dashboard</span>
              </li>
            </ul>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 sm:p-4">
              <p className="text-xs sm:text-sm text-red-600">{error}</p>
            </div>
              )}
            </>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-3 pt-3 sm:pt-4 border-t border-gray-200 flex-shrink-0 mt-auto">
          <Button 
            variant="outline" 
            onClick={onClose} 
            disabled={loading || isSigningContract}
            className="px-4 sm:px-6 text-sm sm:text-base order-2 sm:order-1"
          >
            Close
          </Button>
          {activeTab === "contract" && contractData ? (
            <Button 
              onClick={handleSignContract} 
              disabled={!isContractAccepted || isSigningContract} 
              className="bg-green-600 hover:bg-green-700 text-white px-6 sm:px-8 py-2 text-sm sm:text-base order-1 sm:order-2"
            >
              {isSigningContract ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin inline" />
                  Signing...
                </>
              ) : (
                "Sign & Continue to Payment"
              )}
            </Button>
          ) : (
            <Button 
              onClick={handlePay} 
              disabled={loading || (requiresContract && !contractSigned) || (requiresContract && !hasContractData)} 
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 sm:px-8 py-2 text-sm sm:text-base order-1 sm:order-2"
            >
              {loading ? "Processing..." : "Make Advance Payment"}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}