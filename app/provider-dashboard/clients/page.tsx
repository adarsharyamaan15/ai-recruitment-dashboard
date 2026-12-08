"use client";

import { BRAND } from "@/lib/brand";
import { useEffect, useState, useRef } from "react";
import { useSession } from "next-auth/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Send, 
  ArrowLeft, 
  Search, 
  Users, 
  MessageCircle, 
  Clock, 
  FileText, 
  Calendar, 
  Briefcase, 
  MoreHorizontal,
  Download,
  Eye,
  Phone,
  Mail,
  MapPin,
  MessageSquare,
  Video,
  Upload,
  File,
  Send as SendIcon,
  Clipboard,
  Loader2,
  Info,
  Plus,
  X,
  Keyboard,
  CheckCircle
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogHeader, DialogFooter } from '@/components/ui/dialog';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import TimesheetApprovalModal from "@/components/TimesheetApprovalModal";
import { getPusherClient } from "@/lib/pusher-client";
// Lazily load Razorpay checkout script if not already present
async function loadRazorpayScript(src: string) {
  if (typeof document === 'undefined') return;
  if (document.querySelector(`script[src="${src}"]`)) return;
  await new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => resolve();
    s.onerror = () => reject();
    document.body.appendChild(s);
  });
}
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { containsPhoneNumber } from "@/lib/phone-number-validator";
import { cn } from "@/lib/utils";
import TimesheetForm from "@/components/ui/timesheet-form";
import EnhancedTimesheetCard from "@/components/ui/enhanced-timesheet-card";
import ProjectProposalMessage from "@/components/ProjectProposalMessage";
import FileMessage from "@/components/FileMessage";
import GoogleMeetModal from "@/components/ui/google-meet-modal";
import GoogleMeetMessage from "@/components/GoogleMeetMessage";
import FileUploadModal from "@/components/FileUploadModal";
import ProposalAcceptedMessage from "@/components/chat/ProposalAcceptedMessage";
import ExtensionRequestModal from "@/components/ExtensionRequestModal";
import ExtensionRequestMessage from "@/components/ExtensionRequestMessage";

interface Client {
  id: string;
  name: string;
  image: string | null;
  email: string;
  phone?: string;
  location?: string;
  lastMessage?: string;
  lastMessageTime?: string;
  unreadCount?: number;
  projectTitle?: string;
  projectBudget?: number;
  projectStatus?: string;
  projectId?: string | null;
  sharedFiles?: Array<{
    id: string;
    name: string;
    size: string;
    uploadedAt: string;
    type: string;
  }>;
  upcomingMeetings?: Array<{
    id: string;
    title: string;
    date: string;
    time: string;
  }>;
}

interface Message {
  id: string;
  content: string;
  senderId: string;
  receiverId: string;
  createdAt: string;
  status?: 'sending' | 'sent' | 'delivered' | 'read';
  type?: string;
  sender: {
    id: string;
    name: string | null;
    email: string;
  };
  receiver: {
    id: string;
    name: string | null;
    email: string;
  };
}

