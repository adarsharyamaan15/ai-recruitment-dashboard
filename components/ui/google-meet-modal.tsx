"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Video, Link, ExternalLink } from "lucide-react";
import { toast } from "sonner";

interface GoogleMeetModalProps {
  isOpen: boolean;
  onClose: () => void;
  receiverId: string;
  receiverName: string;
  onSend: (meetLink: string) => Promise<void>;
}

export default function GoogleMeetModal({
  isOpen,
  onClose,
  receiverId,
  receiverName,
  onSend,
}: GoogleMeetModalProps) {
  const [meetLink, setMeetLink] = useState("");
  const [isSending, setIsSending] = useState(false);

  const handleSend = async () => {
    if (!meetLink.trim()) {
      toast.error("Please enter a Google Meet link");
      return;
    }

    // Basic validation for Google Meet links
    const meetLinkRegex = /^https:\/\/meet\.google\.com\/[a-z-]+$/i;
    if (!meetLinkRegex.test(meetLink.trim())) {
      toast.error("Please enter a valid Google Meet link");
      return;
    }

    setIsSending(true);
    try {
      await onSend(meetLink.trim());
      setMeetLink("");
      onClose();
      toast.success("Google Meet link sent successfully!");
    } catch (error) {
      console.error("Error sending Google Meet link:", error);
      toast.error("Failed to send Google Meet link");
    } finally {
      setIsSending(false);
    }
  };

  const handleTestLink = () => {
    if (meetLink.trim()) {
      window.open(meetLink.trim(), '_blank');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md bg-white border-0 shadow-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Video className="h-5 w-5 text-red-600" />
            Send Google Meet Link
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div>
            <Label htmlFor="meet-link" className="text-sm font-medium">
              Google Meet Link
            </Label>
            <div className="mt-1 relative">
              <Input
                id="meet-link"
                type="url"
                placeholder="https://meet.google.com/abc-defg-hij"
                value={meetLink}
                onChange={(e) => setMeetLink(e.target.value)}
                className="pr-10"
              />
              {meetLink.trim() && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleTestLink}
                  className="absolute right-1 top-1/2 transform -translate-y-1/2 h-8 w-8 p-0"
                  title="Test link"
                >
                  <ExternalLink className="h-4 w-4" />
                </Button>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Enter the Google Meet link you want to share with {receiverName}
            </p>
          </div>

          <div className="bg-blue-50 p-3 rounded-lg">
            <div className="flex items-start gap-2">
              <Link className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
              <div className="text-xs text-blue-800">
                <p className="font-medium mb-1">How to get a Google Meet link:</p>
                <ol className="list-decimal list-inside space-y-1">
                  <li>Go to <a href="https://meet.google.com" target="_blank" rel="noopener noreferrer" className="underline">meet.google.com</a></li>
                  <li>Click "New meeting" or "Join or start a meeting"</li>
                  <li>Copy the meeting link from your browser</li>
                  <li>Paste it here to share with {receiverName}</li>
                </ol>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isSending}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSend}
            disabled={!meetLink.trim() || isSending}
            className="bg-red-600 hover:bg-red-700"
          >
            {isSending ? "Sending..." : "Send Link"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
