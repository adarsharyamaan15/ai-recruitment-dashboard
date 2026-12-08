"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Bell, Star, MessageSquare, Calendar, Check, X, Trash2 } from "lucide-react";
import { toast } from "sonner";

interface Notification {
  id: string;
  title?: string;
  message: string;
  type?: string;
  isRead: boolean;
  createdAt: string;
  data?: any;
}

interface MobileNotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: Notification[];
  unreadCount: number;
  onMarkAsRead: (notificationId: string) => void;
  onMarkAllAsRead: () => void;
  onClearAll: () => void;
}

export default function MobileNotificationModal({
  isOpen,
  onClose,
  notifications,
  unreadCount,
  onMarkAsRead,
  onMarkAllAsRead,
  onClearAll,
}: MobileNotificationModalProps) {
  const router = useRouter();

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays}d ago`;
    
    return date.toLocaleDateString();
  };

  const getNotificationIcon = (type: string, message: string) => {
    if (type === 'feedback' || message.includes('feedback')) {
      return <Star className="h-5 w-5 text-yellow-500" />;
    }
    if (type === 'message' || message.includes('message')) {
      return <MessageSquare className="h-5 w-5 text-blue-500" />;
    }
    if (type === 'booking' || message.includes('booking') || message.includes('calendar')) {
      return <Calendar className="h-5 w-5 text-green-500" />;
    }
    return <Bell className="h-5 w-5 text-gray-500" />;
  };

  const handleNotificationClick = async (notification: Notification) => {
    // Always mark as read when clicked
    if (!notification.isRead) {
      onMarkAsRead(notification.id);
    }

    // Close modal immediately for better UX
    onClose();

    // Handle intelligent navigation based on notification type and data
    try {
      const data = notification.data || {};
      const type = (notification.type || '').toUpperCase();
      const message = (notification.message || '').toLowerCase();
      const currentPath = window.location.pathname;
      const isConsumerDashboard = currentPath.includes('/consumer-dashboard');

      if (isConsumerDashboard) {
        // MESSAGE notifications - navigate to specific conversation
        if (type === 'MESSAGE' || type === 'message' || message.includes('message')) {
          if (data.conversationId) {
            router.push(`/consumer-dashboard/chats/${data.conversationId}`);
            return;
          } else if (data.senderId) {
            router.push(`/consumer-dashboard/chats?expertId=${data.senderId}`);
            return;
          } else {
            router.push('/consumer-dashboard/chats');
            return;
          }
        }

        // JOB_PROPOSAL - check this FIRST before PROPOSAL
        if (type === 'JOB_PROPOSAL' || message.includes('job proposal') || message.includes('applied') || data.jobId) {
          if (data.jobId) {
            router.push(`/consumer-dashboard/jobs/${data.jobId}`);
            return;
          } else {
            router.push('/consumer-dashboard/jobs');
            return;
          }
        }

        // PROPOSAL notifications - only if not a job proposal
        if ((type === 'PROPOSAL' || type === 'proposal' || message.includes('proposal')) && !data.jobId) {
          if (data.proposalId) {
            router.push(`/consumer-dashboard/projects?proposalId=${data.proposalId}`);
            return;
          } else if (data.projectId) {
            router.push(`/consumer-dashboard/projects?projectId=${data.projectId}`);
            return;
          } else {
            router.push('/consumer-dashboard/projects');
            return;
          }
        }

        // PROPOSAL_ACCEPTED
        if (type === 'PROPOSAL_ACCEPTED' || message.includes('accepted') || message.includes('approved')) {
          if (data.projectId) {
            router.push(`/consumer-dashboard/projects?projectId=${data.projectId}`);
            return;
          } else {
            router.push('/consumer-dashboard/projects');
            return;
          }
        }

        // CLARIFICATION_REQUEST or COUNTER_PROPOSAL
        if (type === 'CLARIFICATION_REQUEST' || type === 'COUNTER_PROPOSAL' || 
            message.includes('clarification') || message.includes('counter')) {
          if (data.proposalId) {
            router.push(`/consumer-dashboard/projects?proposalId=${data.proposalId}`);
            return;
          } else {
            router.push('/consumer-dashboard/projects');
            return;
          }
        }

        // MATCH notifications
        if (type === 'match' || message.includes('match') || message.includes('expert')) {
          if (data.expertId) {
            router.push(`/consumer-dashboard/browse/${data.expertId}`);
            return;
          } else if (data.providerId) {
            router.push(`/consumer-dashboard/browse/${data.providerId}`);
            return;
          } else {
            router.push('/consumer-dashboard/matched');
            return;
          }
        }

        // PROJECT notifications
        if (type === 'project' || message.includes('project')) {
          if (data.projectId) {
            router.push(`/consumer-dashboard/projects?projectId=${data.projectId}`);
            return;
          } else {
            router.push('/consumer-dashboard/projects');
            return;
          }
        }

        // BOOKING notifications
        if (type === 'booking' || message.includes('booking') || message.includes('scheduled')) {
          if (data.bookingId) {
            router.push(`/consumer-dashboard/projects?bookingId=${data.bookingId}`);
            return;
          } else if (data.projectId) {
            router.push(`/consumer-dashboard/projects?projectId=${data.projectId}`);
            return;
          } else {
            router.push('/consumer-dashboard/projects');
            return;
          }
        }

        // Default for consumer dashboard
        router.push('/consumer-dashboard');
      } else {
        // Provider dashboard navigation (keep existing logic)
        if (notification.type === 'feedback' || notification.message.includes('feedback')) {
          router.push('/provider-dashboard/reviews');
        } else if (notification.type === 'message' || notification.message.includes('message')) {
          router.push('/provider-dashboard/clients');
        } else if (notification.type === 'booking' || notification.message.includes('booking')) {
          router.push('/provider-dashboard/calendar');
        } else {
          router.push('/provider-dashboard');
        }
      }
    } catch (error) {
      console.error('Error handling notification click:', error);
      router.push('/consumer-dashboard');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 bg-black/50 z-50"
            onClick={onClose}
          />
          
          {/* Slide-up Modal */}
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ 
              type: "spring", 
              damping: 25, 
              stiffness: 200,
              duration: 0.4 
            }}
            className="fixed bottom-0 left-0 right-0 z-50 bg-white rounded-t-3xl shadow-2xl max-h-[90vh] flex flex-col"
          >
            {/* Handle bar */}
            <div className="flex justify-center pt-4 pb-2">
              <div className="w-12 h-1 bg-gray-400 rounded-full"></div>
            </div>
            
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <div className="flex items-center gap-3">
                <Bell className="h-6 w-6 text-blue-600" />
                <h2 className="text-xl font-bold text-gray-900">
                  Notifications
                </h2>
                {unreadCount > 0 && (
                  <Badge className="bg-gradient-to-r from-red-500 to-pink-600 text-white border-0">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </Badge>
                )}
              </div>
              
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={onMarkAllAsRead}
                    className="text-sm text-blue-600 hover:text-blue-700"
                  >
                    Mark all read
                  </Button>
                )}
                {notifications.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={onClearAll}
                    className="text-red-500 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onClose}
                  className="h-8 w-8 p-0"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>
            </div>

            {/* Notifications List */}
            <ScrollArea className="flex-1 px-6 py-4 min-h-0">
              {notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Bell className="h-12 w-12 text-gray-400 mb-4" />
                  <p className="text-gray-500 text-lg font-medium mb-2">No notifications yet</p>
                  <p className="text-gray-400 text-sm">We'll notify you when something important happens</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {notifications.map((notification) => (
                    <motion.div
                      key={notification.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2 }}
                                             className={`p-4 rounded-xl border transition-all duration-200 cursor-pointer ${
                         !notification.isRead 
                           ? 'bg-blue-50 border-blue-200' 
                           : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                       }`}
                      onClick={() => handleNotificationClick(notification)}
                    >
                      <div className="flex items-start gap-4">
                                                 <div className="flex-shrink-0 mt-1">
                           {getNotificationIcon(notification.type || '', notification.message)}
                         </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                                                         <h3 className={`text-base font-medium ${
                               notification.isRead 
                                 ? 'text-gray-700' 
                                 : 'text-gray-900'
                             }`}>
                               {notification.title || notification.message}
                             </h3>
                             {!notification.isRead && (
                              <div className="flex-shrink-0">
                                <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                              </div>
                            )}
                          </div>
                                                     {notification.title && (
                             <p className={`text-sm mt-1 ${
                               notification.isRead 
                                 ? 'text-gray-500' 
                                 : 'text-gray-600'
                             }`}>
                               {notification.message}
                             </p>
                           )}
                          <p className="text-xs text-gray-400 mt-2">
                            {formatTimeAgo(notification.createdAt)}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </ScrollArea>


          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
