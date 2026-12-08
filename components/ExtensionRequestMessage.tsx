"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, CheckCircle, XCircle, Loader2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

interface ExtensionRequestMessageProps {
  message: {
    id: string;
    content: string;
    senderId: string;
    receiverId: string;
    createdAt: string;
    type: string;
  };
  currentUserId: string;
  isClient: boolean;
}

export default function ExtensionRequestMessage({
  message,
  currentUserId,
  isClient,
}: ExtensionRequestMessageProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [status, setStatus] = useState<"pending" | "approved" | "rejected">("pending");

  let requestData: any = {};
  try {
    requestData = JSON.parse(message.content);
  } catch (e) {
    console.error("Error parsing extension request data:", e);
    return null;
  }

  const extensionRequestId = requestData.extensionRequestId;
  const deliverableTitle = requestData.deliverableTitle;
  const currentDueDate = requestData.currentDueDate
    ? new Date(requestData.currentDueDate)
    : null;
  const requestedDueDate = requestData.requestedDueDate
    ? new Date(requestData.requestedDueDate)
    : null;
  const reason = requestData.reason;
  const newDueDate = requestData.newDueDate ? new Date(requestData.newDueDate) : null;
  const rejectionReason = requestData.rejectionReason;

  // Determine if this is an approval/rejection message
  const isApprovalMessage = message.type === "extension_request_approved";
  const isRejectionMessage = message.type === "extension_request_rejected";

  // Determine if current user is the sender (needed for early returns)
  const isSender = message.senderId === currentUserId;

  if (isApprovalMessage) {
    return (
      <div className={`flex ${isSender ? "justify-end" : "justify-start"} mb-4`}>
        <Card className={`max-w-md p-4 border ${
          isSender ? 'bg-blue-400/30 text-white border-blue-300/40' : 'bg-zinc-800/50 text-white border-white/10'
        }`}>
          <div className="flex items-start gap-3">
            <CheckCircle className={`h-5 w-5 mt-0.5 flex-shrink-0 ${
              isSender ? 'text-emerald-400' : 'text-emerald-400'
            }`} />
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <span className="font-semibold text-white">Extension Approved</span>
                <Badge variant="outline" className={`${
                  isSender 
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' 
                    : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                }`}>
                  Approved
                </Badge>
              </div>
              <p                 className={`text-sm mb-2 ${
                  isSender ? 'text-blue-100' : 'text-zinc-300'
                }`}>
                <span className="font-medium">{deliverableTitle}</span> deadline has been extended.
              </p>
              {newDueDate && (
                <div                 className={`flex items-center gap-2 text-sm ${
                  isSender ? 'text-blue-100' : 'text-zinc-400'
                }`}>
                  <Calendar className="h-4 w-4" />
                  <span>
                    New due date:{" "}
                    <span className="font-medium">
                      {format(newDueDate, "MMMM d, yyyy")}
                    </span>
                  </span>
                </div>
              )}
            </div>
          </div>
        </Card>
      </div>
    );
  }

  if (isRejectionMessage) {
    return (
      <div className={`flex ${isSender ? "justify-end" : "justify-start"} mb-4`}>
        <Card className={`max-w-md p-4 border ${
          isSender ? 'bg-blue-400/30 text-white border-blue-300/40' : 'bg-zinc-800/50 text-white border-white/10'
        }`}>
          <div className="flex items-start gap-3">
            <XCircle className={`h-5 w-5 mt-0.5 flex-shrink-0 ${
              isSender ? 'text-red-400' : 'text-red-400'
            }`} />
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <span className="font-semibold text-white">Extension Rejected</span>
                <Badge variant="outline" className={`${
                  isSender 
                    ? 'bg-red-500/20 text-red-400 border-red-500/30' 
                    : 'bg-red-500/20 text-red-400 border-red-500/30'
                }`}>
                  Rejected
                </Badge>
              </div>
              <p                 className={`text-sm mb-2 ${
                  isSender ? 'text-blue-100' : 'text-zinc-300'
                }`}>
                The extension request for <span className="font-medium">{deliverableTitle}</span>{" "}
                has been rejected.
              </p>
              {rejectionReason && (
                <div className={`mt-2 p-2 rounded text-sm ${
                  isSender 
                    ? 'bg-red-100 text-red-700' 
                    : 'bg-red-500/20 text-red-300'
                }`}>
                  <span className="font-medium">Reason:</span> {rejectionReason}
                </div>
              )}
            </div>
          </div>
        </Card>
      </div>
    );
  }

  // This is the initial extension request
  const canApprove = isClient && !isSender && status === "pending";

  const handleApprove = async () => {
    if (!extensionRequestId) return;

    setIsProcessing(true);
    try {
      const response = await fetch(`/api/extension-requests/${extensionRequestId}/approve`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.error || "Failed to approve extension request");
      }

      setStatus("approved");
      toast.success("Extension request approved");
    } catch (error: any) {
      console.error("Error approving extension request:", error);
      toast.error(error?.message || "Failed to approve extension request");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!extensionRequestId) return;

    const rejectionReason = prompt("Please provide a reason for rejecting this extension request (optional):");
    
    setIsProcessing(true);
    try {
      const response = await fetch(`/api/extension-requests/${extensionRequestId}/reject`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rejectionReason: rejectionReason || undefined,
        }),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.error || "Failed to reject extension request");
      }

      setStatus("rejected");
      toast.success("Extension request rejected");
    } catch (error: any) {
      console.error("Error rejecting extension request:", error);
      toast.error(error?.message || "Failed to reject extension request");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className={`flex ${isSender ? "justify-end" : "justify-start"} mb-4`}>
      <Card className={`max-w-md p-4 border ${
        isSender 
          ? "bg-blue-500/20 text-white border-blue-400/30" 
          : "bg-zinc-800/50 text-white border-white/10"
      }`}>
        <div className="flex items-start gap-3">
          <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0 text-white" />
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className="font-semibold text-white">
                {isSender ? "Extension Request Sent" : "Extension Request"}
              </span>
              {status === "pending" && (
                <Badge
                  variant="outline"
                  className={`${
                    isSender 
                      ? "bg-blue-500/30 text-white border-blue-400/30" 
                      : "bg-white/10 text-white border-white/10"
                  }`}
                >
                  Pending
                </Badge>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <p className="text-sm font-medium mb-1 text-white">
                  Deliverable: <span className="font-semibold">{deliverableTitle}</span>
                </p>
              </div>

              {currentDueDate && (
                <div className={`flex items-center gap-2 text-sm ${
                  isSender ? "text-blue-200" : "text-zinc-400"
                }`}>
                  <Clock className="h-4 w-4" />
                  <span>
                    Old due date:{" "}
                    <span className="font-medium">{format(currentDueDate, "MMMM d, yyyy")}</span>
                  </span>
                </div>
              )}

              {requestedDueDate && (
                <div className={`flex items-center gap-2 text-sm ${
                  isSender ? "text-blue-200" : "text-zinc-400"
                }`}>
                  <Calendar className="h-4 w-4" />
                  <span>
                    Requested new date:{" "}
                    <span className="font-medium">{format(requestedDueDate, "MMMM d, yyyy")}</span>
                  </span>
                </div>
              )}

              {reason && (
                <div className={`p-2 rounded text-sm border ${
                  isSender 
                    ? "bg-blue-400/30 border-blue-300/40 text-white" 
                    : "bg-white/10 border-white/10 text-white"
                }`}>
                  <span className="font-medium">Reason:</span>
                  <p className={`mt-1 ${
                    isSender ? "text-blue-100" : "text-zinc-300"
                  }`}>{reason}</p>
                </div>
              )}

              {canApprove && (
                <div className="flex gap-2 pt-2">
                  <Button
                    size="sm"
                    onClick={handleApprove}
                    disabled={isProcessing}
                    className="bg-blue-400/30 hover:bg-blue-400/40 text-white font-medium border border-blue-300/40 flex-1"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Approve
                      </>
                    )}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleReject}
                    disabled={isProcessing}
                    className="border-white/20 text-white hover:bg-white/10 flex-1"
                  >
                    {isProcessing ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <XCircle className="h-4 w-4 mr-2" />
                        Reject
                      </>
                    )}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

