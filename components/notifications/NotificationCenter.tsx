"use client";

import { useState, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Bell, X, Mail, MessageSquare, UserPlus, CheckCircle, AlertCircle, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { getPusherClient } from "@/lib/pusher-client";
import { format } from "date-fns";

interface Notification {
  id: string;
  type: 'message' | 'match' | 'booking' | 'project' | 'system' | 'PROPOSAL' | 'MESSAGE' | 'JOB_PROPOSAL' | 'PROPOSAL_ACCEPTED' | 'CLARIFICATION_REQUEST' | 'COUNTER_PROPOSAL' | 'SYSTEM';
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  data?: {
    conversationId?: string;
    proposalId?: string;
    projectId?: string;
    expertId?: string;
    providerId?: string;
    bookingId?: string;
    jobId?: string;
    senderId?: string;
    senderName?: string;
    messageId?: string;
    [key: string]: any;
  };
  senderId?: string;
  senderName?: string;
}

interface NotificationCenterProps {
  isOpen?: boolean;
  onClose?: () => void;
  notifications?: Notification[];
  unreadCount?: number;
  onMarkAllAsRead?: () => void;
}

export default function NotificationCenter({ 
  isOpen = false, 
  onClose, 
  notifications: externalNotifications, 
  unreadCount: externalUnreadCount,
  onMarkAllAsRead: externalMarkAllAsRead
}: NotificationCenterProps = {}) {
  const { data: session } = useSession();
  const router = useRouter();
  const [internalNotifications, setInternalNotifications] = useState<Notification[]>([]);
  const [internalUnreadCount, setInternalUnreadCount] = useState(0);
  
  // Use external data if provided, otherwise use internal state
  const notifications = externalNotifications || internalNotifications;
  const unreadCount = externalUnreadCount || internalUnreadCount;
  const [isLoading, setIsLoading] = useState(false);
  
  const pusherRef = useRef<any>(null);
  const channelRef = useRef<any>(null);

  // Load notifications
  useEffect(() => {
    if (session?.user?.id && !externalNotifications) {
      fetchNotifications();
    }
  }, [session?.user?.id, externalNotifications]);

  // Refresh notifications when notification center is opened
  useEffect(() => {
    if (isOpen && session?.user?.id && !externalNotifications) {
      fetchNotifications();
    }
  }, [isOpen, session?.user?.id, externalNotifications]);

  // Initialize Pusher for real-time notifications
  useEffect(() => {
    if (!session?.user?.id) return;

    // Check if Pusher environment variables are configured
    const hasPusherConfig = process.env.NEXT_PUBLIC_PUSHER_KEY && process.env.NEXT_PUBLIC_PUSHER_CLUSTER;
    if (!hasPusherConfig) {
      console.log('Pusher not configured, skipping real-time notifications');
      return;
    }

    const pusher = getPusherClient();
    if (!pusher) {
      console.log('Pusher client not available, skipping real-time notifications');
      return;
    }

    try {
      const channelName = `private-user-${session.user.id}`;
      const channel = pusher.subscribe(channelName);
      
      channel.bind('new-notification', (data: Notification) => {
        setInternalNotifications(prev => [data, ...prev]);
        setInternalUnreadCount(prev => prev + 1);
      });

      channel.bind('notification-updated', (data: { id: string; isRead: boolean }) => {
        setInternalNotifications(prev => 
          prev.map(notif => 
            notif.id === data.id 
              ? { ...notif, isRead: data.isRead }
              : notif
          )
        );
        if (data.isRead) {
          setInternalUnreadCount(prev => Math.max(0, prev - 1));
        }
      });

      pusherRef.current = pusher;
      channelRef.current = channel;
    } catch (error) {
      console.error('Error setting up Pusher:', error);
    }

    return () => {
      if (channelRef.current) {
        pusher.unsubscribe(`private-user-${session.user.id}`);
      }
    };
  }, [session?.user?.id, externalNotifications, onClose]);

  const fetchNotifications = async () => {
    try {
      console.log('Fetching notifications...');
      setIsLoading(true);
      const response = await fetch('/api/consumer/notifications');
      if (response.ok) {
        const data = await response.json();
        console.log('Notifications fetched:', data.notifications?.length || 0, 'notifications');
        setInternalNotifications(data.notifications || []);
        setInternalUnreadCount(data.unreadCount || 0);
      } else {
        console.error('Failed to fetch notifications:', response.status, response.statusText);
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const markAsRead = async (notificationId: string) => {
    try {
      // Try client-notifications endpoint first (for ClientNotification model)
      let response = await fetch(`/api/client-notifications/${notificationId}/read`, {
        method: 'POST',
      });
      
      // If that fails, try the regular notifications endpoint (for Notification model)
      if (!response.ok) {
        response = await fetch(`/api/notifications/${notificationId}/read`, {
          method: 'POST',
        });
      }
      
      if (response.ok) {
        setInternalNotifications(prev => 
          prev.map(notif => 
            notif.id === notificationId 
              ? { ...notif, isRead: true }
              : notif
          )
        );
        setInternalUnreadCount(prev => Math.max(0, prev - 1));
        
        // If external notifications are provided, trigger update via callback
        if (externalNotifications && externalMarkAllAsRead) {
          // The parent component should handle the state update
        }
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      // Try client-notifications endpoint first (for ClientNotification model)
      let response = await fetch('/api/client-notifications/mark-all-read', {
        method: 'POST',
      });
      
      // If that fails, try the regular notifications endpoint (for Notification model)
      if (!response.ok) {
        response = await fetch('/api/notifications/mark-all-read', {
          method: 'POST',
        });
      }
      
      if (response.ok) {
        // If external callback is provided, use it (for parent component state management)
        if (externalMarkAllAsRead) {
          externalMarkAllAsRead();
        } else {
          // Otherwise, update internal state
          setInternalNotifications(prev => prev.map(notif => ({ ...notif, isRead: true })));
          setInternalUnreadCount(0);
        }
        toast.success('All notifications marked as read');
      } else {
        console.error('Failed to mark all notifications as read:', response.status);
        toast.error('Failed to mark all notifications as read');
      }
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      toast.error('Failed to mark all notifications as read');
    }
  };

  const handleNotificationClick = async (notification: Notification) => {
    // Always mark as read when clicked (even if already read, to ensure state is synced)
    await markAsRead(notification.id);

    // Close notification center immediately for better UX
    if (onClose) {
      onClose();
    }

    // Handle intelligent navigation based on notification type and data
    try {
      const data = notification.data || {};
      const type = notification.type?.toUpperCase() || '';
      const message = (notification.message || '').toLowerCase();
      
      // MESSAGE notifications - navigate to specific conversation
      if (type === 'MESSAGE' || type === 'message' || message.includes('message')) {
        if (data.conversationId) {
          router.push(`/consumer-dashboard/chats/${data.conversationId}`);
          return;
        } else if (data.senderId) {
          // Try to find or create conversation with sender
          router.push(`/consumer-dashboard/chats?expertId=${data.senderId}`);
          return;
        } else {
          router.push('/consumer-dashboard/chats');
          return;
        }
      }

      // JOB_PROPOSAL - navigate to jobs page (check this FIRST before PROPOSAL)
      if (type === 'JOB_PROPOSAL' || message.includes('job proposal') || message.includes('applied') || data.jobId) {
        if (data.jobId) {
          router.push(`/consumer-dashboard/jobs/${data.jobId}`);
          return;
        } else {
          router.push('/consumer-dashboard/jobs');
          return;
        }
      }

      // PROPOSAL notifications - navigate to projects or specific proposal (only if not a job proposal)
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

      // PROPOSAL_ACCEPTED - navigate to projects
      if (type === 'PROPOSAL_ACCEPTED' || message.includes('accepted') || message.includes('approved')) {
        if (data.projectId) {
          router.push(`/consumer-dashboard/projects?projectId=${data.projectId}`);
          return;
        } else {
          router.push('/consumer-dashboard/projects');
          return;
        }
      }

      // CLARIFICATION_REQUEST or COUNTER_PROPOSAL - navigate to projects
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

      // MATCH notifications - navigate to matched experts or specific expert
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

      // PROJECT notifications - navigate to projects page
      if (type === 'project' || message.includes('project')) {
        if (data.projectId) {
          router.push(`/consumer-dashboard/projects?projectId=${data.projectId}`);
          return;
        } else {
          router.push('/consumer-dashboard/projects');
          return;
        }
      }

      // BOOKING notifications - navigate to projects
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

      // SYSTEM notifications - stay on current page or go to dashboard
      if (type === 'SYSTEM' || type === 'system') {
        // System notifications typically don't need navigation
        return;
      }

      // Default: navigate to dashboard
      router.push('/consumer-dashboard');
    } catch (error) {
      console.error('Error handling notification click:', error);
      // On error, still navigate to dashboard
      router.push('/consumer-dashboard');
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'MESSAGE':
      case 'message':
        return <MessageSquare className="h-4 w-4 text-blue-500" />;
      case 'match':
        return <UserPlus className="h-4 w-4 text-green-500" />;
      case 'PROPOSAL':
      case 'project':
        return <CheckCircle className="h-4 w-4 text-purple-500" />;
      case 'booking':
        return <Bell className="h-4 w-4 text-orange-500" />;
      case 'system':
        return <Info className="h-4 w-4 text-gray-500" />;
      default:
        return <Bell className="h-4 w-4 text-gray-500" />;
    }
  };

  const formatNotificationTime = (createdAt: string) => {
    const date = new Date(createdAt);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return format(date, 'MMM d');
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Desktop version */}
      <div 
        className="fixed inset-0 z-50 flex items-start justify-end pt-16 pr-4 hidden sm:flex"
        onClick={(e) => {
          // Close if clicking on the backdrop (not the panel itself)
          if (e.target === e.currentTarget && onClose) {
            onClose();
          }
        }}
      >
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="w-96 max-h-[80vh] bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden"
              onClick={(e) => {
                // Prevent clicks inside the panel from closing it
                e.stopPropagation();
              }}
            >
              <Card className="border-0 shadow-none">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">Notifications</CardTitle>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onClose && onClose()}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="p-0">
                  <div>
                    {/* Header Actions */}
                    <div className="px-4 pb-2 flex items-center justify-between">
                      <span className="text-sm text-gray-600">
                        {unreadCount} unread
                      </span>
                      {unreadCount > 0 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={markAllAsRead}
                          className="text-xs text-blue-600 hover:text-blue-700"
                        >
                          Mark all as read
                        </Button>
                      )}
                    </div>

                    {/* Notifications List */}
                    <ScrollArea className="h-96">
                      {isLoading ? (
                        <div className="p-4 text-center text-gray-500">
                          Loading notifications...
                        </div>
                      ) : notifications.length === 0 ? (
                        <div className="p-8 text-center text-gray-500">
                          <Bell className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                          <p className="text-lg font-medium">No notifications yet</p>
                          <p className="text-sm">We'll notify you when something important happens</p>
                        </div>
                      ) : (
                        <div className="px-4 pb-4">
                          <AnimatePresence>
                            {notifications.map((notification) => (
                              <motion.div
                                key={notification.id}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 20 }}
                                className={`p-3 rounded-lg cursor-pointer transition-all duration-200 hover:bg-gray-50 border-l-4 ${
                                  notification.type === 'MESSAGE' ? 'border-l-blue-500' :
                                  notification.type === 'match' ? 'border-l-green-500' :
                                  notification.type === 'PROPOSAL' ? 'border-l-purple-500' :
                                  notification.type === 'booking' ? 'border-l-orange-500' :
                                  'border-l-gray-500'
                                } ${!notification.isRead ? 'bg-opacity-100' : 'bg-opacity-50'}`}
                                onClick={() => handleNotificationClick(notification)}
                              >
                                <div className="flex items-start gap-3">
                                  <div className="flex-shrink-0 mt-0.5">
                                    {getNotificationIcon(notification.type)}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-start justify-between">
                                      <p className="text-sm font-medium text-gray-900">
                                        {notification.title}
                                      </p>
                                      <span className="text-xs text-gray-500 ml-2">
                                        {formatNotificationTime(notification.createdAt)}
                                      </span>
                                    </div>
                                    <p className="text-sm text-gray-600 mt-1">
                                      {notification.message}
                                    </p>
                                    {!notification.isRead && (
                                      <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                                    )}
                                  </div>
                                </div>
                              </motion.div>
                            ))}
                          </AnimatePresence>
                        </div>
                      )}
                    </ScrollArea>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Mobile version */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="fixed inset-0 bg-black/50 z-40 sm:hidden"
              onClick={() => onClose && onClose()}
            />
            
            {/* Slide-up Menu */}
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
              className="fixed bottom-0 left-0 right-0 z-50 sm:hidden bg-white text-foreground rounded-t-3xl shadow-2xl"
              style={{ maxHeight: '90vh', minHeight: '60vh' }}
            >
              {/* Handle bar */}
              <div className="flex justify-center pt-4 pb-2">
                <div className="w-12 h-1 bg-gray-400 rounded-full"></div>
              </div>
              
              {/* Close button */}
              <button 
                onClick={() => onClose && onClose()}
                className="absolute top-4 right-4 p-2 rounded-full hover:bg-gray-100 transition-colors"
              >
                <X size={24} />
              </button>
              
              {/* Header */}
              <div className="px-6 pt-2 pb-4">
                <h2 className="text-xl font-semibold text-gray-900">Notifications</h2>
              </div>

              {/* Menu content */}
              <div className="px-6 py-6 space-y-6 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 120px)' }}>
                {/* Header Actions */}
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">
                    {unreadCount} unread
                  </span>
                  {unreadCount > 0 && (
                    <button
                      onClick={markAllAsRead}
                      className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                    >
                      Mark all as read
                    </button>
                  )}
                </div>

                {/* Notifications List */}
                {isLoading ? (
                  <div className="text-center text-gray-500 py-8">
                    Loading notifications...
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="text-center text-gray-500 py-8">
                    <Bell className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p className="text-lg font-medium">No notifications yet</p>
                    <p className="text-sm">We'll notify you when something important happens</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <AnimatePresence>
                      {notifications.map((notification) => (
                        <motion.div
                          key={notification.id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 20 }}
                          className={`p-4 rounded-xl cursor-pointer transition-all duration-200 hover:bg-gray-50 border-l-4 ${
                            notification.type === 'MESSAGE' ? 'border-l-blue-500' :
                            notification.type === 'match' ? 'border-l-green-500' :
                            notification.type === 'PROPOSAL' ? 'border-l-purple-500' :
                            notification.type === 'booking' ? 'border-l-orange-500' :
                            'border-l-gray-500'
                          } ${!notification.isRead ? 'bg-blue-50/50' : 'bg-gray-50/50'}`}
                          onClick={() => handleNotificationClick(notification)}
                        >
                          <div className="flex items-start gap-3">
                            <div className="flex-shrink-0 mt-1">
                              {getNotificationIcon(notification.type)}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between">
                                <p className="text-sm font-medium text-gray-900">
                                  {notification.title}
                                </p>
                                <span className="text-xs text-gray-500 ml-2">
                                  {formatNotificationTime(notification.createdAt)}
                                </span>
                              </div>
                              <p className="text-sm text-gray-600 mt-1">
                                {notification.message}
                              </p>
                              {!notification.isRead && (
                                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}