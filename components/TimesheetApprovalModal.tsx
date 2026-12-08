"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  CheckCircle, 
  Play,
  Calendar,
  Target,
  TrendingUp,
  AlertCircle,
  Clock
} from "lucide-react";
import { toast } from "sonner";

interface TimesheetApprovalModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  projectTitle: string;
  deliverableTitle: string;
  deliverableId: string;
  clientName: string;
}

export default function TimesheetApprovalModal({
  isOpen,
  onClose,
  projectId,
  projectTitle,
  deliverableTitle,
  deliverableId,
  clientName,
}: TimesheetApprovalModalProps) {
  const [isStarting, setIsStarting] = useState(false);

  const handleStartWork = async () => {
    try {
      setIsStarting(true);
      
      // Start work on the next deliverable
      const startRes = await fetch(`/api/deliverables/${deliverableId}/start-work`, {
        method: 'POST',
      });
      
      if (!startRes.ok) {
        const error = await startRes.json();
        throw new Error(error.error || 'Failed to start work');
      }
      
      toast.success('Work started on next deliverable!');
      onClose();
    } catch (error: any) {
      console.error('Error starting work:', error);
      toast.error(error.message || 'Failed to start work');
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-white">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent flex items-center gap-2">
            <CheckCircle className="h-6 w-6 text-green-500" />
            Timesheet Approved!
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Success Message */}
          <Card className="border-2 border-green-200 bg-gradient-to-br from-green-50 to-emerald-50/30">
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                  <CheckCircle className="h-6 w-6 text-green-600" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    Your timesheet has been approved!
                  </h3>
                  <p className="text-gray-700">
                    Great work! Your timesheet for <span className="font-semibold">{deliverableTitle}</span> has been approved by {clientName}.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Project Information */}
          <Card className="border-2 bg-gradient-to-br from-blue-50 to-indigo-50/30">
            <CardContent className="p-6">
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-4">
                  <Target className="h-5 w-5 text-indigo-600" />
                  <h3 className="text-lg font-semibold text-gray-900">Project Details</h3>
                </div>
                
                <div className="space-y-3">
                  <div>
                    <div className="text-sm font-medium text-gray-600 mb-1">Project</div>
                    <div className="text-base font-semibold text-gray-900">{projectTitle}</div>
                  </div>
                  
                  <div>
                    <div className="text-sm font-medium text-gray-600 mb-1">Completed Deliverable</div>
                    <div className="text-base font-semibold text-gray-900">{deliverableTitle}</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Next Steps */}
          <Card className="border-2 bg-gradient-to-br from-yellow-50 to-orange-50/30">
            <CardContent className="p-6">
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp className="h-5 w-5 text-orange-600" />
                  <h3 className="text-lg font-semibold text-gray-900">Next Steps</h3>
                </div>
                
                <div className="space-y-3 text-gray-700">
                  <p>
                    You can now start working on the next deliverable. Click the button below to begin.
                  </p>
                  
                  <div className="bg-white/60 rounded-lg p-4 border border-orange-200">
                    <div className="flex items-start gap-3">
                      <Clock className="h-5 w-5 text-orange-600 mt-0.5" />
                      <div>
                        <div className="font-semibold text-gray-900 mb-1">Ready to Continue</div>
                        <div className="text-sm text-gray-600">
                          Once you start work on the next deliverable, you can submit timesheets for it.
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Start Work Button */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={isStarting}
            >
              Close
            </Button>
            <Button
              onClick={handleStartWork}
              disabled={isStarting || deliverableId === 'pending'}
              className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white disabled:opacity-50"
            >
              {isStarting ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2" />
                  Starting...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  Start Next Deliverable
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

