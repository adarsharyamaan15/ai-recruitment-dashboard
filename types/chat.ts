export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  receiverId: string;
  content: string;
  createdAt: string; // ISO string
  timestamp?: string; // Optional, for compatibility
  parentId?: string; // Optional, for reply/threading support
  type?: string; // Optional, for message type (e.g., 'proposal_response', 'text', etc.)
  // Add more fields as needed (e.g., read, attachments, etc.)
}

export interface Conversation {
  id: string;
  expertId: string;
  expert: {
    id: string;
    name: string;
    avatarUrl?: string;
    isOnline?: boolean;
    headline?: string;
  };
  lastMessageAt?: string;
  projectId?: string;
}

export interface ConversationWithMessages extends Conversation {
  messages: Message[];
} 