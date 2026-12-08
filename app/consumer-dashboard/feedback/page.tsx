"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Star, CheckCircle, AlertCircle } from "lucide-react";
import { toast } from "sonner";

interface Expert {
  id: string;
  name: string;
  email: string;
  hasFeedback?: boolean;
  providerProfile?: {
    bio: string;
    expertise: string;
  };
}

interface Booking {
  id: string;
  providerId: string;
  status: string;
  startDate: string;
  endDate?: string;
  provider: Expert;
}

interface FeedbackData {
  expertId: string;
  rating: number;
  comment: string;
  projectId?: string;
}

export default function FeedbackPage() {
  const { data: session } = useSession();
  const [experts, setExperts] = useState<Expert[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [feedbackData, setFeedbackData] = useState<Record<string, FeedbackData>>({});
  const [submittedFeedback, setSubmittedFeedback] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (session?.user) {
      fetchCompletedBookings();
    }
  }, [session]);

  const fetchCompletedBookings = async () => {
    try {
      const response = await fetch('/api/consumer/bookings?status=COMPLETED');
      if (response.ok) {
        const bookings: Booking[] = await response.json();
        
        // Get unique experts from completed bookings
        const uniqueExperts = bookings.reduce((acc: Expert[], booking) => {
          const existingExpert = acc.find(expert => expert.id === booking.providerId);
          if (!existingExpert) {
            acc.push(booking.provider);
          }
          return acc;
        }, []);
        
        // Check which experts already have feedback
        const expertsWithFeedback = await Promise.all(
          uniqueExperts.map(async (expert) => {
            try {
              const feedbackResponse = await fetch(`/api/feedback/check?expertId=${expert.id}`);
              const hasFeedback = feedbackResponse.ok && (await feedbackResponse.json()).hasFeedback;
              return { ...expert, hasFeedback };
            } catch (error) {
              console.error(`Error checking feedback for expert ${expert.id}:`, error);
              return { ...expert, hasFeedback: false };
            }
          })
        );
        
        // Only show experts without feedback
        const expertsWithoutFeedback = expertsWithFeedback.filter(expert => !expert.hasFeedback);
        setExperts(expertsWithoutFeedback);
      }
    } catch (error) {
      console.error('Error fetching bookings:', error);
      toast.error('Failed to load experts');
    } finally {
      setLoading(false);
    }
  };

  const handleRatingChange = (expertId: string, rating: number) => {
    setFeedbackData(prev => ({
      ...prev,
      [expertId]: {
        ...prev[expertId],
        expertId,
        rating
      }
    }));
  };

  const handleCommentChange = (expertId: string, comment: string) => {
    setFeedbackData(prev => ({
      ...prev,
      [expertId]: {
        ...prev[expertId],
        expertId,
        comment
      }
    }));
  };

  const handleSubmitFeedback = async (expertId: string) => {
    const feedback = feedbackData[expertId];
    if (!feedback || !feedback.rating || !feedback.comment.trim()) {
      toast.error('Please provide both rating and comment');
      return;
    }

    setSubmitting(expertId);
    try {
      const response = await fetch('/api/feedback/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          expertId,
          clientId: session?.user?.id,
          rating: feedback.rating,
          comment: feedback.comment.trim(),
          // projectId is optional here; legacy feedback page is booking-based
          projectId: feedback.projectId,
        }),
      });

      if (response.ok) {
        toast.success('Feedback submitted successfully!');
        setSubmittedFeedback(prev => new Set([...prev, expertId]));
        // Clear the feedback data for this expert
        setFeedbackData(prev => {
          const newData = { ...prev };
          delete newData[expertId];
          return newData;
        });
      } else {
        const error = await response.json();
        toast.error(error.error || error.message || 'Failed to submit feedback');
      }
    } catch (error) {
      console.error('Error submitting feedback:', error);
      toast.error('Failed to submit feedback');
    } finally {
      setSubmitting(null);
    }
  };

  const StarRating = ({ rating, onRatingChange, disabled = false }: {
    rating: number;
    onRatingChange: (rating: number) => void;
    disabled?: boolean;
  }) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => !disabled && onRatingChange(star)}
            disabled={disabled}
            className={`transition-colors ${
              disabled ? 'cursor-default' : 'cursor-pointer hover:scale-110'
            }`}
          >
            <Star
              className={`h-6 w-6 ${
                star <= rating
                  ? 'fill-yellow-400 text-yellow-400'
                  : 'text-gray-300'
              }`}
            />
          </button>
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Expert Feedback</h1>
          <p className="text-gray-600 mt-2">
            Share your experience with experts you've worked with
          </p>
        </div>
      </div>

      {experts.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No completed bookings found
              </h3>
              <p className="text-gray-600">
                You can only provide feedback for experts you've completed work with.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6">
          {experts.map((expert) => {
            const feedback = feedbackData[expert.id];
            const isSubmitted = submittedFeedback.has(expert.id);
            const isSubmitting = submitting === expert.id;

            return (
              <Card key={expert.id} className="overflow-hidden">
                <CardHeader className="pb-4">
                  <div className="flex items-start gap-4">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src="" alt={expert.name} />
                      <AvatarFallback className="bg-gradient-to-r from-blue-500 to-purple-600 text-white">
                        {expert.name?.charAt(0)?.toUpperCase() || 'E'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <CardTitle className="text-lg">{expert.name}</CardTitle>
                        {isSubmitted && (
                          <Badge variant="secondary" className="bg-green-100 text-green-800">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Feedback Submitted
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-gray-600">{expert.email}</p>
                      {expert.providerProfile?.expertise && (
                        <p className="text-sm text-gray-500 mt-1">
                          {expert.providerProfile.expertise}
                        </p>
                      )}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-0">
                  {isSubmitted ? (
                    <Alert>
                      <CheckCircle className="h-4 w-4" />
                      <AlertDescription>
                        Thank you for your feedback! Your review has been submitted successfully.
                      </AlertDescription>
                    </Alert>
                  ) : (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Rating
                        </label>
                        <StarRating
                          rating={feedback?.rating || 0}
                          onRatingChange={(rating) => handleRatingChange(expert.id, rating)}
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Your Feedback
                        </label>
                        <Textarea
                          placeholder="Share your experience working with this expert..."
                          value={feedback?.comment || ''}
                          onChange={(e) => handleCommentChange(expert.id, e.target.value)}
                          className="min-h-[100px]"
                        />
                      </div>

                      <div className="flex justify-end">
                        <Button
                          onClick={() => handleSubmitFeedback(expert.id)}
                          disabled={isSubmitting || !feedback?.rating || !feedback?.comment?.trim()}
                          className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                        >
                          {isSubmitting ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Submitting...
                            </>
                          ) : (
                            'Submit Feedback'
                          )}
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
} 