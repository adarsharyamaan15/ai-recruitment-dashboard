"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Star, Loader2, CheckCircle } from "lucide-react";
import { toast } from "sonner";

interface ProjectReviewFormProps {
  expertId: string;
  projectId: string;
  onReviewSubmitted?: () => void;
}

export default function ProjectReviewForm({
  expertId,
  projectId,
  onReviewSubmitted,
}: ProjectReviewFormProps) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const StarRating = ({ rating, onRatingChange }: { rating: number; onRatingChange: (value: number) => void }) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onRatingChange(star)}
            className="transition-transform hover:scale-110"
          >
            <Star
              className={`h-5 w-5 ${
                star <= rating ? "fill-yellow-400 text-yellow-400" : "text-gray-300"
              }`}
            />
          </button>
        ))}
      </div>
    );
  };

  const handleSubmit = async () => {
    if (!rating || !comment.trim()) {
      toast.error("Please provide both a star rating and feedback.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/feedback/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expertId,
          rating,
          comment: comment.trim(),
          projectId,
        }),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || err.message || "Failed to submit review");
      }

      toast.success("Review submitted. Thank you for your feedback!");
      setRating(0);
      setComment("");
      
      if (onReviewSubmitted) {
        onReviewSubmitted();
      }
    } catch (error: any) {
      console.error("Error submitting review:", error);
      toast.error(error?.message || "Failed to submit review");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="border-emerald-200 bg-emerald-50/60">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <CheckCircle className="h-4 w-4 text-emerald-600" />
          Project completed – share your feedback
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-1">
          <Label className="text-sm">Rate your experience</Label>
          <StarRating rating={rating} onRatingChange={setRating} />
        </div>
        <div className="space-y-1">
          <Label className="text-sm">Write a short review</Label>
          <Textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="How was your experience working with this expert?"
            className="min-h-[80px]"
          />
        </div>
        <div className="flex justify-end">
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting || rating === 0 || !comment.trim()}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Submitting...
              </>
            ) : (
              "Submit Review"
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

