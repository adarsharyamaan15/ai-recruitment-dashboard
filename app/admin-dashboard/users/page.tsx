"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import { useSession } from "next-auth/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { 
  Loader2, 
  Search, 
  Send, 
  MessageSquare, 
  User, 
  Users,
  X,
  ArrowLeft,
  Check,
  CheckCheck
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { getPusherClient } from "@/lib/pusher-client";

type UserRow = {
  id: string;
  name: string | null;
  email: string;
  role: string;
  createdAt: string;
  lastActiveAt: string | null;
  profile?: any;
};

interface Chat {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userRole: "PROVIDER" | "CONSUMER";
  userImage?: string;
  lastMessage?: string;
  lastMessageTime?: string;
  unreadCount: number;
  isOnline: boolean;
  status: "active" | "busy" | "away";
  coreCapability?: string;
}

interface Message {
  id: string;
  content: string;
  senderId: string;
  receiverId: string;
  createdAt: string;
  isRead: boolean;
  sender: {
    id: string;
    name: string | null;
    email: string;
  };
}

export default function AdminUsersPage() {
  const { data: session } = useSession();
  const [view, setView] = useState<"users" | "chats">("chats");
  const [chats, setChats] = useState<Chat[]>([]);
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoadingChats, setIsLoadingChats] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [chatSearchTerm, setChatSearchTerm] = useState("");
  const [messageInput, setMessageInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pusherRef = useRef<any>(null);
  const channelRef = useRef<any>(null);

  // Users tab state
  const [tab, setTab] = useState<"expert" | "client">("expert");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [items, setItems] = useState<UserRow[]>([]);
  const [viewUser, setViewUser] = useState<UserRow | null>(null);
  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  // Fetch chats
  const fetchChats = async () => {
    setIsLoadingChats(true);
    try {
      const res = await fetch("/api/admin/chats");
      if (!res.ok) throw new Error("Failed to fetch chats");
      const data = await res.json();
      setChats(data.chats || []);
    } catch (error) {
      console.error("Error fetching chats:", error);
      toast.error("Failed to load chats");
    } finally {
      setIsLoadingChats(false);
    }
  };

  // Fetch messages for selected chat
  const fetchMessages = async (conversationId: string) => {
    setIsLoadingMessages(true);
    try {
      const res = await fetch(`/api/conversations/${conversationId}`);
      if (!res.ok) throw new Error("Failed to fetch messages");
      const data = await res.json();
      
      // Transform messages to match our interface
      const transformedMessages = data.messages.map((msg: any) => ({
        id: msg.id,
        content: msg.content,
        senderId: msg.senderId,
        receiverId: msg.receiverId,
        createdAt: msg.createdAt,
        isRead: msg.isRead || false,
        sender: {
          id: msg.senderId,
          name: data.expert?.name || "User",
          email: data.expert?.email || "",
        },
      }));
      
      setMessages(transformedMessages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      toast.error("Failed to load messages");
    } finally {
      setIsLoadingMessages(false);
    }
  };

  // Send message
  const sendMessage = async () => {
    if (!messageInput.trim() || !selectedChat || isSending) return;

    setIsSending(true);
    try {
      // Determine receiver ID based on chat type
      const receiverId = selectedChat.userId;
      
      const res = await fetch("/api/send-message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          receiverId,
          content: messageInput.trim(),
        }),
      });

      if (!res.ok) throw new Error("Failed to send message");
      
      const data = await res.json();
      setMessageInput("");
      
      // Add message to local state
      setMessages((prev) => [...prev, {
        id: data.message.id,
        content: data.message.content,
        senderId: data.message.senderId,
        receiverId: data.message.receiverId,
        createdAt: data.message.createdAt,
        isRead: false,
        sender: data.message.sender,
      }]);
      
      // Refresh chats to update last message
      fetchChats();
    } catch (error) {
      console.error("Error sending message:", error);
      toast.error("Failed to send message");
    } finally {
      setIsSending(false);
    }
  };

  // Start chat with user
  const startChat = async (userId: string) => {
    try {
      const res = await fetch(`/api/admin/chat/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      
      if (!res.ok) {
        toast.error("Failed to start chat");
        return;
      }
      
      const { conversationId } = await res.json();
      
      // Switch to chats view
      setView("chats");
      
      // Fetch updated chats list
      const chatsRes = await fetch("/api/admin/chats");
      if (chatsRes.ok) {
        const chatsData = await chatsRes.json();
        const updatedChats = chatsData.chats || [];
        setChats(updatedChats);
        
        // Find and select the new chat
        const newChat = updatedChats.find((c: Chat) => c.id === conversationId);
        if (newChat) {
          setSelectedChat(newChat);
          fetchMessages(conversationId);
          toast.success("Chat started!");
        } else {
          // If not in list yet, fetch user info and create temporary chat
          const userRes = await fetch(`/api/admin/users?role=${tab === "expert" ? "PROVIDER" : "CONSUMER"}`);
          if (userRes.ok) {
            const userData = await userRes.json();
            const user = userData.items?.find((u: UserRow) => u.id === userId);
            if (user) {
              const tempChat: Chat = {
                id: conversationId,
                userId: user.id,
                userName: user.name || user.email,
                userEmail: user.email,
                userRole: tab === "expert" ? "PROVIDER" : "CONSUMER",
                userImage: undefined,
                lastMessage: undefined,
                lastMessageTime: undefined,
                unreadCount: 0,
                isOnline: false,
                status: "away",
                coreCapability: user.profile?.coreCapability,
              };
              setSelectedChat(tempChat);
              setChats([tempChat, ...updatedChats]);
              fetchMessages(conversationId);
              toast.success("Chat started!");
            }
          }
        }
      }
    } catch (error) {
      console.error("Error starting chat:", error);
      toast.error("Failed to start chat");
    }
  };

  // Fetch users data
  const fetchData = async () => {
    setLoading(true);
    const qs = new URLSearchParams();
    qs.set("role", tab);
    if (search.trim()) qs.set("search", search.trim());
    qs.set("page", String(page));
    qs.set("pageSize", String(pageSize));
    const res = await fetch(`/api/admin/users?${qs.toString()}`);
    if (!res.ok) {
      setItems([]);
      setTotal(0);
      setLoading(false);
      return;
    }
    const json = await res.json();
    setItems(json.items || []);
    setTotal(json.total || 0);
    setLoading(false);
  };

  // Setup Pusher for real-time messages
  useEffect(() => {
    if (!selectedChat) return;

    const pusher = getPusherClient();
    if (!pusher) return;

    pusherRef.current = pusher;
    const channelName = `private-chat-${selectedChat.id}`;
    const channel = pusher.subscribe(channelName);
    channelRef.current = channel;

    const onNewMessage = (message: Message) => {
      setMessages((prev) => {
        // Avoid duplicates
        if (prev.some(m => m.id === message.id)) return prev;
        return [...prev, message];
      });
      
      // Update chat list
      fetchChats();
    };

    channel.bind("new-message", onNewMessage);

    return () => {
      try {
        channel.unbind("new-message", onNewMessage);
        pusher.unsubscribe(channelName);
      } catch (error) {
        console.error("Error unsubscribing from Pusher:", error);
      }
    };
  }, [selectedChat]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Initial load
  useEffect(() => {
    fetchChats();
  }, []);

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, page]);

  // Filter chats
  const filteredChats = useMemo(() => {
    if (!chatSearchTerm) return chats;
    return chats.filter(
      (chat) =>
        chat.userName.toLowerCase().includes(chatSearchTerm.toLowerCase()) ||
        chat.userEmail.toLowerCase().includes(chatSearchTerm.toLowerCase()) ||
        chat.lastMessage?.toLowerCase().includes(chatSearchTerm.toLowerCase())
    );
  }, [chats, chatSearchTerm]);

  // Handle chat selection
  const handleChatSelect = (chat: Chat) => {
    setSelectedChat(chat);
    fetchMessages(chat.id);
  };

  const onSearch = () => {
    setPage(1);
    fetchData();
  };

  // Format time
  const formatTime = (dateString?: string) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) {
      return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } else if (days === 1) {
      return "Yesterday";
    } else if (days < 7) {
      return `${days}d ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  return (
    <div className="h-[calc(100vh-200px)] flex flex-col">
      <Card className="flex-1 flex flex-col overflow-hidden">
        <CardHeader className="flex-shrink-0 border-b">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              Chats & Users
            </CardTitle>
            <div className="flex gap-2">
              <Button
                variant={view === "chats" ? "default" : "outline"}
                size="sm"
                onClick={() => setView("chats")}
              >
                <MessageSquare className="h-4 w-4 mr-2" />
                Chats
              </Button>
              <Button
                variant={view === "users" ? "default" : "outline"}
                size="sm"
                onClick={() => setView("users")}
              >
                <Users className="h-4 w-4 mr-2" />
                Users
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex-1 p-0 overflow-hidden">
          {view === "chats" ? (
            <div className="flex h-full">
              {/* Chats List */}
              <div className={`${selectedChat ? "hidden md:flex" : "flex"} w-full md:w-80 lg:w-96 border-r flex-col bg-gray-50`}>
                <div className="p-4 border-b bg-white">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search chats..."
                      value={chatSearchTerm}
                      onChange={(e) => setChatSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto">
                  {isLoadingChats ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                    </div>
                  ) : filteredChats.length === 0 ? (
                    <div className="py-12 text-center text-gray-500">
                      <MessageSquare className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                      <p>No chats found</p>
                      <p className="text-sm mt-2">Start a chat from the Users tab</p>
                    </div>
                  ) : (
                    <div className="divide-y">
                      {filteredChats.map((chat) => (
                        <motion.div
                          key={chat.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={`p-4 cursor-pointer transition-colors ${
                            selectedChat?.id === chat.id
                              ? "bg-blue-50 border-l-4 border-l-blue-500"
                              : "bg-white hover:bg-gray-50"
                          }`}
                          onClick={() => handleChatSelect(chat)}
                        >
                          <div className="flex items-start gap-3">
                            <div className="relative">
                              <Avatar className="h-12 w-12">
                                <AvatarImage src={chat.userImage} />
                                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                                  {chat.userName.charAt(0).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <div
                                className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${
                                  chat.isOnline ? "bg-green-500" : "bg-gray-400"
                                }`}
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between mb-1">
                                <h3 className="font-semibold text-sm truncate">
                                  {chat.userName}
                                </h3>
                                {chat.lastMessageTime && (
                                  <span className="text-xs text-gray-500 flex-shrink-0 ml-2">
                                    {formatTime(chat.lastMessageTime)}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge
                                  variant={
                                    chat.userRole === "PROVIDER"
                                      ? "default"
                                      : "secondary"
                                  }
                                  className="text-xs"
                                >
                                  {chat.userRole === "PROVIDER" ? "Expert" : "Client"}
                                </Badge>
                                {chat.coreCapability && (
                                  <span className="text-xs text-gray-500 truncate">
                                    {chat.coreCapability}
                                  </span>
                                )}
                              </div>
                              {chat.lastMessage && (
                                <p className="text-sm text-gray-600 truncate mt-1">
                                  {chat.lastMessage}
                                </p>
                              )}
                              {chat.unreadCount > 0 && (
                                <Badge className="mt-1 bg-blue-500">
                                  {chat.unreadCount}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Chat Window */}
              <div className={`${selectedChat ? "flex" : "hidden md:flex"} flex-1 flex-col bg-white`}>
                {selectedChat ? (
                  <>
                    {/* Chat Header */}
                    <div className="p-4 border-b bg-white flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="md:hidden"
                          onClick={() => setSelectedChat(null)}
                        >
                          <ArrowLeft className="h-4 w-4" />
                        </Button>
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={selectedChat.userImage} />
                          <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                            {selectedChat.userName.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <h3 className="font-semibold">{selectedChat.userName}</h3>
                          <div className="flex items-center gap-2">
                            <Badge
                              variant={
                                selectedChat.userRole === "PROVIDER"
                                  ? "default"
                                  : "secondary"
                              }
                              className="text-xs"
                            >
                              {selectedChat.userRole === "PROVIDER" ? "Expert" : "Client"}
                            </Badge>
                            <span className="text-xs text-gray-500">
                              {selectedChat.userEmail}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4">
                      {isLoadingMessages ? (
                        <div className="flex items-center justify-center h-full">
                          <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                        </div>
                      ) : messages.length === 0 ? (
                        <div className="flex items-center justify-center h-full text-gray-500">
                          <div className="text-center">
                            <MessageSquare className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                            <p>No messages yet</p>
                            <p className="text-sm mt-2">Start the conversation!</p>
                          </div>
                        </div>
                      ) : (
                        messages.map((message) => {
                          const isOwn = message.senderId === session?.user?.id;
                          return (
                            <motion.div
                              key={message.id}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              className={`flex ${isOwn ? "justify-end" : "justify-start"}`}
                            >
                              <div
                                className={`max-w-[70%] rounded-2xl px-4 py-2 ${
                                  isOwn
                                    ? "bg-blue-500 text-white rounded-br-sm"
                                    : "bg-gray-100 text-gray-900 rounded-bl-sm"
                                }`}
                              >
                                <p className="text-sm break-words whitespace-pre-wrap">
                                  {message.content}
                                </p>
                                <div
                                  className={`flex items-center gap-1 mt-1 ${
                                    isOwn ? "justify-end" : "justify-start"
                                  }`}
                                >
                                  <span
                                    className={`text-xs ${
                                      isOwn ? "text-blue-100" : "text-gray-500"
                                    }`}
                                  >
                                    {new Date(message.createdAt).toLocaleTimeString([], {
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })}
                                  </span>
                                  {isOwn && (
                                    <span className="text-blue-100">
                                      {message.isRead ? (
                                        <CheckCheck className="h-3 w-3" />
                                      ) : (
                                        <Check className="h-3 w-3" />
                                      )}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </motion.div>
                          );
                        })
                      )}
                      <div ref={messagesEndRef} />
                    </div>

                    {/* Message Input */}
                    <div className="p-4 border-t bg-white">
                      <div className="flex gap-2">
                        <Input
                          placeholder="Type a message..."
                          value={messageInput}
                          onChange={(e) => setMessageInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                              e.preventDefault();
                              sendMessage();
                            }
                          }}
                          disabled={isSending}
                        />
                        <Button
                          onClick={sendMessage}
                          disabled={!messageInput.trim() || isSending}
                        >
                          {isSending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Send className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center text-gray-500">
                    <div className="text-center">
                      <MessageSquare className="h-16 w-16 mx-auto mb-4 text-gray-300" />
                      <p className="text-lg font-medium">Select a chat to start messaging</p>
                      <p className="text-sm mt-2">
                        Choose a conversation from the list or start a new one from the Users tab
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-6 overflow-y-auto">
              <Tabs value={tab} onValueChange={(v) => { setTab(v as any); setPage(1); }}>
                <TabsList>
                  <TabsTrigger value="expert">Experts</TabsTrigger>
                  <TabsTrigger value="client">Clients</TabsTrigger>
                </TabsList>
                <div className="mt-4 flex gap-2">
                  <Input
                    placeholder={tab === "expert" ? "Search experts" : "Search clients"}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") onSearch(); }}
                  />
                  <Button onClick={onSearch}>Search</Button>
                </div>

                <TabsContent value="expert" className="mt-4">
                  {loading ? (
                    <div className="flex items-center justify-center py-12 text-gray-500">
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Loading…
                    </div>
                  ) : items.length === 0 ? (
                    <div className="py-12 text-center text-gray-500">No experts found.</div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-left border-b">
                            <th className="py-2 pr-4">Expert</th>
                            <th className="py-2 pr-4">Email</th>
                            <th className="py-2 pr-4">Core Capability</th>
                            <th className="py-2 pr-4">Joined</th>
                            <th className="py-2 pr-4">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {items.map((u) => (
                            <tr key={u.id} className="border-b last:border-0 hover:bg-gray-50">
                              <td className="py-3 pr-4">
                                <div className="flex items-center gap-2">
                                  <Avatar className="h-8 w-8">
                                    <AvatarFallback>
                                      {(u.name || u.email).charAt(0)}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div className="font-medium">{u.name || "—"}</div>
                                </div>
                              </td>
                              <td className="py-3 pr-4">{u.email}</td>
                              <td className="py-3 pr-4">
                                {u.profile?.coreCapability || "—"}
                              </td>
                              <td className="py-3 pr-4">
                                {new Date(u.createdAt).toLocaleDateString()}
                              </td>
                              <td className="py-3 pr-4">
                                <div className="flex gap-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setViewUser(u)}
                                  >
                                    View Profile
                                  </Button>
                                  <Button size="sm" onClick={() => startChat(u.id)}>
                                    <MessageSquare className="h-3 w-3 mr-1" />
                                    Chat
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="client" className="mt-4">
                  {loading ? (
                    <div className="flex items-center justify-center py-12 text-gray-500">
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Loading…
                    </div>
                  ) : items.length === 0 ? (
                    <div className="py-12 text-center text-gray-500">No clients found.</div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-left border-b">
                            <th className="py-2 pr-4">Client</th>
                            <th className="py-2 pr-4">Email</th>
                            <th className="py-2 pr-4">Onboarded</th>
                            <th className="py-2 pr-4">Joined</th>
                            <th className="py-2 pr-4">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {items.map((u) => (
                            <tr key={u.id} className="border-b last:border-0 hover:bg-gray-50">
                              <td className="py-3 pr-4">
                                <div className="flex items-center gap-2">
                                  <Avatar className="h-8 w-8">
                                    <AvatarFallback>
                                      {(u.name || u.email).charAt(0)}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div className="font-medium">{u.name || "—"}</div>
                                </div>
                              </td>
                              <td className="py-3 pr-4">{u.email}</td>
                              <td className="py-3 pr-4">
                                {u.profile?.onboarded ? "Yes" : "No"}
                              </td>
                              <td className="py-3 pr-4">
                                {new Date(u.createdAt).toLocaleDateString()}
                              </td>
                              <td className="py-3 pr-4">
                                <div className="flex gap-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setViewUser(u)}
                                  >
                                    View Profile
                                  </Button>
                                  <Button size="sm" onClick={() => startChat(u.id)}>
                                    <MessageSquare className="h-3 w-3 mr-1" />
                                    Chat
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </TabsContent>
              </Tabs>

              {total > pageSize && (
                <div className="flex justify-between items-center pt-4">
                  <div className="text-xs text-gray-500">
                    Page {page} of {totalPages}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                    >
                      Prev
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!viewUser} onOpenChange={(o) => { if (!o) setViewUser(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>User Profile</DialogTitle>
          </DialogHeader>
          {viewUser && (
            <div className="space-y-3 text-sm">
              <div>
                <span className="text-gray-500">Name:</span> {viewUser.name || "—"}
              </div>
              <div>
                <span className="text-gray-500">Email:</span> {viewUser.email}
              </div>
              <div>
                <span className="text-gray-500">Role:</span> {viewUser.role}
              </div>
              <pre className="mt-2 p-3 bg-gray-50 rounded border overflow-auto max-h-64">
                {JSON.stringify(viewUser.profile || {}, null, 2)}
              </pre>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
