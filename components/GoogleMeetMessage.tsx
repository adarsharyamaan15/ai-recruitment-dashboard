"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Video, ExternalLink, Calendar, Clock } from "lucide-react";

interface GoogleMeetMessageProps {
  meetLink: string;
  isOwnMessage: boolean;
  createdAt: string;
}

export default function GoogleMeetMessage({
  meetLink,
  isOwnMessage,
  createdAt,
}: GoogleMeetMessageProps) {
  const handleJoinMeeting = () => {
    window.open(meetLink, '_blank');
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <Card className={`max-w-sm ${isOwnMessage ? 'ml-auto' : 'mr-auto'} border-2 ${
      isOwnMessage ? 'border-blue-300/40 bg-blue-400/30 text-white' : 'border-white/10 bg-zinc-800/50 text-white'
    }`}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          {/* Video Icon */}
          <div className="flex-shrink-0">
            <div className={`h-12 w-12 rounded-lg flex items-center justify-center border ${
              isOwnMessage ? 'bg-blue-400/30 border-blue-300/40' : 'bg-white/10 border-white/10'
            }`}>
              <Video className="h-6 w-6 text-white" />
            </div>
          </div>

          {/* Meeting Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="outline" className={`text-xs ${
                isOwnMessage 
                  ? 'bg-zinc-100 text-zinc-800 border-zinc-300' 
                  : 'bg-white/10 text-white border-white/10'
              }`}>
                Google Meet
              </Badge>
            </div>
            
            <h4 className="font-medium text-sm mb-2 text-white">
              Video Call Invitation
            </h4>
            
            <p className={`text-xs mb-3 break-all ${
              isOwnMessage ? 'text-blue-100' : 'text-zinc-400'
            }`}>
              {meetLink}
            </p>

            <div                 className={`flex items-center gap-2 text-xs mb-3 ${
                  isOwnMessage ? 'text-blue-100' : 'text-zinc-400'
                }`}>
              <Clock className="h-3 w-3" />
              <span>Sent at {formatTime(createdAt)}</span>
            </div>

            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={handleJoinMeeting}
                className="flex-1 text-white text-xs font-medium bg-blue-400/30 hover:bg-blue-400/40 border border-blue-300/40"
              >
                <Video className="h-3 w-3 mr-1" />
                Join Meeting
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={handleJoinMeeting}
                className={`text-xs ${
                  isOwnMessage 
                    ? 'border-blue-300/40 text-white hover:bg-blue-400/30' 
                    : 'border-white/10 text-white hover:bg-white/10'
                }`}
                title="Open in new tab"
              >
                <ExternalLink className="h-3 w-3" />
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
