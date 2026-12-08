"use client";

import { BRAND } from "@/lib/brand";
import { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { formatMessagePreview } from "@/lib/message-preview";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { 
  MessageSquare, 
  Search, 
  Send, 
  MoreVertical,
  Phone,
  Video,
  Mail,
  Clock,
  Check,
  CheckCheck,
  Loader2,
  User,
  Bot,
  Sparkles,
  ArrowLeft,
  MoreHorizontal,
  Plus,
  X,
  FileText,
  Upload,
  Star,
  CheckCircle
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { containsPhoneNumber } from "@/lib/phone-number-validator";
import EnhancedTimesheetCard from "@/components/ui/enhanced-timesheet-card";
import ProjectProposalModalNew from "@/components/ProjectProposalModalNew";
import JobDetailsMessage from "@/components/JobDetailsMessage";
import FileUploadModal from "@/components/FileUploadModal";
import ProjectProposalMessage from "@/components/ProjectProposalMessage";
import FileMessage from "@/components/FileMessage";
import GoogleMeetModal from "@/components/ui/google-meet-modal";
import GoogleMeetMessage from "@/components/GoogleMeetMessage";
import ProposalAcceptedMessage from "@/components/chat/ProposalAcceptedMessage";
import ProjectReviewForm from "@/components/chat/ProjectReviewForm";
import ExtensionRequestMessage from "@/components/ExtensionRequestMessage";
import { getPusherClient } from "@/lib/pusher-client";
const SecurityPaymentModal = dynamic(() => import('@/components/ProjectSecurityPaymentModal'), { ssr: false });

interface Chat {
  id: string;
  expertId: string;
  expertName: string;
  expertEmail: string;
  expertImage?: string;
  lastMessage?: string;
  lastMessageTime?: Date;
  unreadCount: number;
  isOnline: boolean;
  status: 'active' | 'busy' | 'away';
  projectTitle?: string;
  projectId?: string | null;
  projectStatus?: string | null;
  reviewSubmitted?: boolean;
}

interface Message {
  id: string;
  content: string;
  senderId: string;
  receiverId: string;
  createdAt: string;
  type?: string;
  sender: {
    id: string;
    name: string | null;
    email: string;
  };
}

export default function ChatsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [chats, setChats] = useState<Chat[]>([]);
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  async function loadRazorpayScript(src: string) {
    if (typeof window === 'undefined') return;
    if (document.querySelector(`script[src="${src}"]`)) return;
    await new Promise<void>((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => resolve();
      s.onerror = () => reject();
      document.body.appendChild(s);
    });
  }
  const [filteredChats, setFilteredChats] = useState<Chat[]>([]);
  const [chatMessage, setChatMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [view, setView] = useState<'list' | 'chat'>('list');
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [showProjectProposalModal, setShowProjectProposalModal] = useState(false);
  const [showFileUploadModal, setShowFileUploadModal] = useState(false);
  const [showGoogleMeetModal, setShowGoogleMeetModal] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const addMenuRef = useRef<HTMLDivElement>(null);
  const pusherRef = useRef<any>(null);
  const channelRef = useRef<any>(null);
  const [isChatLocked, setIsChatLocked] = useState(false);
  const [lockInfo, setLockInfo] = useState<{
    projectId: string;
    projectTitle: string;
    providerName: string;
    budgetNum: number | null;
    needsContractSigning: boolean;
  } | null>(null);
  const [securityModalOpen, setSecurityModalOpen] = useState(false);
  const [isChatEnded, setIsChatEnded] = useState(false);
  const [isProjectCompleted, setIsProjectCompleted] = useState(false);
  const [completedProject, setCompletedProject] = useState<{ projectId: string } | null>(null);
  const [hasReviewSubmitted, setHasReviewSubmitted] = useState(false);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  
  // Update isChatEnded and isProjectCompleted when selectedChat changes
  useEffect(() => {
    const checkProjectStatus = async () => {
      if (!selectedChat) {
        setIsChatEnded(false);
        setIsProjectCompleted(false);
        setCompletedProject(null);
        setHasReviewSubmitted(false);
        return;
      }

      // Always fetch latest project status from API to ensure accuracy
      if (selectedChat.id) {
        try {
          const res = await fetch(`/api/conversations/${selectedChat.id}`);
          if (res.ok) {
            const convData = await res.json();
            const apiProjectStatus = convData.projectStatus;
            
            console.log('Project status check:', {
              chatId: selectedChat.id,
              projectId: convData.projectId,
              projectStatus: apiProjectStatus,
              reviewSubmitted: convData.reviewSubmitted,
              isProjectCompleted: apiProjectStatus === 'COMPLETED'
            });
            
            if (apiProjectStatus === 'COMPLETED') {
              console.log('Setting project as completed - closing chat');
              setIsChatEnded(true);
              setIsProjectCompleted(true);
              if (convData.projectId) {
                setCompletedProject({ projectId: convData.projectId });
              }
              if (convData.reviewSubmitted !== undefined) {
                setHasReviewSubmitted(convData.reviewSubmitted);
              }
              // Update selectedChat with correct status from API
              setSelectedChat(prev => prev ? {
                ...prev,
                projectStatus: 'COMPLETED',
                projectId: convData.projectId || prev.projectId,
                reviewSubmitted: convData.reviewSubmitted
              } : null);
              console.log('Project completed state set:', {
                isChatEnded: true,
                isProjectCompleted: true,
                completedProject: convData.projectId
              });
              return;
            } else {
              // Project is not completed
              setIsChatEnded(false);
              setIsProjectCompleted(false);
              setCompletedProject(null);
              setHasReviewSubmitted(false);
              // Update selectedChat with current status
              setSelectedChat(prev => prev ? {
                ...prev,
                projectStatus: apiProjectStatus || prev.projectStatus,
                projectId: convData.projectId || prev.projectId
              } : null);
            }
          }
        } catch (error) {
          console.error('Error checking project status:', error);
          // Fallback to selectedChat status if API fails
          if (selectedChat.projectStatus === 'COMPLETED') {
            setIsChatEnded(true);
            setIsProjectCompleted(true);
            if (selectedChat.projectId) {
              setCompletedProject({ projectId: selectedChat.projectId });
            }
            if (selectedChat.reviewSubmitted !== undefined) {
              setHasReviewSubmitted(selectedChat.reviewSubmitted);
            }
          } else {
            setIsChatEnded(false);
            setIsProjectCompleted(false);
            setCompletedProject(null);
            setHasReviewSubmitted(false);
          }
        }
      } else {
        // No chat ID, use selectedChat status directly
        if (selectedChat.projectStatus === 'COMPLETED') {
          setIsChatEnded(true);
          setIsProjectCompleted(true);
          if (selectedChat.projectId) {
            setCompletedProject({ projectId: selectedChat.projectId });
          }
          if (selectedChat.reviewSubmitted !== undefined) {
            setHasReviewSubmitted(selectedChat.reviewSubmitted);
          }
        } else {
          setIsChatEnded(false);
          setIsProjectCompleted(false);
          setCompletedProject(null);
          setHasReviewSubmitted(false);
        }
      }
    };

    checkProjectStatus();
    
    // Set up periodic check every 5 seconds to ensure status is up-to-date (only if not already completed)
    const intervalId = setInterval(() => {
      if (selectedChat?.id) {
        checkProjectStatus();
      }
    }, 5000);
    
    return () => clearInterval(intervalId);
  }, [selectedChat?.id, selectedChat?.projectId]);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  useEffect(() => {
    fetchChats();
  }, []);

  // Click outside handler for add menu
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (addMenuRef.current && !addMenuRef.current.contains(event.target as Node)) {
        setShowAddMenu(false);
      }
    };

    if (showAddMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showAddMenu]);

  useEffect(() => {
    // Filter chats based on search term
    const filtered = chats.filter(chat =>
      chat.expertName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      chat.lastMessage?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredChats(filtered);
  }, [chats, searchTerm]);

  useEffect(() => {
    const handleConversation = async () => {
      // Accept either ?expert= (convert to conversation) or ?conversation=
      const expertId = searchParams?.get('expert');
      const conversationId = searchParams?.get('conversation');
      if (conversationId) {
        console.log('Chat page - conversationId:', conversationId);
        console.log('Chat page - session user ID:', session?.user?.id);
        console.log('Chat page - chats list:', chats.map(c => c.id));
        
        // If conversation is specified, select/open it
        const chat = chats.find(c => c.id === conversationId);
        if (chat) {
          console.log('Chat page - found existing chat:', chat);
          setSelectedChat(chat);
          setView('chat');
          fetchMessages(chat.expertId);
          
          // If project is already completed, fetch conversation details for review status
          if (chat.projectStatus === 'COMPLETED' && chat.id) {
            fetch(`/api/conversations/${chat.id}`)
              .then(res => res.json())
              .then(convData => {
                if (convData.reviewSubmitted !== undefined) {
                  setHasReviewSubmitted(convData.reviewSubmitted);
                }
              })
              .catch(err => console.error('Error fetching conversation details:', err));
          }
        } else {
          console.log('Chat page - conversation not in chats list, using fallback');
          // Not in list yet; fetch header/messages on demand
          const [idA, idB] = conversationId.split('-');
          console.log('Chat page - split conversation ID:', { idA, idB });
          const expertCandidate = [idA, idB].find(id => id !== session?.user?.id);
          console.log('Chat page - expert candidate:', expertCandidate);
          if (expertCandidate) {
            // Fetch expert details to get proper name and info
            try {
              const expertResponse = await fetch(`/api/providers/public/${expertCandidate}`);
              if (expertResponse.ok) {
                const expertData = await expertResponse.json();
                setSelectedChat({
                  id: conversationId,
                  expertId: expertCandidate,
                  expertName: expertData.name || 'Expert',
                  expertEmail: expertData.email || '',
                  expertImage: expertData.profileImageUrl,
                  lastMessage: undefined,
                  lastMessageTime: undefined as any,
                  unreadCount: 0,
                  isOnline: false,
                  status: 'away',
                });
              } else {
                // Fallback to basic info
                setSelectedChat({
                  id: conversationId,
                  expertId: expertCandidate,
                  expertName: 'Expert',
                  expertEmail: '',
                  expertImage: undefined,
                  lastMessage: undefined,
                  lastMessageTime: undefined as any,
                  unreadCount: 0,
                  isOnline: false,
                  status: 'away',
                });
              }
            } catch (error) {
              console.error('Error fetching expert details:', error);
              // Fallback to basic info
              setSelectedChat({
                id: conversationId,
                expertId: expertCandidate,
                expertName: 'Expert',
                expertEmail: '',
                expertImage: undefined,
                lastMessage: undefined,
                lastMessageTime: undefined as any,
                unreadCount: 0,
                isOnline: false,
                status: 'away',
              });
            }
            setView('chat');
            fetchMessages(expertCandidate);
          }
        }
        return;
      }

      if (!expertId || !session?.user?.id) return;
      try {
        const res = await fetch('/api/conversations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ expertId }),
        });
        if (!res.ok) return;
        const convo = await res.json();
        // Update the URL to select inside dashboard
        router.push(`/consumer-dashboard/chats?conversation=${encodeURIComponent(convo.id)}`);
      } catch {}
    };

    handleConversation();
  }, [searchParams, session?.user?.id, chats]);

  const fetchChats = async () => {
    try {
      const response = await fetch("/api/consumer/chats");
      if (response.ok) {
        const data = await response.json();
        setChats(data.chats || []);
        setFilteredChats(data.chats || []);
      }
    } catch (error) {
      console.error("Error fetching chats:", error);
      toast.error("Failed to load chats");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchMessages = async (expertId: string) => {
    try {
      const response = await fetch(`/api/get-messages?expertId=${expertId}`);
      if (response.ok) {
        const data = await response.json();
        // Remove any temporary messages and ensure unique IDs
        const uniqueMessages = (data.messages || []).filter((msg: any, index: number, arr: any[]) => 
          arr.findIndex(m => m.id === msg.id) === index
        );
        setMessages(uniqueMessages);
        // Smooth scroll to bottom
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
        
        // Mark all messages from this expert as read when opening the chat
        if (data.unreadCount > 0) {
          try {
            await fetch('/api/consumer/mark-messages-read', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ expertId }),
            });
            // Refresh chats list to update unread counts
            fetchChats();
          } catch (error) {
            console.error('Error marking messages as read:', error);
          }
        }
      }
    } catch (error) {
      console.error("Error fetching messages:", error);
      toast.error("Failed to load messages");
    }
  };

  const handleChatSelect = async (chat: Chat) => {
    // Always open the chat view and load messages; locking logic will be handled
    // by the lock-status effect which also fetches contract data for the modal.
    setSelectedChat(chat);
    setView('chat');
    fetchMessages(chat.expertId);
    
    // If project is already completed, fetch conversation details for review status
    if (chat.projectStatus === 'COMPLETED' && chat.id) {
      try {
        const res = await fetch(`/api/conversations/${chat.id}`);
        if (res.ok) {
          const convData = await res.json();
          if (convData.reviewSubmitted !== undefined) {
            setHasReviewSubmitted(convData.reviewSubmitted);
          }
        }
      } catch (error) {
        console.error('Error fetching conversation details:', error);
      }
    }
  };

  const handleBackToList = () => {
    setView('list');
    setSelectedChat(null);
    setMessages([]);
  };

  const [contractData, setContractData] = useState<any | undefined>(undefined);

  // Check if chat should be locked due to unpaid security deposit or unsigned contract
  useEffect(() => {
    const checkLock = async () => {
      try {
        setIsChatLocked(false);
        setLockInfo(null);
        setContractData(undefined);
        if (!selectedChat?.expertId) return;
        const res = await fetch(`/api/chats/lock-status/${selectedChat.expertId}`);
        if (!res.ok) return;
        const data = await res.json();
        if (data?.locked && data?.project) {
          setIsChatLocked(true);
          setLockInfo({
            projectId: data.project.id,
            projectTitle: data.project.title,
            providerName: selectedChat.expertName || 'Expert',
            budgetNum: data.project.budgetNum || null,
            needsContractSigning: !!data.needsContractSigning,
          });
          
          // Fetch contract data if contract needs signing
          if (data.needsContractSigning) {
            try {
              const contractRes = await fetch(`/api/projects/${data.project.id}/contract`);
              if (contractRes.ok) {
                const contractResult = await contractRes.json();
                if (contractResult?.contractData) {
                setContractData(contractResult.contractData);
                } else {
                  setContractData(undefined);
                }
              }
            } catch (error) {
              console.error("Error fetching contract data:", error);
              setContractData(undefined);
            }
          }
          
          // Open modal immediately on selecting the chat
          setSecurityModalOpen(true);
        }
      } catch {}
    };
    checkLock();
  }, [selectedChat?.expertId]);

  const handleSendMessage = async () => {
    // Prevent sending messages if project is completed
    if (isProjectCompleted || isChatEnded) {
      toast.error('This project has been completed. The chat is now closed.');
      return;
    }
    if (isChatEnded) {
      toast.error("This project is completed. Please leave a review instead of sending new messages.");
      return;
    }
    if (isChatLocked) {
      // Re-check lock status and fetch contract data if needed
      try {
        if (selectedChat?.expertId) {
          const res = await fetch(`/api/chats/lock-status/${selectedChat.expertId}`);
          if (res.ok) {
            const data = await res.json();
            if (data?.locked && data?.project) {
              if (data.needsContractSigning && !contractData) {
                try {
                  const contractRes = await fetch(`/api/projects/${data.project.id}/contract`);
                  if (contractRes.ok) {
                    const contractResult = await contractRes.json();
                    if (contractResult?.contractData) {
                    setContractData(contractResult.contractData);
                    } else {
                      setContractData(undefined);
                    }
                  }
                } catch (error) {
                  console.error("Error fetching contract data:", error);
                  setContractData(undefined);
                }
              }
            }
          }
        }
      } catch (error) {
        console.error("Error checking lock status:", error);
      }
      setSecurityModalOpen(true);
      return;
    }
    if (!selectedChat || !chatMessage.trim() || isSending) return;

    const content = chatMessage.trim();
    
    // Check for phone numbers in the message
    if (containsPhoneNumber(content)) {
      toast.error('For your privacy and security, please do not share phone numbers in the chat. Use the platform\'s messaging system instead.');
      return;
    }
    
    setChatMessage("");

    // Optimistic append
    const tempId = `temp-${Date.now()}-${Math.random()}`;
    setMessages(prev => ([
      ...prev,
      {
        id: tempId,
        content,
        senderId: session?.user?.id || "",
        receiverId: selectedChat.expertId,
        createdAt: new Date().toISOString(),
        isRead: false,
        sender: { id: session?.user?.id || "", name: session?.user?.name || null, email: session?.user?.email || "" },
      } as any,
    ]));
    setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 0);

    try {
      setIsSending(true);
      const response = await fetch("/api/send-message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ receiverId: selectedChat.expertId, content }),
      });

      if (!response.ok) throw new Error("Failed to send message");
      
      // Get the real message from the response and replace the temp one
      const data = await response.json();
      const realMessage = data.message || data;
      
      // Replace temp message with real message
      setMessages(prev => {
        // Remove temp message and add real message, avoiding duplicates
        const filtered = prev.filter(msg => msg.id !== tempId && msg.id !== realMessage.id);
        return [...filtered, realMessage];
      });
      
      setChats(prev => prev.map(chat =>
        chat.expertId === selectedChat.expertId
          ? { ...chat, lastMessage: formatMessagePreview(content), lastMessageTime: new Date() }
          : chat
      ));
    } catch (e) {
      // Remove temp message on error
      setMessages(prev => prev.filter(msg => msg.id !== tempId));
      toast.error("Failed to send message");
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!selectedChat || !completedProject || !session?.user?.id) return;
    if (!reviewRating || !reviewComment.trim()) {
      toast.error("Please provide both a star rating and feedback.");
      return;
    }

    setIsSubmittingReview(true);
    try {
      const response = await fetch("/api/feedback/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expertId: selectedChat.expertId,
          clientId: session.user.id,
          rating: reviewRating,
          comment: reviewComment.trim(),
          projectId: completedProject.projectId,
        }),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || err.message || "Failed to submit review");
      }

      toast.success("Review submitted. Thank you for your feedback!");
      setReviewRating(0);
      setReviewComment("");
      // Update selectedChat to mark review as submitted
      setSelectedChat(prev => prev ? {
        ...prev,
        reviewSubmitted: true
      } : null);
      // Refresh chats to update review status
      fetchChats();
    } catch (error: any) {
      console.error("Error submitting review from chat:", error);
      toast.error(error?.message || "Failed to submit review");
    } finally {
      setIsSubmittingReview(false);
    }
  };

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

  // Real-time listener for project updates to update chat title and handle project completion
  useEffect(() => {
    if (!session?.user?.id) return;

    const pusher = getPusherClient();
    if (!pusher) return;

    const channelName = `private-user-${session.user.id}`;
    const channel = pusher.subscribe(channelName);

    const handleProjectCreated = (data: any) => {
      if (data.project && selectedChat) {
        // Update chat title if project matches current chat
        setSelectedChat(prev => prev ? {
          ...prev,
          projectTitle: data.project.title || prev.projectTitle || undefined
        } : null);
        // Also refresh chats list to update project title
        fetchChats();
      }
    };

    const handleProjectCompleted = async (data: { projectId: string; clientId: string; providerId: string; projectTitle?: string }) => {
      // Check if this project completion is for the current user (client)
      if (data.clientId === session.user.id) {
        console.log('Project completed event received on user channel:', data);
        
        // If we have a selected chat with this expert, update it
        if (selectedChat && (selectedChat.expertId === data.providerId || selectedChat.projectId === data.projectId)) {
          setIsChatEnded(true);
          setIsProjectCompleted(true);
          setCompletedProject({ projectId: data.projectId });
          
          // Update selectedChat to reflect completed status
          setSelectedChat(prev => prev ? {
            ...prev,
            projectStatus: 'COMPLETED',
            projectId: data.projectId
          } : null);
          
          // Fetch conversation details to get review status
          if (selectedChat.id) {
            try {
              const res = await fetch(`/api/conversations/${selectedChat.id}`);
              if (res.ok) {
                const convData = await res.json();
                if (convData.reviewSubmitted !== undefined) {
                  setHasReviewSubmitted(convData.reviewSubmitted);
                }
              }
            } catch (error) {
              console.error('Error fetching conversation details:', error);
            }
          }
          
          // Refresh chats to get updated status
          fetchChats();
          toast.success('🎉 Project completed! Please share your feedback.');
        } else {
          // Even if no chat is selected, refresh chats to show updated status
          fetchChats();
        }
      }
    };

    channel.bind('project-created', handleProjectCreated);
    channel.bind('project-completed', handleProjectCompleted);

    return () => {
      try {
        channel.unbind('project-created', handleProjectCreated);
        channel.unbind('project-completed', handleProjectCompleted);
        pusher.unsubscribe(channelName);
      } catch (error) {
        console.error('Error cleaning up Pusher subscription:', error);
      }
    };
  }, [session?.user?.id, selectedChat]);

  // Realtime subscription for selected chat
  useEffect(() => {
    if (!selectedChat || !session?.user?.id) return;

    try {
      const pusher = getPusherClient();
      if (!pusher) return;
      pusherRef.current = pusher;

      const conversationId = [session.user.id, selectedChat.expertId].sort().join('-');
      const channelName = `private-chat-${conversationId}`;

      const channel = pusher.subscribe(channelName);
      channelRef.current = channel;

      const handleNewMessage = (newMessage: Message) => {
        setMessages(prev => {
          // Check if message already exists (by ID)
          if (prev.some(m => m.id === newMessage.id)) return prev;
          // Also remove any temp messages with the same content (in case Pusher arrives before API response)
          const filtered = prev.filter(msg => !(msg.id.startsWith('temp-') && msg.content === newMessage.content));
          return [...filtered, newMessage];
        });
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
      };

      const handleTimesheetStatusUpdate = (data: any) => {
        if (data.timesheetId) {
          setMessages(prev => prev.map(msg => {
            try {
              const parsed = JSON.parse(msg.content);
              const tId = parsed.timesheetId || parsed.id;
              if (msg.type === 'timesheet' && tId === data.timesheetId && parsed.status !== data.status) {
                const updated = { ...parsed, status: data.status };
                return { ...msg, content: JSON.stringify(updated) } as any;
              }
            } catch (e) {
              // Not a JSON message, skip
            }
            return msg;
          }));
        }
      };

      const handleProjectCompleted = async (data: { projectId: string; clientId: string; providerId: string; projectTitle?: string }) => {
        // When the related project is completed, end the chat and show the review UI
        // Check if this matches the current chat by expertId or projectId
        const matchesChat = selectedChat && (
          selectedChat.expertId === data.providerId || 
          selectedChat.projectId === data.projectId ||
          (data.clientId === session.user.id && selectedChat.expertId === data.providerId)
        );
        
        if (matchesChat) {
          console.log('Project completed event received on chat channel:', data);
          setIsChatEnded(true);
          setIsProjectCompleted(true);
          setCompletedProject({ projectId: data.projectId });
          
          // Update selectedChat to reflect completed status
          setSelectedChat(prev => prev ? {
            ...prev,
            projectStatus: 'COMPLETED',
            projectId: data.projectId || prev.projectId
          } : null);
          
          // Fetch conversation details to get review status
          if (selectedChat?.id) {
            try {
              const res = await fetch(`/api/conversations/${selectedChat.id}`);
              if (res.ok) {
                const convData = await res.json();
                if (convData.reviewSubmitted !== undefined) {
                  setHasReviewSubmitted(convData.reviewSubmitted);
                }
              }
            } catch (error) {
              console.error('Error fetching conversation details:', error);
            }
          }
          
          // Refresh chats to get updated status
          fetchChats();
          toast.success('🎉 Project completed! Please share your feedback.');
        }
      };

      channel.bind('new-message', handleNewMessage);
      channel.bind('timesheet-status-updated', handleTimesheetStatusUpdate);
      channel.bind('project-completed', handleProjectCompleted);
      channel.bind('pusher:subscription_succeeded', () => {
        console.log('Subscribed to chat channel:', channelName);
      });
      channel.bind('pusher:subscription_error', (status: any) => {
        console.error('Chat channel subscription error:', status);
      });

      return () => {
        try {
          channel.unbind('new-message', handleNewMessage);
          channel.unbind('timesheet-status-updated', handleTimesheetStatusUpdate);
          channel.unbind('project-completed', handleProjectCompleted);
          channel.unbind('pusher:subscription_succeeded');
          channel.unbind('pusher:subscription_error');
          pusher.unsubscribe(channelName);
        } catch {}
      };
    } catch (e) {
      console.error('Error initializing chat realtime subscription:', e);
    }
  }, [selectedChat, session?.user?.id]);

  const handleProjectProposalSubmit = async (proposalData: any) => {
    try {
      const response = await fetch('/api/project-proposals', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          providerId: selectedChat?.expertId,
          ...proposalData,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        toast.success('Project proposal sent successfully!');
        
        // Add the proposal message to the chat
        setMessages(prev => [...prev, data.message]);
        
        // Refresh messages
        if (selectedChat) {
          await fetchMessages(selectedChat.expertId);
        }
      } else {
        const error = await response.json();
        
        // Handle the case where there's already a pending proposal or active project
        if (response.status === 409) {
          const errorMessage = error.message || error.error || 'You already have an ongoing project with this expert. Please complete or cancel the existing project before creating a new one.';
          toast.error(errorMessage, { duration: 6000 });
        } else {
          toast.error(error.error || 'Failed to send project proposal');
        }
      }
    } catch (error) {
      console.error('Error sending project proposal:', error);
      toast.error('Failed to send project proposal');
    }
  };

  const handleFileUpload = async (file: File) => {
    if (!selectedChat || !session?.user?.id) return;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('receiverId', selectedChat.expertId);

    try {
      const response = await fetch('/api/chat-files', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        const data = await response.json();
        
        // Add the file message to the chat
        setMessages(prev => [...prev, data.message]);
        
        // Refresh messages
        await fetchMessages(selectedChat.expertId);
      } else {
        const error = await response.json();
        throw new Error(error.error || 'Failed to upload file');
      }
    } catch (error) {
      console.error('Error uploading file:', error);
      throw error;
    }
  };

  const handleGoogleMeetSend = async (meetLink: string) => {
    if (!selectedChat || !session?.user?.id) return;

    try {
      const response = await fetch("/api/send-message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          receiverId: selectedChat.expertId, 
          content: meetLink,
          type: 'google_meet'
        }),
      });

      if (!response.ok) throw new Error("Failed to send Google Meet link");

      const data = await response.json();
      
      // Add the message to the chat
      setMessages(prev => [...prev, data.message]);
      
      // Refresh messages
      await fetchMessages(selectedChat.expertId);
    } catch (error) {
      console.error("Error sending Google Meet link:", error);
      toast.error("Failed to send Google Meet link");
      throw error;
    }
  };

  const handleProposalStatusUpdate = async (proposalId: string, status: 'ACCEPTED') => {
    try {
      const response = await fetch(`/api/project-proposals/${proposalId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status }),
      });

      if (response.ok) {
        const data = await response.json();
        
        // Add the status update message to the chat
        setMessages(prev => [...prev, data.message]);
        
        // Refresh messages
        if (selectedChat) {
          await fetchMessages(selectedChat.expertId);
        }
      } else {
        const errorData = await response.json();
        console.error('API Error:', errorData);
        throw new Error(errorData.error || 'Failed to update proposal status');
      }
    } catch (error) {
      console.error('Error updating proposal status:', error);
      throw error;
    }
  };

  const handleCounterProposal = async (originalProposalId: string, counterData: any) => {
    try {
      const response = await fetch('/api/project-proposals/counter', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          originalProposalId,
          ...counterData,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        
        // Add the counter proposal message to the chat
        setMessages(prev => [...prev, data.message]);
        
        // Refresh messages
        if (selectedChat) {
          await fetchMessages(selectedChat.expertId);
        }
      } else {
        const error = await response.json();
        throw new Error(error.error || 'Failed to send counter proposal');
      }
    } catch (error) {
      console.error('Error sending counter proposal:', error);
      throw error;
    }
  };

  const formatLastMessageTime = (date: Date | undefined) => {
    if (!date) return "";
    
    const now = new Date();
    const diffInHours = (now.getTime() - new Date(date).getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 1) return "Just now";
    if (diffInHours < 24) return `${Math.floor(diffInHours)}h ago`;
    if (diffInHours < 168) return `${Math.floor(diffInHours / 24)}d ago`;
    return new Date(date).toLocaleDateString();
  };


  if (status === "loading" || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-black">
        <Loader2 className="h-8 w-8 animate-spin text-white" />
      </div>
    );
  }

  // Mobile-optimized layout
  return (
    <div className="h-[calc(100vh-120px)] overflow-hidden bg-black text-white">
      <AnimatePresence mode="wait">
        {view === 'list' ? (
          // Expert List View
          <motion.div
            key="list"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="h-full flex flex-col"
          >
            {/* Header */}
            <div className="flex-none p-4 pb-2">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-3 rounded-full bg-emerald-500/10 border border-emerald-400/50">
                  <MessageSquare className="h-6 w-6 text-emerald-300" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-white">
                    Expert Chats
                  </h1>
                  <p className="text-sm text-zinc-400">
                    Communicate with your matched experts
                  </p>
                </div>
              </div>
              
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-zinc-500" />
                <Input
                  placeholder="Search experts..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 h-12 text-base bg-black border border-white/10 text-white placeholder:text-zinc-500"
                />
              </div>
            </div>

            {/* Expert List */}
            <div className="flex-1 overflow-y-auto px-4 pb-4">
              {filteredChats.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-emerald-500/10 border border-emerald-400/60 flex items-center justify-center">
                    <MessageSquare className="h-8 w-8 text-emerald-300" />
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-2">No conversations yet</h3>
                  <p className="text-zinc-400 mb-4 text-sm">
                    Start by connecting with experts from your matches
                  </p>
                  <Button
                    onClick={() => router.push("/consumer-dashboard/matched")}
                    className="bg-white text-black hover:bg-zinc-100"
                  >
                    View Matches
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredChats.map((chat, index) => (
                    <motion.div
                      key={chat.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <div
                        className="p-4 bg-zinc-950/80 rounded-xl border border-white/10 shadow-sm cursor-pointer transition-all duration-200 hover:shadow-lg hover:border-white/40 active:scale-95"
                        onClick={() => handleChatSelect(chat)}
                      >
                        <div className="flex items-center gap-4">
                          <div className="relative">
                            <Avatar className="h-14 w-14 border border-white/20">
                              <AvatarImage src={chat.expertImage} />
                              <AvatarFallback className="bg-zinc-800 text-white font-semibold text-lg">
                                {chat.expertName.charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                            <div
                              className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-black ${
                                chat.isOnline ? 'bg-emerald-400' : 'bg-zinc-600'
                              }`}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <h4 className="font-semibold text-white text-lg truncate">
                                {chat.expertName}
                              </h4>
                              <span className="text-xs text-zinc-500">
                                {formatLastMessageTime(chat.lastMessageTime)}
                              </span>
                            </div>
                            <p className="text-sm text-zinc-400 truncate mb-2">
                              {chat.lastMessage ? formatMessagePreview(chat.lastMessage) : "No messages yet"}
                            </p>
                            {chat.unreadCount > 0 && (
                              <Badge className="bg-red-500 text-white text-xs">
                                {chat.unreadCount} new
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        ) : (
          // Full-Screen Chat View
          <motion.div
            key="chat"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.3 }}
            className="h-full flex flex-col bg-black"
          >
            {/* Chat Header */}
            <div className="flex-none bg-black border-b border-white/10 px-4 py-3">
              <div className="flex items-center gap-3">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleBackToList}
                  className="h-10 w-10 rounded-full hover:bg-white/10"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>
                <div className="flex items-center gap-3 flex-1">
                  <Avatar className="h-12 w-12 border border-white/20">
                    <AvatarImage src={selectedChat?.expertImage} />
                    <AvatarFallback className="bg-zinc-800 text-white font-semibold">
                      {selectedChat?.expertName?.charAt(0) || 'E'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-white text-lg truncate">
                      {selectedChat?.expertName}
                    </h3>
                    <p className="text-sm text-zinc-400 truncate">
                      {selectedChat?.expertEmail}
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 rounded-full hover:bg-white/10"
                >
                  <MoreHorizontal className="h-5 w-5" />
                </Button>
              </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-black">
              {messages.length === 0 ? (
                <div className="text-center py-10">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-emerald-500/10 border border-emerald-400/60 flex items-center justify-center">
                    <MessageSquare className="h-8 w-8 text-emerald-300" />
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-2">Start a conversation</h3>
                  <p className="text-zinc-400 text-sm">
                    Send your first message to {selectedChat?.expertName}
                  </p>
                </div>
              ) : (
                // Filter out initial extension_request messages when there's an approved one
                (() => {
                  const approvedIds = new Set(
                    messages
                      .filter(m => m.type === 'extension_request_approved')
                      .flatMap(m => {
                        try {
                          const parsed = JSON.parse(m.content);
                          return parsed.extensionRequestId ? [parsed.extensionRequestId as string] : [];
                        } catch {
                          return [];
                        }
                      })
                  );

                  const displayMessages = messages.filter(m => {
                    if (m.type !== 'extension_request') return true;
                    try {
                      const parsed = JSON.parse(m.content);
                      return !parsed.extensionRequestId || !approvedIds.has(parsed.extensionRequestId);
                    } catch {
                      return true;
                    }
                  });

                  return displayMessages.map((m) => {
                  const own = m.senderId === session?.user?.id;

                  // Handle timesheet messages
                  if (m.type === 'timesheet') {
                    try {
                      const timesheetData = JSON.parse(m.content);
                      
                      // Handle both old and new timesheet data formats
                      let entry = timesheetData;
                      
                      // If it's the old format with nested structure, extract the data
                      if (timesheetData.type === 'timesheet' && timesheetData.timesheetId) {
                        entry = {
                          id: timesheetData.timesheetId,
                          expertName: 'Provider', // This would come from actual data
                          expertImage: null,
                          projectName: timesheetData.projectName,
                          projectDescription: timesheetData.projectDescription,
                          date: timesheetData.timeBlocks?.[0]?.date || new Date().toISOString().split('T')[0],
                          hours: timesheetData.totalHours,
                          description: timesheetData.projectDescription,
                          status: timesheetData.status,
                          rate: timesheetData.hourlyRate,
                          totalAmount: timesheetData.totalAmount,
                          submittedAt: new Date().toISOString(),
                          timeBlocks: timesheetData.timeBlocks,
                          timeline: timesheetData.timeline,
                          currency: "USD"
                        };
                      }
                      
                      return (
                        <div key={m.id} className={`flex ${own ? 'justify-end' : 'justify-start'}`}>
                          <EnhancedTimesheetCard
                            entry={entry}
                            variant="chat"
                            isOwnMessage={own}
                            showActions={!own && session?.user?.role === 'CONSUMER'}
                            onApprove={async (timesheetId: string) => {
                              try {
                                const intentRes = await fetch(`/api/timesheets/${timesheetId}/approve-intent`, { method: 'POST' });
                                if (!intentRes.ok) return;
                                const intent = await intentRes.json();
                                await loadRazorpayScript('https://checkout.razorpay.com/v1/checkout.js');
                                const Razorpay = (window as any).Razorpay;
                                if (!Razorpay) return;
                                const rzp = new Razorpay({
                                  key: intent.keyId,
                                  amount: Math.round((intent.amount || 0) * 100),
                                  currency: intent.currency || 'INR',
                                  order_id: intent.orderId,
                                  name: BRAND.name,
                                  description: 'Timesheet Payment',
                                  handler: async (resp: any) => {
                                    const vr = await fetch('/api/payments/verify', {
                                      method: 'POST',
                                      headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify({
                                        razorpay_order_id: resp.razorpay_order_id,
                                        razorpay_payment_id: resp.razorpay_payment_id,
                                        razorpay_signature: resp.razorpay_signature,
                                      }),
                                    });
                                    if (vr.ok) {
                                      // Optimistically update message status to approved for this timesheet
                                      setMessages(prev => prev.map(msg => {
                                        try {
                                          const parsed = JSON.parse(msg.content);
                                          const tId = parsed.timesheetId || parsed.id;
                                          if (msg.type === 'timesheet' && tId === timesheetId) {
                                            const next = { ...parsed, status: 'approved' };
                                            return { ...msg, content: JSON.stringify(next) } as any;
                                          }
                                        } catch {}
                                        return msg;
                                      }));
                                    }
                                  },
                                  notes: { timesheetId },
                                  theme: { color: '#2563eb' },
                                });
                                rzp.open();
                              } catch {}
                            }}
                            onReject={async (timesheetId: string) => {
                              try { await fetch(`/api/timesheets/${timesheetId}/reject`, { method: 'POST' }); } catch {}
                            }}
                          />
                        </div>
                      );
                    } catch (error) {
                      console.error('Error parsing timesheet message:', error);
                    }
                  }

                  // Handle project proposal messages
                  if (m.type === 'project_proposal') {
                    try {
                      const proposalData = JSON.parse(m.content);
                      return (
                        <div key={m.id} className={`flex ${own ? 'justify-end' : 'justify-start'}`}>
                          <ProjectProposalMessage
                            proposal={{
                              id: proposalData.proposalId,
                              title: proposalData.title,
                              description: proposalData.description,
                              timeline: proposalData.timeline,
                              budget: proposalData.budget,
                              status: 'PENDING',
                              createdAt: m.createdAt,
                              client: { id: m.sender.id, name: m.sender.name || '', email: m.sender.email },
                              provider: { id: selectedChat?.expertId || '', name: selectedChat?.expertName || '', email: selectedChat?.expertEmail || '' },
                              // pass-through extras for counter proposals
                              ...(proposalData.original ? { projectDescription: proposalData.original.projectDescription, deliverables: proposalData.original.deliverables, domains: proposalData.original.domains, roles: proposalData.original.roles } : {}),
                              // pass-through counter proposal data
                              original: proposalData.original,
                              counter: proposalData.counter,
                              availability: proposalData.availability,
                              // pass-through acceptance intent data
                              isAcceptanceIntent: proposalData.isAcceptanceIntent,
                              deliverables: proposalData.deliverables,
                            } as any}
                            isOwnMessage={own}
                            currentUserId={session?.user?.id || ''}
                            currentUserRole={session?.user?.role || ''}
                            onStatusUpdate={handleProposalStatusUpdate}
                            onCounterProposal={handleCounterProposal}
                          />
                        </div>
                      );
                    } catch (error) {
                      console.error('Error parsing project proposal message:', error);
                    }
                  }

                  // Handle file messages
                  if (m.type === 'file') {
                    try {
                      const fileData = JSON.parse(m.content);
                      return (
                        <div key={m.id} className={`flex ${own ? 'justify-end' : 'justify-start'}`}>
                          <FileMessage
                            file={{
                              id: fileData.fileId,
                              fileName: fileData.fileName,
                              fileUrl: fileData.fileUrl,
                              fileSize: fileData.fileSize,
                              fileType: fileData.fileType,
                              createdAt: m.createdAt,
                            }}
                            isOwnMessage={own}
                          />
                        </div>
                      );
                    } catch (error) {
                      console.error('Error parsing file message:', error);
                    }
                  }

                  // Handle job details messages
                  if (m.type === 'job') {
                    try {
                      const payload = JSON.parse(m.content);
                      if (payload?.type === 'job-details') {
                        return (
                          <div key={m.id} className={`flex ${own ? 'justify-end' : 'justify-start'}`}>
                            <JobDetailsMessage job={payload.job} isOwnMessage={own} />
                          </div>
                        );
                      }
                    } catch (error) {
                      console.error('Error parsing job details message:', error);
                    }
                  }

                  // Handle Google Meet messages
                  if (m.type === 'google_meet') {
                    return (
                      <div key={m.id} className={`flex ${own ? 'justify-end' : 'justify-start'}`}>
                        <GoogleMeetMessage
                          meetLink={m.content}
                          isOwnMessage={own}
                          createdAt={m.createdAt}
                        />
                      </div>
                    );
                  }

                  // Handle extension request messages
                  if (m.type === 'extension_request' || m.type === 'extension_request_approved' || m.type === 'extension_request_rejected') {
                    return (
                      <ExtensionRequestMessage
                        key={m.id}
                        message={{
                          id: m.id,
                          content: m.content,
                          senderId: m.senderId,
                          receiverId: m.receiverId,
                          createdAt: m.createdAt,
                          type: m.type || 'text',
                        }}
                        currentUserId={session?.user?.id || ''}
                        isClient={true}
                      />
                    );
                  }

                  // Handle proposal response messages
                  if (m.type === 'proposal_response') {
                    return (
                      <ProposalAcceptedMessage
                        key={m.id}
                        content={m.content}
                        isOwnMessage={own}
                        createdAt={m.createdAt}
                      />
                    );
                  }

                  // Handle clarification request messages
                  if (m.content.includes('**Clarification Request for Project Proposal**')) {
                    return (
                      <div key={m.id} className={`flex ${own ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm ${
                          own 
                            ? 'bg-gradient-to-r from-sky-500 to-indigo-500 text-white' 
                            : 'bg-sky-500/10 text-sky-100 border border-sky-500/40'
                        }`}>
                          <div className="flex items-center gap-2 mb-2">
                            <div className="w-2 h-2 bg-sky-400 rounded-full"></div>
                            <span className="text-sm font-medium">
                              {own ? 'Clarification Request Sent' : 'Clarification Request'}
                            </span>
                          </div>
                          <p className="text-sm leading-relaxed">
                            {m.content.replace('**Clarification Request for Project Proposal**\n\n', '')}
                          </p>
                          <div className={`mt-2 text-xs ${
                            own ? 'text-sky-100' : 'text-sky-400'
                          }`}>
                            {new Date(m.createdAt as any).toLocaleTimeString([], { 
                              hour: '2-digit', 
                              minute: '2-digit' 
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  }

                  // Regular message - check if content is JSON and skip if it's a special message type
                  // This prevents showing raw JSON for special messages that failed to parse
                  let isSpecialMessage = false;
                  if (m.type && m.type !== 'text' && m.type !== 'system' && m.type !== 'proposal_response') {
                    try {
                      JSON.parse(m.content);
                      isSpecialMessage = true; // It's valid JSON, so it's a special message that should have been handled above
                    } catch {
                      // Not JSON, treat as regular message
                    }
                  }
                  
                  // Skip displaying if it's a special message type that should have been handled
                  if (isSpecialMessage) {
                    return null;
                  }
                  
                  return (
                    <div key={m.id} className={`flex ${own ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm ${
                        own 
                          ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white' 
                          : 'bg-zinc-900 text-white border border-white/10'
                      }`}>
                        <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">
                          {m.content}
                        </p>
                        <div className={`mt-2 text-xs ${
                          own ? 'text-emerald-100' : 'text-zinc-500'
                        }`}>
                          {new Date(m.createdAt as any).toLocaleTimeString([], { 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })
                })()
              )}
              <div ref={messagesEndRef} />

              {(isProjectCompleted || selectedChat?.projectStatus === 'COMPLETED') && !hasReviewSubmitted && (completedProject || selectedChat?.projectId) && selectedChat && (
                <div className="mt-4 mb-4">
                    <ProjectReviewForm
                      expertId={selectedChat.expertId}
                      projectId={completedProject?.projectId || selectedChat.projectId || ''}
                    onReviewSubmitted={() => {
                      setHasReviewSubmitted(true);
                      setSelectedChat(prev => prev ? {
                        ...prev,
                        reviewSubmitted: true
                      } : null);
                      fetchChats();
                    }}
                  />
                </div>
              )}
            </div>

            {/* Project Completed Banner */}
            {(isProjectCompleted || isChatEnded || selectedChat?.projectStatus === 'COMPLETED') && (
              <div className="flex-none bg-emerald-500/10 border-t border-emerald-400/40 p-4">
                <div className="flex items-center gap-2 text-emerald-200 mb-2">
                  <CheckCircle className="h-5 w-5 text-emerald-300" />
                  <span className="font-semibold">Project Completed</span>
                </div>
                <p className="text-sm text-emerald-200">
                  {hasReviewSubmitted 
                    ? "Thank you for your review! This project has been completed."
                    : "This project has been completed. Please share your feedback below."}
                </p>
              </div>
            )}

            {/* Message Input */}
            {!isProjectCompleted && !isChatEnded && selectedChat?.projectStatus !== 'COMPLETED' && (
            <div className="flex-none bg-black border-t border-white/10 p-4">
              <div className="flex gap-3 items-end">
                {/* Add Menu Button - Only show for consumers */}
                {session?.user?.role === 'CONSUMER' && (
                  <div className="relative" ref={addMenuRef}>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowAddMenu(!showAddMenu)}
                      className="h-10 w-10 p-0 rounded-full bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-200 border border-emerald-400/50 shadow-sm relative"
                      title="Add options"
                    >
                      {showAddMenu ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                      {/* Small indicator dot */}
                      <div className="absolute -top-1 -right-1 w-2 h-2 bg-emerald-400 rounded-full"></div>
                    </Button>

                    {/* Add Menu Dropdown */}
                    <AnimatePresence>
                      {showAddMenu && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.95, y: 10 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.95, y: 10 }}
                          className="absolute bottom-full left-0 mb-2 w-56 bg-zinc-950 rounded-lg shadow-xl border border-white/10 p-2 z-10"
                        >
                          <div className="space-y-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={async () => {
                                try {
                                  // Check if there's already an active project with this expert
                                  if (selectedChat?.expertId) {
                                    const activeProjectsRes = await fetch('/api/consumer/active-projects');
                                    if (activeProjectsRes.ok) {
                                      const data = await activeProjectsRes.json();
                                      const activeProject = data.projects?.find((p: any) => p.providerId === selectedChat.expertId);
                                      if (activeProject) {
                                        toast.error(
                                          `You already have an ongoing project "${activeProject.title}" with this expert. Please complete or cancel the existing project before creating a new one.`,
                                          { duration: 6000 }
                                        );
                                        setShowAddMenu(false);
                                        return;
                                      }
                                    }
                                  }
                                  setShowProjectProposalModal(true);
                                  setShowAddMenu(false);
                                } catch (error) {
                                  console.error('Error checking active projects:', error);
                                  // If check fails, still allow opening the modal - the API will catch it
                                  setShowProjectProposalModal(true);
                                  setShowAddMenu(false);
                                }
                              }}
                              className="w-full justify-start text-left h-auto p-3 bg-zinc-950 hover:bg-zinc-900 border border-white/10 rounded-lg text-white"
                            >
                              <div className="flex items-center gap-3">
                                <div className="p-2 bg-emerald-500/10 rounded-lg">
                                  <FileText className="h-4 w-4 text-emerald-300" />
                                </div>
                                <div>
                                  <div className="font-medium text-sm">Propose Project</div>
                                </div>
                              </div>
                            </Button>
                            
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setShowFileUploadModal(true);
                                setShowAddMenu(false);
                              }}
                              className="w-full justify-start text-left h-auto p-3 bg-zinc-950 hover:bg-zinc-900 border border-white/10 rounded-lg text-white"
                            >
                              <div className="flex items-center gap-3">
                                <div className="p-2 bg-sky-500/10 rounded-lg">
                                  <Upload className="h-4 w-4 text-sky-300" />
                                </div>
                                <div>
                                  <div className="font-medium text-sm">Send File</div>
                                </div>
                              </div>
                            </Button>
                            
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setShowGoogleMeetModal(true);
                                setShowAddMenu(false);
                              }}
                              className="w-full justify-start text-left h-auto p-3 bg-zinc-950 hover:bg-zinc-900 border border-white/10 rounded-lg text-white"
                            >
                              <div className="flex items-center gap-3">
                                <div className="p-2 bg-red-500/10 rounded-lg">
                                  <Video className="h-4 w-4 text-red-300" />
                                </div>
                                <div>
                                  <div className="font-medium text-sm">Send Google Meet</div>
                                </div>
                              </div>
                            </Button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}

                <div className="flex gap-3 flex-1">
                  <Input
                    placeholder="Type a message..."
                    value={chatMessage}
                    onChange={(e) => setChatMessage(e.target.value)}
                    onKeyDown={(e) => { 
                      if (e.key === 'Enter' && !e.shiftKey) { 
                        e.preventDefault(); 
                        handleSendMessage(); 
                      } 
                    }}
                    className="flex-1 h-12 text-base rounded-full border-white/10 bg-black text-white placeholder:text-zinc-500 focus:border-emerald-500 focus:ring-emerald-500"
                  />
                  <Button 
                    onClick={handleSendMessage} 
                    disabled={!chatMessage.trim() || isSending}
                    className="h-12 w-12 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 disabled:opacity-50"
                  >
                    {isSending ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <Send className="h-5 w-5" />
                    )}
                  </Button>
                </div>
              </div>
            </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Project Proposal Modal */}
      <ProjectProposalModalNew
        isOpen={showProjectProposalModal}
        onClose={() => setShowProjectProposalModal(false)}
        providerId={selectedChat?.expertId || ''}
        providerName={selectedChat?.expertName || ''}
        onSubmit={handleProjectProposalSubmit}
      />

      {/* File Upload Modal */}
      <FileUploadModal
        isOpen={showFileUploadModal}
        onClose={() => setShowFileUploadModal(false)}
        receiverId={selectedChat?.expertId || ''}
        receiverName={selectedChat?.expertName || ''}
        onUpload={handleFileUpload}
      />

      {/* Google Meet Modal */}
      <GoogleMeetModal
        isOpen={showGoogleMeetModal}
        onClose={() => setShowGoogleMeetModal(false)}
        receiverId={selectedChat?.expertId || ''}
        receiverName={selectedChat?.expertName || ''}
        onSend={handleGoogleMeetSend}
      />
      {/* Security Deposit Modal with Contract */}
      {lockInfo && (
        <SecurityPaymentModal
          isOpen={securityModalOpen}
          onClose={() => setSecurityModalOpen(false)}
          projectId={lockInfo.projectId}
          projectTitle={lockInfo.projectTitle}
          expertName={lockInfo.providerName}
          budget={lockInfo.budgetNum}
          // When opened from chat lock, use the lock-status API's needsContractSigning flag
          // so the modal always treats the contract tab as required and shows the loader/content.
          requiresContractFlag={lockInfo.needsContractSigning}
          contractData={contractData}
          onPaid={() => {
            setIsChatLocked(false);
            setSecurityModalOpen(false);
            setLockInfo(null);
            setContractData(undefined);
          }}
        />
      )}
    </div>
  );
} 