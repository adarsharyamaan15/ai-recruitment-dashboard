"use client";

import { CheckCircle2, FileText, Clock, AlertCircle, Rocket } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface ProposalAcceptedMessageProps {
  content: string;
  isOwnMessage: boolean;
  createdAt: string | Date;
}

export default function ProposalAcceptedMessage({
  content,
  isOwnMessage,
  createdAt,
}: ProposalAcceptedMessageProps) {
  // Parse the message to extract proposal title
  const proposalTitleMatch = content.match(/"([^"]+)"/);
  const proposalTitle = proposalTitleMatch ? proposalTitleMatch[1] : "Project Proposal";
  
  // Check if it includes the full formatted message
  const hasFullMessage = content.includes("Project Management & Timesheets");

  return (
    <div className={`flex w-full ${isOwnMessage ? 'justify-end' : 'justify-start'} mb-1`}>
      <div className={`max-w-[85%] sm:max-w-[600px] flex flex-col ${isOwnMessage ? 'items-end' : 'items-start'}`}>
        {/* Sender label - always visible on mobile */}
        <div className={`text-[10px] sm:text-xs mb-0.5 px-2 ${isOwnMessage ? 'text-right' : 'text-left'} text-zinc-400`}>
          {isOwnMessage ? 'You' : 'Expert'}
        </div>
        
        <Card className={`w-full border-2 ${
          isOwnMessage 
            ? 'bg-blue-400/30 text-white border-blue-300/40 shadow-lg rounded-2xl rounded-br-sm' 
            : 'bg-zinc-800/50 text-white border-white/10 shadow-lg rounded-2xl rounded-bl-sm'
        }`}>
        <CardContent className="p-3 sm:p-5">
          {/* Header */}
          <div className={`flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4 pb-2 sm:pb-3 border-b ${
            isOwnMessage ? 'border-blue-400/30' : 'border-white/10'
          }`}>
            <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center flex-shrink-0 border ${
              isOwnMessage ? 'bg-blue-400/30 border-blue-300/40' : 'bg-white/10 border-white/10'
            }`}>
              <CheckCircle2 className="h-4 w-4 sm:h-6 sm:w-6 text-white" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-bold text-sm sm:text-lg text-white">
                Proposal Accepted!
              </h3>
              <p className={`text-xs sm:text-sm ${
                isOwnMessage ? 'text-white' : 'text-zinc-300'
              }`}>
                Great news! I've accepted your project proposal "{proposalTitle}"
              </p>
            </div>
          </div>

          {hasFullMessage ? (
            <>
              {/* Project Created Section */}
              <div className={`mb-3 sm:mb-4 p-2 sm:p-3 rounded-lg border ${
                isOwnMessage 
                  ? 'bg-blue-500/40 border-blue-400/50' 
                  : 'bg-white/10 border-white/10'
              }`}>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5 mt-0.5 flex-shrink-0 text-white" />
                  <div>
                    <p className="font-semibold text-xs sm:text-sm mb-1 text-white">
                      A new project has been created and is now active.
                    </p>
                    <p className={`text-xs sm:text-sm ${
                      isOwnMessage ? 'text-blue-100' : 'text-zinc-400'
                    }`}>
                      You can track progress in your dashboard.
                    </p>
                  </div>
                </div>
              </div>

              {/* Divider */}
              <div className={`my-3 sm:my-4 border-t ${
                isOwnMessage ? 'border-blue-300/40' : 'border-white/10'
              }`}></div>

              {/* Timesheets Section */}
              <div className="mb-3 sm:mb-4">
                <div className="flex items-center gap-2 mb-2 sm:mb-3">
                  <FileText className={`h-4 w-4 sm:h-5 sm:w-5 text-white flex-shrink-0`} />
                  <h4 className="font-semibold text-xs sm:text-base text-white">
                    Project Management & Timesheets
                  </h4>
                </div>
                <p className={`text-xs sm:text-sm mb-2 sm:mb-3 leading-relaxed ${
                  isOwnMessage ? 'text-white' : 'text-zinc-300'
                }`}>
                  After each deliverable is completed, I'll submit detailed timesheets that document the work performed.
                </p>
                <p className={`text-xs sm:text-sm mb-1.5 sm:mb-2 font-medium text-white`}>
                  These timesheets are essential for:
                </p>
                <ul className="list-none space-y-1 sm:space-y-1.5 mb-2 sm:mb-3 ml-3 sm:ml-4">
                  <li className={`flex items-start gap-2 text-xs sm:text-sm ${
                    isOwnMessage ? 'text-white' : 'text-zinc-300'
                  }`}>
                    <span className={`mt-1 ${
                      isOwnMessage ? 'text-emerald-300' : 'text-emerald-400'
                    }`}>•</span>
                    <span>Tracking progress</span>
                  </li>
                  <li className={`flex items-start gap-2 text-xs sm:text-sm ${
                    isOwnMessage ? 'text-white' : 'text-zinc-300'
                  }`}>
                    <span className={`mt-1 ${
                      isOwnMessage ? 'text-emerald-300' : 'text-emerald-400'
                    }`}>•</span>
                    <span>Ensuring transparency</span>
                  </li>
                  <li className={`flex items-start gap-2 text-xs sm:text-sm ${
                    isOwnMessage ? 'text-white' : 'text-zinc-300'
                  }`}>
                    <span className={`mt-1 ${
                      isOwnMessage ? 'text-emerald-300' : 'text-emerald-400'
                    }`}>•</span>
                    <span>Processing payments</span>
                  </li>
                </ul>
                <div className={`p-2 sm:p-2.5 rounded-md border ${
                  isOwnMessage 
                    ? 'bg-yellow-500/20 border-yellow-500/30' 
                    : 'bg-yellow-500/20 border-yellow-500/30'
                }`}>
                  <div className="flex items-start gap-2">
                    <AlertCircle className="h-3 w-3 sm:h-4 sm:w-4 mt-0.5 flex-shrink-0 text-yellow-400" />
                    <p className="text-[10px] sm:text-xs font-medium text-yellow-300">
                      Important: Please review and approve timesheets promptly, as payments are directly connected to approved timesheets.
                    </p>
                  </div>
                </div>
              </div>

              {/* Divider */}
              <div className={`my-3 sm:my-4 border-t ${
                isOwnMessage ? 'border-blue-300/40' : 'border-white/10'
              }`}></div>

              {/* Project Handling Section */}
              <div className="mb-3 sm:mb-4">
                <div className="flex items-center gap-2 mb-2 sm:mb-3">
                  <Clock className={`h-4 w-4 sm:h-5 sm:w-5 text-white flex-shrink-0`} />
                  <h4 className="font-semibold text-xs sm:text-base text-white">
                    Project Handling Process
                  </h4>
                </div>
                <ul className="space-y-1.5 sm:space-y-2">
                  <li className={`flex items-start gap-2 text-xs sm:text-sm ${
                    isOwnMessage ? 'text-white' : 'text-zinc-300'
                  }`}>
                    <CheckCircle2 className={`h-3 w-3 sm:h-4 sm:w-4 mt-0.5 flex-shrink-0 ${
                      isOwnMessage ? 'text-emerald-300' : 'text-emerald-400'
                    }`} />
                    <span>Deliverables will be completed according to the agreed timeline</span>
                  </li>
                  <li className={`flex items-start gap-2 text-xs sm:text-sm ${
                    isOwnMessage ? 'text-white' : 'text-zinc-300'
                  }`}>
                    <CheckCircle2 className={`h-3 w-3 sm:h-4 sm:w-4 mt-0.5 flex-shrink-0 ${
                      isOwnMessage ? 'text-emerald-300' : 'text-emerald-400'
                    }`} />
                    <span>Timesheets will be submitted after each deliverable completion</span>
                  </li>
                  <li className={`flex items-start gap-2 text-xs sm:text-sm ${
                    isOwnMessage ? 'text-white' : 'text-zinc-300'
                  }`}>
                    <CheckCircle2 className={`h-3 w-3 sm:h-4 sm:w-4 mt-0.5 flex-shrink-0 ${
                      isOwnMessage ? 'text-emerald-300' : 'text-emerald-400'
                    }`} />
                    <span>All timesheets must be properly documented and approved before payment processing</span>
                  </li>
                  <li className={`flex items-start gap-2 text-xs sm:text-sm ${
                    isOwnMessage ? 'text-white' : 'text-zinc-300'
                  }`}>
                    <CheckCircle2 className={`h-3 w-3 sm:h-4 sm:w-4 mt-0.5 flex-shrink-0 ${
                      isOwnMessage ? 'text-emerald-300' : 'text-emerald-400'
                    }`} />
                    <span>You can monitor project progress, review deliverables, and manage payments through your dashboard</span>
                  </li>
                  <li className={`flex items-start gap-2 text-xs sm:text-sm ${
                    isOwnMessage ? 'text-white' : 'text-zinc-300'
                  }`}>
                    <CheckCircle2 className={`h-3 w-3 sm:h-4 sm:w-4 mt-0.5 flex-shrink-0 ${
                      isOwnMessage ? 'text-emerald-300' : 'text-emerald-400'
                    }`} />
                    <span>Communication and updates will be shared regularly throughout the project lifecycle</span>
                  </li>
                </ul>
              </div>

              {/* Divider */}
              <div className={`my-3 sm:my-4 border-t ${
                isOwnMessage ? 'border-blue-300/40' : 'border-white/10'
              }`}></div>

              {/* Footer */}
              <div className="flex items-center gap-2 pt-2">
                <Rocket className={`h-4 w-4 sm:h-5 sm:w-5 text-white flex-shrink-0`} />
                <p className="text-xs sm:text-sm font-medium text-white">
                  The project is now ready to begin, and I'm excited to work with you!
                </p>
              </div>
            </>
          ) : (
            <p className={`text-xs sm:text-sm whitespace-pre-wrap ${
              isOwnMessage ? 'text-white' : 'text-zinc-300'
            }`}>{content}</p>
          )}

          {/* Timestamp */}
          <div className={`mt-3 sm:mt-4 pt-2 sm:pt-3 border-t text-[10px] sm:text-xs ${
            isOwnMessage 
              ? 'border-white/20 text-white' 
              : 'border-white/10 text-zinc-400'
          }`}>
            {new Date(createdAt).toLocaleTimeString([], { 
              hour: '2-digit', 
              minute: '2-digit' 
            })}
          </div>
        </CardContent>
      </Card>
        </div>
      </div>
  );
}