export default function ClientsPage() {
  const { data: session } = useSession();
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [showProjectDetails, setShowProjectDetails] = useState(false);
  const [showFiles, setShowFiles] = useState(false);
  const [showSchedule, setShowSchedule] = useState(false);
  const [showChatInterface, setShowChatInterface] = useState(false);
  const [chatMessage, setChatMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'error' | 'disconnected'>('connecting');
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [view, setView] = useState<'list' | 'chat'>('list');
  
  // Quick Actions state
  const [meetingLink, setMeetingLink] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [projectProposal, setProjectProposal] = useState("");
  const [timesheetData, setTimesheetData] = useState({
    hours: "",
    description: "",
    date: new Date().toISOString().split('T')[0]
  });
  const [showProjectForm, setShowProjectForm] = useState(false);
  const [showTimesheetForm, setShowTimesheetForm] = useState(false);
  const [showTimesheetApprovalModal, setShowTimesheetApprovalModal] = useState(false);
  const [timesheetApprovalData, setTimesheetApprovalData] = useState<{
    projectId: string;
    projectTitle: string;
    deliverableTitle: string;
    deliverableId: string;
    clientName: string;
  } | null>(null);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [showHotkeyInfo, setShowHotkeyInfo] = useState(false);
  const [showGoogleMeetModal, setShowGoogleMeetModal] = useState(false);
  const [showFileUploadModal, setShowFileUploadModal] = useState(false);
  const [showExtensionRequestModal, setShowExtensionRequestModal] = useState(false);
  const [isChatEnded, setIsChatEnded] = useState(false);
  const [showProjectCompletedDialog, setShowProjectCompletedDialog] = useState(false);
  
  const channelRef = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const addMenuRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when messages change
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Also scroll to bottom when client changes
  useEffect(() => {
    if (selectedClient) {
      scrollToBottom();
    }
  }, [selectedClient]);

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
    const fetchClients = async () => {
      try {
        const response = await fetch("/api/provider/clients");
        if (response.ok) {
          const data = await response.json();
          setClients(data);
        }
      } catch (error) {
        console.error("Error fetching clients:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchClients();
  }, []);

  // NOTE: Provider-level pending modals (project commencement, timesheet approval)
  // are now handled centrally in the provider dashboard layout. We intentionally
  // do not duplicate that logic here to avoid double popups.

  const fetchMessages = async (clientId: string) => {
    try {
      const response = await fetch(
        `/api/provider/messages?clientId=${clientId}`
      );
      if (response.ok) {
        const data = await response.json();
        // Ensure unique messages to prevent duplicate key errors
        const uniqueMessages = data.filter((msg: any, index: number, arr: any[]) => 
          arr.findIndex(m => m.id === msg.id) === index
        );
        setMessages(uniqueMessages || []);
        // Scroll to bottom after messages load
        setTimeout(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
    } catch (error) {
      console.error("Error fetching messages:", error);
    }
  };

  useEffect(() => {
    if (selectedClient && view === 'chat') {
      // Reset any previous completion state when switching chats
      setIsChatEnded(false);
      fetchMessages(selectedClient.id);
    }
  }, [selectedClient, view]);

  // Pusher real-time messaging setup
  useEffect(() => {
    if (!selectedClient || view !== 'chat' || !session?.user?.id) return;

    const connectToPusher = async () => {
      try {
        setConnectionStatus('connecting');
        setConnectionError(null);
        
        const pusher = getPusherClient();
        
        if (!pusher) {
          console.warn('Pusher client not available - chat will work without real-time updates');
          setConnectionStatus('disconnected');
          return;
        }

        // Generate conversation ID
        const conversationId = [session.user.id, selectedClient.id].sort().join('-');
        const channelName = `private-chat-${conversationId}`;
        
        const channel = pusher.subscribe(channelName);
        channelRef.current = channel;

        channel.bind('new-message', (newMessage: Message) => {
          // Check if message already exists and remove temp messages with same content
          setMessages(prev => {
            // Check if message already exists to prevent duplicates
            const exists = prev.some(msg => msg.id === newMessage.id);
            if (exists) {
              console.log('Duplicate message detected, skipping:', newMessage.id);
              return prev;
            }
            
            // Also check for temporary messages with similar content and remove them
            const filteredMessages = prev.filter(msg => 
              !(msg.id && msg.id.startsWith('temp-') && msg.content === newMessage.content)
            );
            
            console.log('Adding new message:', newMessage.id);
            return [...filteredMessages, newMessage];
          });
          scrollToBottom();
        });

        // Listen for timesheet status updates (e.g., when approved)
        const handleTimesheetStatusUpdate = (data: any) => {
          console.log('Timesheet status update event received:', data);
          if (data.timesheetId) {
            setMessages(prev => {
              let foundMatch = false;
              const updated = prev.map(msg => {
                if (msg.type !== 'timesheet') return msg;
                try {
                  const parsed = JSON.parse(msg.content);
                  const tId = parsed.timesheetId || parsed.id;
                  console.log('Checking message:', { messageId: msg.id, timesheetId: tId, eventTimesheetId: data.timesheetId, currentStatus: parsed.status, newStatus: data.status });
                  if (tId === data.timesheetId) {
                    if (parsed.status !== data.status) {
                      foundMatch = true;
                      const updatedContent = { ...parsed, status: data.status };
                      console.log('✅ Updating timesheet status in chat:', data.timesheetId, 'from', parsed.status, 'to', data.status);
                      // Create a new message object to ensure React detects the change
                      return { ...msg, content: JSON.stringify(updatedContent) } as any;
                    } else {
                      console.log('Status already matches, skipping update');
                    }
                  }
                } catch (e) {
                  console.error('Error parsing message content:', e, msg.content);
                }
                return msg;
              });
              if (!foundMatch) {
                console.warn('⚠️ No matching timesheet message found for ID:', data.timesheetId);
              }
              console.log('Messages after update:', updated.length);
              return updated;
            });
          } else {
            console.log('No timesheetId in status update event');
          }
        };
        
        channel.bind('timesheet-status-updated', handleTimesheetStatusUpdate);

        // Listen for project completion so we can close the chat on expert side
        const handleProjectCompleted = (data: { projectId: string; clientId: string; providerId: string }) => {
          if (!selectedClient || !session?.user?.id) return;
          if (data.providerId !== session.user.id || data.clientId !== selectedClient.id) return;

          setIsChatEnded(true);
          setShowProjectCompletedDialog(true);

          // Optimistically update local client/project status so list reflects completion
          setSelectedClient(prev =>
            prev ? { ...prev, projectStatus: 'COMPLETED' } : prev
          );
          setClients(prev =>
            prev.map(c =>
              c.id === selectedClient.id ? { ...c, projectStatus: 'COMPLETED' } : c
            )
          );
        };

        channel.bind('project-completed', handleProjectCompleted);
        
        // Add subscription success handler for debugging
        channel.bind('pusher:subscription_succeeded', () => {
          console.log('Chat channel subscription succeeded:', channelName);
        });

        // Listen for timesheet approved with next deliverable (show modal immediately in chat)
        const userChannelName = `private-user-${session.user.id}`;
        const userChannel = pusher.subscribe(userChannelName);
        
        const handleTimesheetApproved = (data: any) => {
          console.log('Timesheet approved event received in chat:', data);
          if (data.deliverableId && data.projectId) {
            // Check if we've already shown this modal
            const shownKey = `timesheet-approval-${data.deliverableId}`;
            const hasShown = typeof window !== 'undefined' ? localStorage.getItem(shownKey) : null;
            
            console.log('Checking if modal already shown:', shownKey, hasShown);
            
            if (!hasShown) {
              console.log('Showing timesheet approval modal');
              setTimesheetApprovalData({
                projectId: data.projectId,
                projectTitle: data.projectTitle || 'Project',
                deliverableTitle: data.deliverableTitle || 'Next Deliverable',
                deliverableId: data.deliverableId,
                clientName: data.clientName || 'Client',
              });
              setShowTimesheetApprovalModal(true);
              // Mark as shown
              if (typeof window !== 'undefined') {
                localStorage.setItem(shownKey, 'true');
              }
            } else {
              console.log('Modal already shown, skipping');
            }
          } else {
            console.log('Missing data for timesheet approval modal:', { deliverableId: data.deliverableId, projectId: data.projectId });
          }
        };

        // Note: Project commencement modal is handled by the layout, not here
        // This prevents duplicate modals from opening

        userChannel.bind('timesheet-approved-next-deliverable', handleTimesheetApproved);
        
        // Add subscription success handler
        userChannel.bind('pusher:subscription_succeeded', () => {
          console.log('User channel subscription succeeded:', userChannelName);
        });
        
        userChannel.bind('pusher:subscription_error', (error: any) => {
          console.error('User channel subscription error:', error);
        });
        
        // Store user channel reference for cleanup
        (channelRef as any).userChannel = userChannel;

        setConnectionStatus('connected');
      } catch (error) {
        console.error('Error connecting to Pusher:', error);
        setConnectionStatus('error');
        setConnectionError('Failed to connect to real-time chat');
      }
    };

    connectToPusher();

    return () => {
      if (channelRef.current) {
        try {
          channelRef.current.unbind('new-message');
          channelRef.current.unbind('timesheet-status-updated');
          channelRef.current.unbind('project-completed');
          channelRef.current.unbind('pusher:subscription_succeeded');
          channelRef.current.unsubscribe();
        } catch (error) {
          console.error('Error cleaning up Pusher channel:', error);
        }
        channelRef.current = null;
      }
      // Cleanup user channel
      try {
        const userChannel = (channelRef.current as any)?.userChannel;
        if (userChannel) {
          userChannel.unbind('timesheet-approved-next-deliverable');
          userChannel.unbind('project-created');
          const pusher = getPusherClient();
          if (pusher && session?.user?.id) {
            pusher.unsubscribe(`private-user-${session.user.id}`);
          }
        }
      } catch (error) {
        console.error('Error cleaning up user channel:', error);
      }
    };
  }, [selectedClient, view, session?.user?.id]);

  const handleStartChat = (client: Client) => {
    setSelectedClient(client);
    setIsChatEnded(false);
    setView('chat');
  };

  const handleBackToList = () => {
    setView('list');
    setSelectedClient(null);
    setMessages([]);
    setShowChatInterface(false);
    setIsChatEnded(false);
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedClient || !chatMessage.trim() || isSending) return;

    const content = chatMessage.trim();
    
    // Check for phone numbers in the message
    if (containsPhoneNumber(content)) {
      toast.error('For your privacy and security, please do not share phone numbers in the chat. Use the platform\'s messaging system instead.');
      return;
    }
    
    setChatMessage("");

    // Optimistic update
    const tempMessage: Message = {
      id: `temp-${Date.now()}-${Math.random()}`,
      content,
      senderId: session?.user?.id || "",
      receiverId: selectedClient.id,
      createdAt: new Date().toISOString(),
      status: 'sending',
      sender: {
        id: session?.user?.id || "",
        name: session?.user?.name || null,
        email: session?.user?.email || ""
      },
      receiver: {
        id: selectedClient.id,
        name: selectedClient.name,
        email: selectedClient.email
      }
    };

    setMessages(prev => [...prev, tempMessage]);
    scrollToBottom();

    try {
      setIsSending(true);
      const response = await fetch("/api/send-message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          receiverId: selectedClient.id, 
          content 
        }),
      });

      if (!response.ok) throw new Error("Failed to send message");

      // Update the temporary message with the real one
      const data = await response.json();
      const realMessage = data.message || data;
      
      setMessages(prev => {
        // Remove the temporary message and add the real one, avoiding duplicates
        const filteredMessages = prev.filter(msg => 
          msg.id !== tempMessage.id && msg.id !== realMessage.id
        );
        return [...filteredMessages, { ...realMessage, status: 'sent' }];
      });

      // Update client's last message
      setClients(prev => prev.map(client =>
        client.id === selectedClient.id
          ? { ...client, lastMessage: content, lastMessageTime: new Date().toISOString() }
          : client
      ));

    } catch (error) {
      console.error("Error sending message:", error);
      toast.error("Failed to send message");
      
      // Remove the temporary message on error
      setMessages(prev => prev.filter(msg => msg.id !== tempMessage.id));
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    // Timesheet hotkey: Ctrl/Cmd + T
    if ((e.ctrlKey || e.metaKey) && e.key === 't') {
      e.preventDefault();
      setShowTimesheetForm(true);
      setShowAddMenu(false);
      return;
    }

    // Hotkey info: Ctrl/Cmd + K
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault();
      setShowHotkeyInfo(!showHotkeyInfo);
      return;
    }

    // Escape key to close menus
    if (e.key === 'Escape') {
      setShowAddMenu(false);
      setShowTimesheetForm(false);
      setShowHotkeyInfo(false);
      return;
    }
  };

  const handleTimesheetSubmit = async (timesheetData: any) => {
    if (!selectedClient) return;

    // Create optimistic timesheet entry
    const timesheetEntry = {
      id: `temp-${Date.now()}`,
      expertName: session?.user?.name || 'Provider',
      expertImage: session?.user?.image,
      projectName: timesheetData.projectName,
      projectDescription: timesheetData.projectDescription,
      date: timesheetData.timeBlocks[0]?.date || new Date().toISOString().split('T')[0],
      hours: timesheetData.timeBlocks.reduce((sum: number, block: any) => sum + (block.hours || 0), 0),
      description: timesheetData.projectDescription,
      status: 'pending',
      rate: timesheetData.hourlyRate,
      totalAmount: timesheetData.timeBlocks.reduce((sum: number, block: any) => sum + (block.hours || 0), 0) * timesheetData.hourlyRate,
      submittedAt: new Date().toISOString(),
      timeBlocks: timesheetData.timeBlocks,
      timeline: timesheetData.timeline,
      currency: "USD"
    };

    // Create optimistic message
    const tempMessage: Message = {
      id: `temp-timesheet-${Date.now()}`,
      content: JSON.stringify(timesheetEntry),
      type: 'timesheet',
      senderId: session?.user?.id || "",
      receiverId: selectedClient.id,
      createdAt: new Date().toISOString(),
      status: 'sending',
      sender: {
        id: session?.user?.id || "",
        name: session?.user?.name || null,
        email: session?.user?.email || ""
      },
      receiver: {
        id: selectedClient.id,
        name: selectedClient.name,
        email: selectedClient.email
      }
    };

    // Add optimistic message to chat
    setMessages(prev => [...prev, tempMessage]);
    scrollToBottom();

    try {
      const response = await fetch('/api/timesheet/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          clientId: selectedClient?.id,
          ...timesheetData
        }),
      });

      if (response.ok) {
        const data = await response.json();
        toast.success('Timesheet sent successfully!');
        setShowTimesheetForm(false);
        
        // Update the temporary message with the real one, avoid duplicates if Pusher already delivered it
        setMessages(prev => {
          const filtered = prev.filter(msg => msg.id !== tempMessage.id);
          if (filtered.some(msg => msg.id === data.message.id)) return filtered;
          return [...filtered, { ...data.message, status: 'sent' }];
        });
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to send timesheet');
        
        // Remove the temporary message on error
        setMessages(prev => prev.filter(msg => msg.id !== tempMessage.id));
      }
    } catch (error) {
      console.error('Error sending timesheet:', error);
      toast.error('Failed to send timesheet');
      
      // Remove the temporary message on error
      setMessages(prev => prev.filter(msg => msg.id !== tempMessage.id));
    }
  };

  const handleViewProject = (client: Client) => {
    setSelectedClient(client);
    setShowProjectDetails(true);
  };

  const handleViewFiles = (client: Client) => {
    setSelectedClient(client);
    setShowFiles(true);
  };

  const handleViewSchedule = (client: Client) => {
    setSelectedClient(client);
    setShowSchedule(true);
  };

  const handleCallClient = (client: Client) => {
    if (client.phone) {
      window.open(`tel:${client.phone}`, '_blank');
    }
  };

  const handleEmailClient = (client: Client) => {
    window.open(`mailto:${client.email}`, '_blank');
  };

  const handleFileUpload = async (file: File) => {
    if (!selectedClient || !session?.user?.id) {
      throw new Error('No client selected or user not authenticated');
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('receiverId', selectedClient.id);

    try {
      const response = await fetch('/api/chat-files', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Upload failed' }));
        throw new Error(errorData.error || 'Upload failed');
      }

      const data = await response.json();
      
      // Verify file was uploaded successfully
      if (!data.file) {
        throw new Error('File upload failed - no file record returned');
      }

      // If there's a warning (e.g., message creation failed but file is saved), show it
      if (data.warning) {
        console.warn('File upload warning:', data.warning);
        toast.error(data.warning); // Use error toast for warnings to make them visible
      }

      // Only add message if it exists (should always exist, but handle edge cases)
      if (data.message) {
        // Ensure message has receiver field for proper display
        const messageWithReceiver = {
          ...data.message,
          receiver: {
            id: selectedClient.id,
            name: selectedClient.name,
            email: selectedClient.email,
          },
        };

        // Optimistically append message if not already added by Pusher
        setMessages(prev => {
          const exists = prev.some(m => m.id === messageWithReceiver?.id);
          if (exists) return prev;
          return [...prev, messageWithReceiver];
        });
      } else {
        // If message doesn't exist, refresh messages to get it from the database
        await fetchMessages(selectedClient.id);
      }

      toast.success('File uploaded successfully');
    } catch (error) {
      console.error('Upload error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to upload file';
      toast.error(errorMessage);
      throw error; // Re-throw so FileUploadModal can handle it
    }
  };

  const handleProposalStatusUpdate = async (proposalId: string, status: 'ACCEPTED') => {
    try {
      const response = await fetch(`/api/project-proposals/${proposalId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });

      if (!response.ok) {
        // Clone response to allow multiple reads
        const clonedResponse = response.clone();
        let errorData: any = {};
        
        try {
          // Try to parse as JSON first
          errorData = await response.json();
        } catch (e) {
          // If JSON parsing fails, try to get text from cloned response
          try {
            const text = await clonedResponse.text();
            if (text) {
              try {
                errorData = JSON.parse(text);
              } catch (parseError) {
                // If it's not valid JSON, create a simple error object
                errorData = { message: text || 'Unknown error' };
              }
            }
          } catch (e2) {
            console.error('Failed to parse error response:', e2);
            errorData = { message: 'Failed to parse error response' };
          }
        }
        
        console.error('API Error:', errorData, 'Status:', response.status);
        
        // Check if it's a billing validation error (check status code or error data)
        // Also check the error message content in case requiresBillingSetup is missing
        const isBillingError = response.status === 400 && (
          errorData.requiresBillingSetup || 
          errorData.message?.toLowerCase().includes('billing') ||
          errorData.message?.toLowerCase().includes('bank') ||
          errorData.error?.toLowerCase().includes('billing')
        );
        
        if (isBillingError) {
          // Don't show toast or confirm dialog here - let the component handle it
          // Throw an error with the billing setup flag so the calling function knows to stop
          const billingError: any = new Error(
            errorData.message || 
            'Please complete your billing address and bank information in Settings before accepting projects. This is required to process payments.'
          );
          billingError.requiresBillingSetup = true;
          throw billingError;
        }
        throw new Error(`Failed to update proposal status: ${errorData.error || errorData.message || 'Unknown error'}`);
      }

      const data = await response.json();
      
      if (status === 'ACCEPTED' && data.project) {
        toast.success(`Proposal accepted! New project created: ${data.project.title}`);
      } else {
        toast.success(`Proposal ${status.toLowerCase()} successfully`);
      }
    } catch (error) {
      console.error('Error updating proposal status:', error);
      // Only show generic error if it's not a billing validation error
      if (!(error as any)?.requiresBillingSetup) {
        toast.error('Failed to update proposal status');
      }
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
        toast.success('Counter proposal sent successfully');
        
        // Create client notification for counter proposal
        if (selectedClient) {
          await fetch("/api/client-notifications", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              clientId: selectedClient.id,
              title: "Counter Proposal Received",
              message: `You have received a counter proposal for your project.`,
              type: "COUNTER_PROPOSAL",
              data: {
                originalProposalId,
                counterProposalId: data.proposal?.id,
                counterTitle: counterData.title,
                providerId: session?.user?.id,
                providerName: session?.user?.name,
              },
            }),
          });
        }
        
        // Refresh messages
        if (selectedClient) {
          await fetchMessages(selectedClient.id);
        }
      } else {
        const error = await response.json();
        throw new Error(error.error || 'Failed to send counter proposal');
      }
    } catch (error) {
      console.error('Error sending counter proposal:', error);
      toast.error('Failed to send counter proposal');
      throw error;
    }
  };

  const handleRequestClarification = async (proposalId: string, clarificationMessage: string) => {
    if (!selectedClient) return;

    try {
      // Send the clarification request as a regular message
      const response = await fetch("/api/send-message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          receiverId: selectedClient.id, 
          content: `**Clarification Request for Project Proposal**\n\n${clarificationMessage}`,
          type: 'text'
        }),
      });

      if (!response.ok) throw new Error("Failed to send clarification request");

      // Create client notification for clarification request
      await fetch("/api/client-notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: selectedClient.id,
          title: "Clarification Request",
          message: `You have received a clarification request for your project proposal.`,
          type: "CLARIFICATION_REQUEST",
          data: {
            proposalId,
            clarificationMessage,
            providerId: session?.user?.id,
            providerName: session?.user?.name,
          },
        }),
      });

      toast.success("Clarification request sent successfully");
    } catch (error) {
      console.error("Error sending clarification request:", error);
      toast.error("Failed to send clarification request");
      throw error;
    }
  };

  const handleGoogleMeetSend = async (meetLink: string) => {
    if (!selectedClient) return;

    try {
      const response = await fetch("/api/send-message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          receiverId: selectedClient.id, 
          content: meetLink,
          type: 'google_meet'
        }),
      });

      if (!response.ok) throw new Error("Failed to send Google Meet link");

      toast.success("Google Meet link sent successfully");
    } catch (error) {
      console.error("Error sending Google Meet link:", error);
      toast.error("Failed to send Google Meet link");
      throw error;
    }
  };



  const handleSendProjectProposal = async () => {
    if (!selectedClient || !projectProposal.trim()) return;

    try {
      const response = await fetch("/api/send-message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          receiverId: selectedClient.id, 
          content: `**Project Proposal**\n\n${projectProposal}`,
          type: 'project-proposal'
        }),
      });

      if (!response.ok) throw new Error("Failed to send proposal");

      toast.success("Project proposal sent successfully");
      setProjectProposal("");
      setShowProjectForm(false);
      
      // Don't manually refresh messages - let Pusher handle it
    } catch (error) {
      console.error("Error sending proposal:", error);
      toast.error("Failed to send project proposal");
    }
  };

  const handleSendTimesheet = async () => {
    if (!selectedClient || !timesheetData.hours || !timesheetData.description) return;

    // Create proper timesheet data structure
    const timesheetEntry = {
      id: `temp-${Date.now()}`,
      expertName: session?.user?.name || 'Provider',
      expertImage: session?.user?.image,
      projectName: selectedClient.projectTitle || 'Project',
      projectDescription: `Timesheet for ${selectedClient.projectTitle || 'project'}`,
      date: timesheetData.date,
      hours: parseFloat(timesheetData.hours),
      description: timesheetData.description,
      status: 'pending',
      rate: 0, // This would come from actual data
      totalAmount: parseFloat(timesheetData.hours) * 0, // This would be calculated
      submittedAt: new Date().toISOString(),
      timeBlocks: [
        {
          id: `block-${Date.now()}`,
          date: timesheetData.date,
          startTime: "09:00",
          endTime: "17:00",
          description: timesheetData.description,
          hours: parseFloat(timesheetData.hours)
        }
      ],
      timeline: {
        startDate: timesheetData.date,
        endDate: timesheetData.date
      },
      currency: "USD"
    };

    // Create optimistic message
    const tempMessage: Message = {
      id: `temp-timesheet-${Date.now()}`,
      content: JSON.stringify(timesheetEntry),
      type: 'timesheet',
      senderId: session?.user?.id || "",
      receiverId: selectedClient.id,
      createdAt: new Date().toISOString(),
      status: 'sending',
      sender: {
        id: session?.user?.id || "",
        name: session?.user?.name || null,
        email: session?.user?.email || ""
      },
      receiver: {
        id: selectedClient.id,
        name: selectedClient.name,
        email: selectedClient.email
      }
    };

    // Add optimistic message to chat
    setMessages(prev => [...prev, tempMessage]);
    scrollToBottom();

    try {
      const response = await fetch("/api/send-message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          receiverId: selectedClient.id, 
          content: JSON.stringify(timesheetEntry),
          type: 'timesheet'
        }),
      });

      if (!response.ok) throw new Error("Failed to send timesheet");

      // Update the temporary message with the real one
      const sentMessage = await response.json();
      setMessages(prev => {
        // Remove the temporary message and add the real one
        const filteredMessages = prev.filter(msg => msg.id !== tempMessage.id);
        return [...filteredMessages, { ...sentMessage, status: 'sent' }];
      });

      toast.success("Timesheet sent successfully");
      setTimesheetData({
        hours: "",
        description: "",
        date: new Date().toISOString().split('T')[0]
      });
      setShowTimesheetForm(false);
      
    } catch (error) {
      console.error("Error sending timesheet:", error);
      toast.error("Failed to send timesheet");
      
      // Remove the temporary message on error
      setMessages(prev => prev.filter(msg => msg.id !== tempMessage.id));
    }
  };

  const formatTime = (dateString: string | Date) => {
    if (!dateString) return 'Just now';
    
    // Handle different date formats
    let date: Date;
    
    // If it's already a Date object
    if (dateString instanceof Date) {
      date = dateString;
    } else if (typeof dateString === 'string') {
      // Try to parse the date string
      date = new Date(dateString);
    } else {
      return 'Just now';
    }
    
    // Check if the date is valid
    if (isNaN(date.getTime())) {
      console.warn('Invalid date string:', dateString);
      return 'Just now';
    }
    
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

  const filteredClients = clients.filter(client =>
    client.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    client.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    client.projectTitle?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="h-[calc(100vh-120px)] overflow-hidden bg-black">
        <div className="h-full flex flex-col">
          {/* Header Skeleton */}
          <div className="flex-none p-4 pb-2">
            <div className="flex items-center gap-3 mb-4">
              <Skeleton className="h-12 w-12 rounded-full bg-zinc-800" />
              <div className="space-y-2">
                <Skeleton className="h-6 w-48 bg-zinc-800" />
                <Skeleton className="h-4 w-64 bg-zinc-800" />
              </div>
            </div>
            {/* Search Skeleton */}
            <Skeleton className="h-12 w-full bg-zinc-800 rounded-lg" />
          </div>

          {/* Client List Skeleton */}
          <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="p-4 bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-xl">
                <div className="flex items-center gap-4">
                  <Skeleton className="h-14 w-14 rounded-full bg-zinc-800" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-32 bg-zinc-800" />
                    <Skeleton className="h-4 w-48 bg-zinc-800" />
                    <div className="flex gap-2 mt-2">
                      <Skeleton className="h-6 w-20 bg-zinc-800 rounded-full" />
                      <Skeleton className="h-6 w-16 bg-zinc-800 rounded-full" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Mobile-optimized layout
  return (
    <div className="h-[calc(100vh-120px)] overflow-hidden bg-black">
      <AnimatePresence mode="wait">
        {view === 'list' ? (
          // Client List View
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
                <div className="p-3 rounded-full bg-white/10 border border-white/10">
                  <MessageCircle className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-white font-[var(--font-space-grotesk)]">
                    Chats
                  </h1>
                  <p className="text-sm text-zinc-400">
                    Messages and project conversations with clients
                  </p>
                </div>
              </div>
              
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-zinc-400" />
                <Input
                  placeholder="Search chats or clients..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 h-12 text-base bg-zinc-900/50 border-white/10 text-white placeholder:text-zinc-500"
                />
              </div>
            </div>

            {/* Client List */}
            <div className="flex-1 overflow-y-auto px-4 pb-4">
              {filteredClients.length === 0 ? (
                <div className="space-y-6">
                  {/* Welcome Card */}
                  <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
                    <CardContent className="p-6">
                      <div className="flex items-start space-x-4">
                        <div className="p-2 bg-white/10 rounded-lg border border-white/10">
                          <Users className="h-6 w-6 text-white" />
                        </div>
                        <div className="flex-1">
                          <h2 className="text-xl font-semibold text-white mb-2 font-[var(--font-space-grotesk)]">
                            Welcome to Your Clients Engagements Page
                          </h2>
                          <p className="text-zinc-400">
                            This is where you'll manage all your client relationships and communications. 
                            Your clients will appear here once you get matched and start working together.
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* How It Works Section */}
                  <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
                    <CardHeader>
                      <CardTitle className="flex items-center space-x-2 text-white font-[var(--font-space-grotesk)]">
                        <Info className="h-5 w-5 text-white" />
                        <span>How the Client Management System Works</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="grid md:grid-cols-2 gap-6">
                        {/* Step 1 */}
                        <div className="flex space-x-4">
                          <div className="flex-shrink-0 w-8 h-8 bg-white/10 rounded-full flex items-center justify-center border border-white/10">
                            <span className="text-sm font-semibold text-white">1</span>
                          </div>
                          <div>
                            <h3 className="font-semibold text-white mb-1">
                              Get Matched with Clients
                            </h3>
                            <p className="text-sm text-zinc-400">
                              Complete your profile and get matched with clients through our AI matchmaking system.
                            </p>
                          </div>
                        </div>

                        {/* Step 2 */}
                        <div className="flex space-x-4">
                          <div className="flex-shrink-0 w-8 h-8 bg-white/10 rounded-full flex items-center justify-center border border-white/10">
                            <span className="text-sm font-semibold text-white">2</span>
                          </div>
                          <div>
                            <h3 className="font-semibold text-white mb-1">
                              Start Communication
                            </h3>
                            <p className="text-sm text-zinc-400">
                              Once matched, you can chat with clients, share files, and schedule meetings.
                            </p>
                          </div>
                        </div>

                        {/* Step 3 */}
                        <div className="flex space-x-4">
                          <div className="flex-shrink-0 w-8 h-8 bg-white/10 rounded-full flex items-center justify-center border border-white/10">
                            <span className="text-sm font-semibold text-white">3</span>
                          </div>
                          <div>
                            <h3 className="font-semibold text-white mb-1">
                              Manage Projects
                            </h3>
                            <p className="text-sm text-zinc-400">
                              Track project progress, share updates, and collaborate on deliverables.
                            </p>
                          </div>
                        </div>

                        {/* Step 4 */}
                        <div className="flex space-x-4">
                          <div className="flex-shrink-0 w-8 h-8 bg-white/10 rounded-full flex items-center justify-center border border-white/10">
                            <span className="text-sm font-semibold text-white">4</span>
                          </div>
                          <div>
                            <h3 className="font-semibold text-white mb-1">
                              Build Relationships
                            </h3>
                            <p className="text-sm text-zinc-400">
                              Maintain long-term client relationships and get repeat business opportunities.
                            </p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Features Overview */}
                  <Card className="bg-zinc-900/50 backdrop-blur-md border border-white/10 rounded-3xl">
                    <CardHeader>
                      <CardTitle className="flex items-center space-x-2 text-white font-[var(--font-space-grotesk)]">
                        <MessageSquare className="h-5 w-5 text-white" />
                        <span>Client Management Features</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid md:grid-cols-3 gap-4">
                        <div className="flex items-center space-x-3 p-3 bg-zinc-800/50 rounded-lg border border-white/5">
                          <MessageCircle className="h-5 w-5 text-white" />
                          <div>
                            <h4 className="font-medium text-sm text-white">Real-time Chat</h4>
                            <p className="text-xs text-zinc-400">Instant messaging with clients</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-3 p-3 bg-zinc-800/50 rounded-lg border border-white/5">
                          <File className="h-5 w-5 text-white" />
                          <div>
                            <h4 className="font-medium text-sm text-white">File Sharing</h4>
                            <p className="text-xs text-zinc-400">Share documents and resources</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-3 p-3 bg-zinc-800/50 rounded-lg border border-white/5">
                          <Video className="h-5 w-5 text-white" />
                          <div>
                            <h4 className="font-medium text-sm text-white">Video Calls</h4>
                            <p className="text-xs text-zinc-400">Schedule and join meetings</p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredClients.map((client, index) => (
                    <motion.div
                      key={client.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <div 
                        onClick={() => handleStartChat(client)}
                        className={cn(
                          "p-4 backdrop-blur-md border rounded-xl cursor-pointer transition-all duration-200 active:scale-95",
                          client.unreadCount && client.unreadCount > 0
                            ? "bg-red-500/15 border-red-500/70 shadow-[0_0_22px_rgba(248,113,113,0.55)] hover:bg-red-500/20"
                            : "bg-zinc-900/50 hover:border-white/20 hover:bg-zinc-800/50 border-white/10"
                        )}
                      >
                        <div className="flex items-center gap-4">
                          <div className="relative">
                            <Avatar className={cn(
                              "h-14 w-14 border-2 rounded-full",
                              client.unreadCount && client.unreadCount > 0
                                ? "border-red-500/80 shadow-[0_0_12px_rgba(248,113,113,0.65)]"
                                : "border-white/20"
                            )}>
                              <AvatarImage src={client.image || ""} />
                              <AvatarFallback className="bg-white/10 text-white font-semibold text-lg border border-white/10">
                                {client.name.charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                            {client.unreadCount && client.unreadCount > 0 && (
                              <div
                                key="unread-badge"
                                className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-red-500 flex items-center justify-center shadow-[0_0_10px_rgba(248,113,113,0.9)] ring-2 ring-black"
                              >
                                <span className="text-[10px] leading-none text-white font-semibold">
                                  {client.unreadCount > 9 ? '9+' : client.unreadCount}
                                </span>
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <h4 className="font-semibold text-white text-lg truncate">
                                {client.name}
                              </h4>
                              {client.lastMessageTime && (
                                <span key="last-message-time" className="text-xs text-zinc-400">
                                  {formatTime(client.lastMessageTime)}
                                </span>
                              )}
                            </div>
                            {client.projectTitle && (
                              <p key="project-title" className="text-sm text-white font-medium truncate mb-1">
                                {client.projectTitle}
                              </p>
                            )}
                            <p className="text-sm text-zinc-400 truncate mb-2">
                              {client.lastMessage || "No messages yet"}
                            </p>
                            <div className="flex items-center gap-2">
                              {client.phone && (
                                <Button
                                  key="call-button"
                                  variant="outline"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleCallClient(client);
                                  }}
                                  className="h-8 px-3 text-xs"
                                >
                                  <Phone className="h-3 w-3 mr-1" />
                                  Call
                                </Button>
                              )}
                            </div>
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
            <div className="flex-none bg-zinc-900/50 backdrop-blur-md border-b border-white/10 px-4 py-3">
              <div className="flex items-center gap-3">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleBackToList}
                  className="h-10 w-10 rounded-full hover:bg-white/10 text-white"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>
                <div className="flex items-center gap-3 flex-1">
                  <Avatar className="h-12 w-12 border-2 border-white/20">
                    <AvatarImage src={selectedClient?.image || ""} />
                    <AvatarFallback className="bg-white/10 text-white font-semibold border border-white/10">
                      {selectedClient?.name?.charAt(0) || 'C'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-white text-lg truncate">
                      {selectedClient?.name}
                    </h3>
                    <p className="text-sm text-zinc-400 truncate">
                      {selectedClient?.email}
                    </p>
                    {selectedClient?.projectTitle && (
                      <p key="chat-project-title" className="text-xs text-white font-medium truncate">
                        {selectedClient.projectTitle}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {selectedClient?.phone && (
                    <Button
                      key="chat-call-button"
                      variant="ghost"
                      size="icon"
                      onClick={() => handleCallClient(selectedClient)}
                      className="h-10 w-10 rounded-full hover:bg-white/10 text-white"
                    >
                      <Phone className="h-5 w-5" />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-10 w-10 rounded-full hover:bg-white/10 text-white"
                  >
                    <MoreHorizontal className="h-5 w-5" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-black">
              {messages.length === 0 ? (
                <div className="text-center py-10">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-white/10 flex items-center justify-center border border-white/10">
                    <MessageCircle className="h-8 w-8 text-white" />
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-2 font-[var(--font-space-grotesk)]">Start a conversation</h3>
                  <p className="text-zinc-400 text-sm">Send your first message to {selectedClient?.name}</p>
                </div>
              ) : (
                messages.filter(message => message && message.id !== undefined).map((message, messageIndex) => {
                  const own = message.senderId === session?.user?.id;
                  const messageKey = message.id || `temp-message-${messageIndex}`;

                  // Handle timesheet messages
                  if (message.type === 'timesheet') {
                    try {
                      const timesheetData = JSON.parse(message.content);
                      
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
                        <div key={`${messageKey}-${entry.status}`} className={`flex ${own ? 'justify-end' : 'justify-start'}`}>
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
                                    await fetch('/api/payments/verify', {
                                      method: 'POST',
                                      headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify({
                                        razorpay_order_id: resp.razorpay_order_id,
                                        razorpay_payment_id: resp.razorpay_payment_id,
                                        razorpay_signature: resp.razorpay_signature,
                                      }),
                                    });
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
                  if (message.type === 'project_proposal') {
                    try {
                      const proposalData = JSON.parse(message.content);
                      return (
                        <div key={messageKey} className={`flex ${own ? 'justify-end' : 'justify-start'}`}>
                          <ProjectProposalMessage
                            proposal={{
                              id: proposalData.proposalId,
                              title: proposalData.title,
                              description: proposalData.description,
                              timeline: proposalData.timeline,
                              budget: proposalData.budget,
                              status: 'PENDING',
                              createdAt: message.createdAt,
                              client: { id: message.sender.id, name: message.sender.name || '', email: message.sender.email },
                              provider: { id: session?.user?.id || '', name: session?.user?.name || '', email: session?.user?.email || '' },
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
                            onRequestClarification={handleRequestClarification}
                            onCounterProposal={handleCounterProposal}
                          />
                        </div>
                      );
                    } catch (error) {
                      console.error('Error parsing project proposal message:', error);
                    }
                  }

                  // Handle file messages
                  if (message.type === 'file') {
                    try {
                      const fileData = JSON.parse(message.content);
                      return (
                        <div key={messageKey} className={`flex ${own ? 'justify-end' : 'justify-start'}`}>
                          <FileMessage
                            file={{
                              id: fileData.fileId,
                              fileName: fileData.fileName,
                              fileUrl: fileData.fileUrl,
                              fileSize: fileData.fileSize,
                              fileType: fileData.fileType,
                              createdAt: message.createdAt,
                            }}
                            isOwnMessage={own}
                          />
                        </div>
                      );
                    } catch (error) {
                      console.error('Error parsing file message:', error);
                    }
                  }

                  // Handle Google Meet messages
                  if (message.type === 'google_meet') {
                    return (
                      <div key={messageKey} className={`flex ${own ? 'justify-end' : 'justify-start'}`}>
                        <GoogleMeetMessage
                          meetLink={message.content}
                          isOwnMessage={own}
                          createdAt={message.createdAt}
                        />
                      </div>
                    );
                  }

                  // Handle extension request messages
                  if (
                    message.type === 'extension_request' ||
                    message.type === 'extension_request_approved' ||
                    message.type === 'extension_request_rejected'
                  ) {
                    return (
                      <ExtensionRequestMessage
                        key={messageKey}
                        message={{
                          id: message.id,
                          content: message.content,
                          senderId: message.senderId,
                          receiverId: message.receiverId,
                          createdAt: message.createdAt,
                          type: message.type || 'text',
                        }}
                        currentUserId={session?.user?.id || ''}
                        isClient={false}
                      />
                    );
                  }

                  // Handle proposal response messages
                  if (message.type === 'proposal_response') {
                    return (
                      <ProposalAcceptedMessage
                        key={messageKey}
                        content={message.content}
                        isOwnMessage={own}
                        createdAt={message.createdAt}
                      />
                    );
                  }

                  // Regular message - check if content is JSON and skip if it's a special message type
                  // This prevents showing raw JSON for special messages that failed to parse
                  let isSpecialMessage = false;
                  if (message.type && message.type !== 'text' && message.type !== 'system' && message.type !== 'proposal_response' && message.type !== 'extension_request' && message.type !== 'extension_request_approved' && message.type !== 'extension_request_rejected') {
                    try {
                      JSON.parse(message.content);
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
                    <div key={messageKey} className={`flex ${own ? 'justify-end' : 'justify-start'}`}>
                      <div key={`${messageKey}-bubble`} className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm ${
                        own 
                          ? 'bg-blue-400/30 text-white border border-blue-300/40' 
                          : 'bg-zinc-800/50 text-white border border-white/10'
                      }`}>
                        <div key={`${messageKey}-content`} className="text-white">
                          {(message.content || '').split('\n').map((line, index) => {
                            // Handle bold text with **
                            const formattedLine = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
                            
                            if (formattedLine.includes('<strong>')) {
                              return (
                                <p key={`${messageKey}-line-${index}-bold`} className="mb-1" 
                                   dangerouslySetInnerHTML={{ __html: formattedLine }} />
                              );
                            }
                            
                            return (
                              <p key={`${messageKey}-line-${index}-normal`} className={line.trim() === '' ? 'mb-2' : 'mb-1'}>
                                {line}
                              </p>
                            );
                          })}
                        </div>
                        <div key={`${messageKey}-footer`} className={`flex items-center justify-between mt-2 ${
                          own ? 'text-blue-100' : 'text-zinc-400'
                        }`}>
                          <p key={`${messageKey}-timestamp`} className="text-xs">
                            {formatTime(message.createdAt)}
                          </p>
                          {own && (
                            <div key={`${messageKey}-status`} className="flex items-center gap-1">
                              {message.status === 'sending' && (
                                <Loader2 key={`${messageKey}-sending-status`} className="w-3 h-3 animate-spin" />
                              )}
                              {message.status === 'sent' && (
                                <span key={`${messageKey}-sent-status`} className="text-xs">✓</span>
                              )}
                              {message.status === 'delivered' && (
                                <span key={`${messageKey}-delivered-status`} className="text-xs">✓✓</span>
                              )}
                              {message.status === 'read' && (
                                <span key={`${messageKey}-read-status`} className="text-xs text-zinc-500">✓✓</span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Project Completed Banner */}
            {selectedClient?.projectStatus === 'COMPLETED' && (
              <div className="flex-none bg-zinc-900/50 backdrop-blur-md border-t border-white/10 p-4">
                <div className="flex items-center gap-2 text-white mb-2">
                  <CheckCircle className="h-5 w-5 text-white" />
                  <span className="font-semibold">Project Completed</span>
                </div>
                <p className="text-sm text-zinc-400">
                  This project has been completed. The chat is now closed.
                </p>
              </div>
            )}

            {/* Message Input */}
            {!isChatEnded && selectedClient?.projectStatus !== 'COMPLETED' && (
            <div className="flex-none bg-zinc-900/50 backdrop-blur-md border-t border-white/10 p-4">
              <form onSubmit={handleSendMessage} className="flex gap-3 items-end">
                {/* Add Menu Button */}
                <div className="relative" ref={addMenuRef}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowAddMenu(!showAddMenu)}
                    className="h-12 w-12 p-0 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/10 shadow-sm relative"
                    title="Add options (Ctrl+T for timesheet)"
                  >
                    {showAddMenu ? <X key="close-icon" className="h-4 w-4" /> : <Plus key="add-icon" className="h-4 w-4" />}
                    {/* Small indicator dot */}
                    <div key="indicator-dot" className="absolute -top-1 -right-1 w-2 h-2 bg-white rounded-full"></div>
                  </Button>

                  {/* Add Menu Dropdown */}
                  <AnimatePresence>
                    {showAddMenu && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 10 }}
                        className="absolute bottom-full left-0 mb-2 w-64 bg-zinc-900/95 backdrop-blur-xl rounded-lg shadow-lg border border-white/10 p-2 z-10"
                      >
                        <div className="space-y-1">
                          <Button
                            key="timesheet-button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setShowTimesheetForm(true);
                              setShowAddMenu(false);
                            }}
                            className="w-full justify-start text-left h-auto p-3 hover:bg-white/10 text-white"
                          >
                            <div className="flex items-center gap-3">
                              <div className="p-2 bg-white/10 rounded-lg border border-white/10">
                                <FileText className="h-4 w-4 text-white" />
                              </div>
                              <div>
                                <div className="font-medium text-sm">Send Timesheet</div>
                              </div>
                            </div>
                          </Button>
                          
                          <Button
                            key="file-upload-button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setShowFileUploadModal(true);
                              setShowAddMenu(false);
                            }}
                            className="w-full justify-start text-left h-auto p-3 hover:bg-white/10 text-white"
                          >
                            <div className="flex items-center gap-3">
                              <div className="p-2 bg-white/10 rounded-lg border border-white/10">
                                <Upload className="h-4 w-4 text-white" />
                              </div>
                              <div>
                                <div className="font-medium text-sm">Send File</div>
                              </div>
                            </div>
                          </Button>
                          
                          <Button
                            key="google-meet-button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setShowGoogleMeetModal(true);
                              setShowAddMenu(false);
                            }}
                            className="w-full justify-start text-left h-auto p-3 hover:bg-white/10 text-white"
                          >
                            <div className="flex items-center gap-3">
                              <div className="p-2 bg-white/10 rounded-lg border border-white/10">
                                <Video className="h-4 w-4 text-white" />
                              </div>
                              <div>
                                <div className="font-medium text-sm">Send Google Meet</div>
                              </div>
                            </div>
                          </Button>
                          
                          <Button
                            key="extension-request-button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setShowExtensionRequestModal(true);
                              setShowAddMenu(false);
                            }}
                            className="w-full justify-start text-left h-auto p-3 hover:bg-white/10 text-white"
                          >
                            <div className="flex items-center gap-3">
                              <div className="p-2 bg-white/10 rounded-lg border border-white/10">
                                <Calendar className="h-4 w-4 text-white" />
                              </div>
                              <div>
                                <div className="font-medium text-sm">Request Extension</div>
                              </div>
                            </div>
                          </Button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div className="flex gap-2 flex-1">
                  <Input
                    placeholder="Type a message..."
                    value={chatMessage}
                    onChange={(e) => setChatMessage(e.target.value)}
                    onKeyPress={handleKeyPress}
                    disabled={isSending}
                    className="flex-1 h-12 text-base rounded-full bg-zinc-900/50 border-white/10 text-white placeholder:text-zinc-500 focus:border-white/20 focus:ring-white/20"
                  />
                  <Button 
                    type="submit"
                    disabled={!chatMessage.trim() || isSending}
                    className="h-12 w-12 rounded-full bg-white text-black hover:bg-zinc-200 disabled:opacity-50"
                  >
                    {isSending ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <Send className="h-5 w-5" />
                    )}
                  </Button>
                </div>
              </form>
            </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Project Details Modal */}
      <Dialog open={showProjectDetails} onOpenChange={setShowProjectDetails}>
        <DialogContent className="max-w-2xl bg-white/95 backdrop-blur-sm border-0 shadow-2xl">
          <DialogHeader className="bg-white/80 backdrop-blur-sm rounded-t-lg p-6 border-b border-gray-100">
            <DialogTitle className="text-xl font-bold text-gray-900">
              Project Details
            </DialogTitle>
          </DialogHeader>
          <div className="p-6">
            {selectedClient && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-gray-900">{selectedClient.projectTitle}</h3>
                  <p className="text-sm text-gray-600">{selectedClient.email}</p>
                </div>
                {selectedClient.projectBudget && (
                  <div key="project-budget">
                    <p className="text-sm text-gray-600">Budget</p>
                    <p className="text-lg font-bold text-gray-900">
                      ${selectedClient.projectBudget.toLocaleString()}
                    </p>
                  </div>
                )}
                {selectedClient.projectStatus && (
                  <div key="project-status">
                    <p className="text-sm text-gray-600">Status</p>
                    <Badge className="bg-blue-100 text-blue-800">
                      {selectedClient.projectStatus}
                    </Badge>
                  </div>
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Files Modal */}
      <Dialog open={showFiles} onOpenChange={setShowFiles}>
        <DialogContent className="max-w-2xl bg-white/95 backdrop-blur-sm border-0 shadow-2xl">
          <DialogHeader className="bg-white/80 backdrop-blur-sm rounded-t-lg p-6 border-b border-gray-100">
            <DialogTitle className="text-xl font-bold text-gray-900">
              Shared Files
            </DialogTitle>
          </DialogHeader>
          <div className="p-6">
            {selectedClient && (
              <div className="space-y-4">
                {selectedClient.sharedFiles && selectedClient.sharedFiles.length > 0 ? (
                  selectedClient.sharedFiles.map((file) => (
                    <div key={file.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <File className="h-5 w-5 text-gray-500" />
                        <div>
                          <p className="font-medium text-gray-900">{file.name}</p>
                          <p className="text-sm text-gray-500">{file.size} • {file.type}</p>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm">
                        <Download className="h-4 w-4" />
                      </Button>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500 text-center py-8">No files shared yet</p>
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Schedule Modal */}
      <Dialog open={showSchedule} onOpenChange={setShowSchedule}>
        <DialogContent className="max-w-2xl bg-white/95 backdrop-blur-sm border-0 shadow-2xl">
          <DialogHeader className="bg-white/80 backdrop-blur-sm rounded-t-lg p-6 border-b border-gray-100">
            <DialogTitle className="text-xl font-bold text-gray-900">
              Upcoming Meetings
            </DialogTitle>
          </DialogHeader>
          <div className="p-6">
            {selectedClient && (
              <div className="space-y-4">
                {selectedClient.upcomingMeetings && selectedClient.upcomingMeetings.length > 0 ? (
                  selectedClient.upcomingMeetings.map((meeting) => (
                    <div key={meeting.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <Calendar className="h-5 w-5 text-gray-500" />
                        <div>
                          <p className="font-medium text-gray-900">{meeting.title}</p>
                          <p className="text-sm text-gray-500">{meeting.date} at {meeting.time}</p>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm">
                        <Video className="h-4 w-4" />
                      </Button>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500 text-center py-8">No upcoming meetings</p>
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Timesheet Form Modal */}
      <TimesheetForm
        clientId={selectedClient?.id || ""}
        clientName={selectedClient?.name || ""}
        onSubmit={handleTimesheetSubmit}
        onCancel={() => setShowTimesheetForm(false)}
        isOpen={showTimesheetForm}
      />

      {/* Timesheet Approval Modal */}
      {timesheetApprovalData && (
        <TimesheetApprovalModal
          isOpen={showTimesheetApprovalModal}
          onClose={() => {
            setShowTimesheetApprovalModal(false);
            setTimesheetApprovalData(null);
          }}
          projectId={timesheetApprovalData.projectId}
          projectTitle={timesheetApprovalData.projectTitle}
          deliverableTitle={timesheetApprovalData.deliverableTitle}
          deliverableId={timesheetApprovalData.deliverableId}
          clientName={timesheetApprovalData.clientName}
        />
      )}

      {/* Hotkey Info Modal */}
      <Dialog open={showHotkeyInfo} onOpenChange={setShowHotkeyInfo}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Keyboard className="h-5 w-5" />
              Keyboard Shortcuts
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div key="hotkey-timesheet" className="flex items-center justify-between">
              <span className="text-sm">Create Timesheet</span>
              <Badge variant="outline">Ctrl+T</Badge>
            </div>
            <div key="hotkey-add-menu" className="flex items-center justify-between">
              <span className="text-sm">Add Menu</span>
              <Badge variant="outline">Plus Button</Badge>
            </div>
            <div key="hotkey-shortcuts" className="flex items-center justify-between">
              <span className="text-sm">Show/Hide Shortcuts</span>
              <Badge variant="outline">Ctrl+K</Badge>
            </div>
            <div key="hotkey-send" className="flex items-center justify-between">
              <span className="text-sm">Send Message</span>
              <Badge variant="outline">Enter</Badge>
            </div>
            <div key="hotkey-newline" className="flex items-center justify-between">
              <span className="text-sm">New Line</span>
              <Badge variant="outline">Shift+Enter</Badge>
            </div>
            <div key="hotkey-close" className="flex items-center justify-between">
              <span className="text-sm">Close Menus</span>
              <Badge variant="outline">Escape</Badge>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Project Completed Dialog for expert */}
      <Dialog open={showProjectCompletedDialog} onOpenChange={setShowProjectCompletedDialog}>
        <DialogContent className="max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              Project completed
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-gray-700">
              Congratulations! You’ve successfully completed this project with{" "}
              <span className="font-semibold">{selectedClient?.name || "your client"}</span>.
            </p>
            <p className="text-sm text-gray-600">
              The chat for this engagement is now closed. You can still review project details and feedback from your dashboard.
            </p>
          </div>
          <DialogFooter>
            <Button
              onClick={() => setShowProjectCompletedDialog(false)}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              Got it
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* File Upload Modal */}
      <FileUploadModal
        isOpen={showFileUploadModal}
        onClose={() => setShowFileUploadModal(false)}
        receiverId={selectedClient?.id || ''}
        receiverName={selectedClient?.name || ''}
        onUpload={handleFileUpload}
      />

      {/* Google Meet Modal */}
      <GoogleMeetModal
        isOpen={showGoogleMeetModal}
        onClose={() => setShowGoogleMeetModal(false)}
        receiverId={selectedClient?.id || ''}
        receiverName={selectedClient?.name || ''}
        onSend={handleGoogleMeetSend}
      />

      {/* Extension Request Modal */}
      <ExtensionRequestModal
        isOpen={showExtensionRequestModal}
        onClose={() => setShowExtensionRequestModal(false)}
        clientId={selectedClient?.id || ''}
        clientName={selectedClient?.name || ''}
        projectId={selectedClient?.projectId || null}
        onRequestSent={() => {
          // Refresh messages to show the extension request
          if (selectedClient?.id) {
            fetchMessages(selectedClient.id);
          }
        }}
      />
    </div>
  );
} 