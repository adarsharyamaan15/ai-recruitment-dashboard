"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Star, MessageSquare, Calendar, User } from "lucide-react";
import { toast } from "sonner";

interface Feedback {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  client: {
    id: string;
    name: string;
    email: string;
  };
}

export default function ReviewsPage() {
  const { data: session } = useSession();
  const [reviews, setReviews] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalReviews: 0,
    averageRating: 0,
    fiveStarReviews: 0,
  });

  useEffect(() => {
    if (session?.user) {
      fetchReviews();
    }
  }, [session]);

  const fetchReviews = async () => {
    try {
      const response = await fetch('/api/feedback/expert');
      if (response.ok) {
        const data: Feedback[] = await response.json();
        setReviews(data);
        
        // Calculate stats
        const totalReviews = data.length;
        const totalRating = data.reduce((sum, review) => sum + review.rating, 0);
        const averageRating = totalReviews > 0 ? totalRating / totalReviews : 0;
        const fiveStarReviews = data.filter(review => review.rating === 5).length;
        
        setStats({
          totalReviews,
          averageRating: Math.round(averageRating * 10) / 10, // Round to 1 decimal
          fiveStarReviews,
        });
      } else {
        toast.error('Failed to load reviews');
      }
    } catch (error) {
      console.error('Error fetching reviews:', error);
      toast.error('Failed to load reviews');
    } finally {
      setLoading(false);
    }
  };

  const StarRating = ({ rating }: { rating: number }) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-4 w-4 ${
              star <= rating
                ? 'fill-yellow-400 text-yellow-400'
                : 'text-zinc-600'
            }`}
          />
        ))}
      </div>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="bg-black min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-white" />
      </div>
    );
  }

  return (
    <div className="bg-black min-h-screen">
      <div className="max-w-7xl 2xl:max-w-[1600px] mx-auto px-4 lg:px-6 xl:px-8 2xl:px-16 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white font-[var(--font-space-grotesk)]">Your Reviews</h1>
          <p className="text-zinc-400 mt-2">
            See what your clients are saying about your work
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-zinc-400">Total Reviews</p>
                <p className="text-2xl font-bold text-white">{stats.totalReviews}</p>
              </div>
              <div className="p-3 rounded-full bg-white/10 border border-white/10">
                <MessageSquare className="h-6 w-6 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-zinc-400">Average Rating</p>
                <div className="flex items-center gap-2">
                  <p className="text-2xl font-bold text-white">{stats.averageRating}</p>
                  <StarRating rating={Math.round(stats.averageRating)} />
                </div>
              </div>
              <div className="p-3 rounded-full bg-white/10 border border-white/10">
                <Star className="h-6 w-6 text-yellow-400 fill-yellow-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-zinc-400">5-Star Reviews</p>
                <p className="text-2xl font-bold text-white">{stats.fiveStarReviews}</p>
              </div>
              <div className="p-3 rounded-full bg-white/10 border border-white/10">
                <Star className="h-6 w-6 text-green-400 fill-green-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Reviews List */}
      {reviews.length === 0 ? (
        <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
          <CardContent className="pt-6">
            <div className="text-center py-12">
              <div className="mx-auto w-16 h-16 bg-white/10 border border-white/10 rounded-full flex items-center justify-center mb-4">
                <MessageSquare className="h-8 w-8 text-zinc-400" />
              </div>
              <h3 className="text-lg font-medium text-white mb-2">
                No reviews yet
              </h3>
              <p className="text-zinc-400 max-w-md mx-auto">
                When clients provide feedback on your work, it will appear here. 
                Keep delivering great results to earn positive reviews!
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => (
            <Card key={review.id} className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl overflow-hidden hover:border-white/20 transition-all">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <Avatar className="h-12 w-12">
                    <AvatarImage src="" alt={review.client.name} />
                    <AvatarFallback className="bg-white/10 text-white border border-white/10">
                      {review.client.name?.charAt(0)?.toUpperCase() || 'C'}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="font-semibold text-white">{review.client.name}</h3>
                        <p className="text-sm text-zinc-400">{review.client.email}</p>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-zinc-500">
                        <Calendar className="h-4 w-4" />
                        <span>{formatDate(review.createdAt)}</span>
                      </div>
                    </div>
                    
                    <div className="mb-3">
                      <StarRating rating={review.rating} />
                    </div>
                    
                    <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                      <p className="text-white leading-relaxed">
                        "{review.comment}"
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      </div>
    </div>
  );
} 